
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ActividadService } from '../../../servicios/actividad';
import { TrailerService } from '../../../servicios/trailer';
import { UbicacionService } from '../../../servicios/ubicacion';

import { Actividad } from '../../../modelos/actividad.model';
import { Trailer } from '../../../modelos/trailer.model';
import { Ubicacion } from '../../../modelos/ubicacion.model';

interface EventoHistorial {
  trailerId: number;
  placa: string;
  tipo: string;
  descripcion: string;
  fechaHora: string;
}

@Component({
  selector: 'app-historial-actividades',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './historial-actividades.html',
  styleUrl: './historial-actividades.css'
})
export class HistorialActividades implements OnInit {

  actividades: Actividad[] = [];
  trailers: Trailer[] = [];
  ubicaciones: Ubicacion[] = [];

  historial: EventoHistorial[] = [];
  historialFiltrado: EventoHistorial[] = [];

  filtroPlaca = '';
  filtroTipo = 'Todos';
  filtroFecha = '';

  cargando = true;
  error = '';

  constructor(
    private actividadService: ActividadService,
    private trailerService: TrailerService,
    private ubicacionService: UbicacionService
  ) {}

  ngOnInit(): void {
    this.cargarHistorial();
  }

  cargarHistorial(): void {
    this.cargando = true;
    this.error = '';

    this.actividadService.obtenerActividades().subscribe({
      next: actividades => {
        this.actividades = actividades;
        this.cargarDatosComplementarios();
      },
      error: () => {
        this.error = 'No se pudieron cargar las actividades.';
        this.cargando = false;
      }
    });
  }

  private cargarDatosComplementarios(): void {
    this.trailerService.obtenerTrailers().subscribe({
      next: trailers => {
        this.trailers = trailers;

        this.ubicacionService.obtenerUbicaciones().subscribe({
          next: ubicaciones => {
            this.ubicaciones = ubicaciones;
            this.construirHistorial();
            this.cargando = false;
          },
          error: () => {
            this.construirHistorial();
            this.cargando = false;
          }
        });
      },
      error: () => {
        this.construirHistorial();
        this.cargando = false;
      }
    });
  }

  private construirHistorial(): void {
    const eventosActividades: EventoHistorial[] =
      this.actividades.map(actividad => ({
        trailerId: actividad.trailerId,

        // Conserva la placa aunque el tráiler haya sido eliminado.
        placa: actividad.placa || this.obtenerPlaca(actividad.trailerId),

        tipo: actividad.tipo,
        descripcion: actividad.descripcion,
        fechaHora: actividad.fechaHora
      }));

    const eventosUbicaciones: EventoHistorial[] =
      this.ubicaciones.map(ubicacion => ({
        trailerId: ubicacion.trailerId,
        placa: this.obtenerPlaca(ubicacion.trailerId),
        tipo: 'Ubicación actualizada',
        descripcion:
          `Nueva ubicación registrada. Latitud: ${ubicacion.latitud}, longitud: ${ubicacion.longitud}.`,
        fechaHora: ubicacion.fechaActualizacion
      }));

    this.historial = [
      ...eventosActividades,
      ...eventosUbicaciones
    ].sort((a, b) =>
      new Date(b.fechaHora).getTime() -
      new Date(a.fechaHora).getTime()
    );

    this.filtrarHistorial();
  }

  obtenerPlaca(trailerId: number): string {
    const trailer = this.trailers.find(
      t => Number(t.id) === Number(trailerId)
    );

    return trailer?.placa || `Tráiler #${trailerId}`;
  }

  filtrarHistorial(): void {
    const placa = this.filtroPlaca.trim().toLowerCase();

    this.historialFiltrado = this.historial.filter(evento => {
      const coincidePlaca =
        !placa || evento.placa.toLowerCase().includes(placa);

      const coincideTipo =
        this.filtroTipo === 'Todos' ||
        evento.tipo === this.filtroTipo;

      const coincideFecha =
        !this.filtroFecha ||
        evento.fechaHora.substring(0, 10) === this.filtroFecha;

      return coincidePlaca && coincideTipo && coincideFecha;
    });
  }

  limpiarFiltros(): void {
    this.filtroPlaca = '';
    this.filtroTipo = 'Todos';
    this.filtroFecha = '';

    this.filtrarHistorial();
  }

  obtenerColor(tipo: string): string {
    if (tipo.includes('registrado')) return 'verde';
    if (tipo.includes('eliminado')) return 'rojo';
    if (tipo.includes('Estado')) return 'azul';
    if (tipo.includes('Ubicación')) return 'morado';
    if (tipo.includes('actualizado')) return 'naranja';

    return 'gris';
  }

  get totalActividades(): number {
    return this.historial.length;
  }

  get totalUbicaciones(): number {
    return this.historial.filter(
      evento => evento.tipo === 'Ubicación actualizada'
    ).length;
  }

  get totalCambiosEstado(): number {
    return this.historial.filter(
      evento => evento.tipo === 'Estado modificado'
    ).length;
  }

  get totalViajes(): number {
    return this.historial.filter(
      evento => evento.tipo.startsWith('Viaje')
    ).length;
  }
}
