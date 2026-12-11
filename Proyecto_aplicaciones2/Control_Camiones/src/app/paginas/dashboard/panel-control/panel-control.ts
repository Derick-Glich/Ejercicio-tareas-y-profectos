import { Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';

import { TrailerService } from '../../../servicios/trailer';
import { ViajeService } from '../../../servicios/viaje';
import { UbicacionService } from '../../../servicios/ubicacion';

import {
  Trailer,
  EstadoTrailer
} from '../../../modelos/trailer.model';

import { Viaje } from '../../../modelos/viaje.model';
import { Ubicacion } from '../../../modelos/ubicacion.model';

interface IndicadorEstado {
  nombre: EstadoTrailer;
  cantidad: number;
  porcentaje: number;
}

interface IndicadorPais {
  pais: string;
  cantidad: number;
  porcentaje: number;
}

@Component({
  selector: 'app-panel-control',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './panel-control.html',
  styleUrl: './panel-control.css'
})
export class PanelControl implements OnInit {

  trailers: Trailer[] = [];
  viajes: Viaje[] = [];
  ubicaciones: Ubicacion[] = [];

  estados: EstadoTrailer[] = [
    'Disponible',
    'Asignado',
    'En servicio',
    'En tránsito',
    'Detenido',
    'En mantenimiento',
    'Fuera de servicio'
  ];

  indicadoresEstados: IndicadorEstado[] = [];
  indicadoresPaises: IndicadorPais[] = [];

  cargando = true;
  mensajeError = '';

  fechaActualizacion = new Date();

  constructor(
    private trailerService: TrailerService,
    private viajeService: ViajeService,
    private ubicacionService: UbicacionService
  ) {}

  ngOnInit(): void {
    this.cargarDashboard();
  }

  cargarDashboard(): void {

    this.cargando = true;
    this.mensajeError = '';

    forkJoin({
      trailers: this.trailerService.obtenerTrailers(),
      viajes: this.viajeService.obtenerViajes(),
      ubicaciones: this.ubicacionService.obtenerUbicaciones()
    }).subscribe({

      next: datos => {

        this.trailers = datos.trailers;
        this.viajes = datos.viajes;
        this.ubicaciones = datos.ubicaciones;

        this.calcularIndicadores();

        this.fechaActualizacion = new Date();
        this.cargando = false;

      },

      error: error => {

        console.error('Error al cargar dashboard:', error);

        this.mensajeError =
          'No fue posible cargar los datos del panel de control. Verifica que JSON Server esté funcionando.';

        this.cargando = false;

      }

    });

  }

  calcularIndicadores(): void {

    this.calcularEstados();
    this.calcularPaises();

  }

  calcularEstados(): void {

    const total = this.trailers.length;

    this.indicadoresEstados = this.estados.map(estado => {

      const cantidad = this.trailers.filter(
        trailer => trailer.estado === estado
      ).length;

      return {
        nombre: estado,
        cantidad,
        porcentaje: total > 0
          ? (cantidad / total) * 100
          : 0
      };

    });

  }

  calcularPaises(): void {

    const conteo: Record<string, number> = {};

    for (const trailer of this.trailers) {

      const pais = this.obtenerPaisActual(trailer);

      const nombre = pais || 'Sin país registrado';

      conteo[nombre] = (conteo[nombre] ?? 0) + 1;

    }

    const total = this.trailers.length;

    this.indicadoresPaises = Object.entries(conteo)

      .map(([pais, cantidad]) => ({

        pais,
        cantidad,
        porcentaje: total > 0
          ? (cantidad / total) * 100
          : 0

      }))

      .sort((a, b) => b.cantidad - a.cantidad);

  }

  obtenerPaisActual(trailer: Trailer): string {

    if (trailer.id === undefined) {
      return trailer.paisRegistro || 'Sin país registrado';
    }

    const viaje = this.obtenerViajeActual(trailer.id);

    if (viaje && viaje.paisActual.trim()) {
      return viaje.paisActual;
    }

    return trailer.paisRegistro || 'Sin país registrado';

  }

  obtenerViajeActual(trailerId: number): Viaje | undefined {

    return this.viajes

      .filter(v =>
        v.trailerId === trailerId &&
        v.estado !== 'Cancelado'
      )

      .sort(
        (a, b) =>
          new Date(b.fechaSalida).getTime() -
          new Date(a.fechaSalida).getTime()
      )[0];

  }

  get totalTrailers(): number {
    return this.trailers.length;
  }

  contarEstado(estado: EstadoTrailer): number {

    return this.trailers.filter(
      trailer => trailer.estado === estado
    ).length;

  }

  get viajesEnCurso(): number {

    return this.viajes.filter(
      viaje => viaje.estado === 'En curso'
    ).length;

  }

  get viajesRetrasados(): number {

    return this.viajes.filter(
      viaje => viaje.estado === 'Retrasado'
    ).length;

  }

  get viajesCompletados(): number {

    return this.viajes.filter(
      viaje => viaje.estado === 'Completado'
    ).length;

  }

  get viajesProgramados(): number {

    return this.viajes.filter(
      viaje => viaje.estado === 'Programado'
    ).length;

  }

  get totalPaises(): number {
    return this.indicadoresPaises.length;
  }

  get ubicacionesDesactualizadas(): number {

    const limite = Date.now() - (30 * 60 * 1000);

    return this.trailers.filter(trailer => {

      if (trailer.id === undefined) {
        return true;
      }

      const ultima = this.obtenerUltimaUbicacion(trailer.id);

      if (!ultima) {
        return true;
      }

      return new Date(ultima.fechaActualizacion).getTime() < limite;

    }).length;

  }

  obtenerUltimaUbicacion(id: number): Ubicacion | undefined {

    return this.ubicaciones

      .filter(ubicacion => ubicacion.trailerId === id)

      .sort(
        (a, b) =>
          new Date(b.fechaActualizacion).getTime() -
          new Date(a.fechaActualizacion).getTime()
      )[0];

  }

  obtenerViajesRecientes(): Viaje[] {

    return [...this.viajes]

      .sort(
        (a, b) =>
          new Date(b.fechaSalida).getTime() -
          new Date(a.fechaSalida).getTime()
      )

      .slice(0, 5);

  }

  nombreTrailer(id: number): string {

    const trailer = this.trailers.find(
      t => t.id === id
    );

    return trailer
      ? trailer.placa
      : 'Tráiler no encontrado';

  }

  colorEstado(estado: EstadoTrailer): string {

    switch (estado) {

      case 'Disponible': return '#16a34a';
      case 'Asignado': return '#2563eb';
      case 'En servicio': return '#0891b2';
      case 'En tránsito': return '#7c3aed';
      case 'Detenido': return '#f59e0b';
      case 'En mantenimiento': return '#ea580c';
      case 'Fuera de servicio': return '#dc2626';

      default: return '#64748b';

    }

  }

  colorEstadoViaje(estado: string): string {

    switch (estado) {

      case 'En curso': return '#2563eb';
      case 'Completado': return '#16a34a';
      case 'Retrasado': return '#dc2626';
      case 'Cancelado': return '#64748b';
      case 'Programado': return '#0891b2';

      default: return '#64748b';

    }

  }

}
