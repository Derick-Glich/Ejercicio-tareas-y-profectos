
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

interface TiempoRuta {
  ruta: string;
  cantidad: number;
  horas: number;
}

interface TiempoAduana {
  pais: string;
  puesto: string;
  cantidad: number;
  horas: number;
}

interface RutaRetraso {
  ruta: string;
  cantidad: number;
  horas: number;
}

interface ComparacionDistancia {
  ruta: string;
  planificada: number;
  recorrida: number;
  diferencia: number;
}

interface ViajesTrailer {
  placa: string;
  cantidad: number;
}

interface OperacionPais {
  pais: string;
  cantidad: number;
}

interface TiempoTransito {
  origen: string;
  destino: string;
  cantidad: number;
  horas: number;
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

  // NUEVO: indicadores estadísticos del proyecto.
  tiemposPromedioRuta: TiempoRuta[] = [];
  tiemposPromedioAduana: TiempoAduana[] = [];
  rutasConRetrasos: RutaRetraso[] = [];
  comparacionDistancias: ComparacionDistancia[] = [];
  viajesPorTrailer: ViajesTrailer[] = [];
  operacionesPorPais: OperacionPais[] = [];
  tiemposTransitoPaises: TiempoTransito[] = [];

  porcentajeViajesCompletados = 0;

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
        this.calcularEstadisticas();

        this.fechaActualizacion = new Date();
        this.cargando = false;

      },

      error: error => {

        console.error('Error al cargar panel de control:', error);

        this.mensajeError =
          'No fue posible cargar los datos. Verifica que JSON Server esté funcionando.';

        this.cargando = false;

      }

    });

  }

  // =====================================================
  // INDICADORES OPERATIVOS EXISTENTES
  // =====================================================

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
        porcentaje: total > 0 ? (cantidad / total) * 100 : 0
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
        porcentaje: total > 0 ? (cantidad / total) * 100 : 0
      }))
      .sort((a, b) => b.cantidad - a.cantidad);

  }

  obtenerPaisActual(trailer: Trailer): string {

    if (trailer.id === undefined) {
      return trailer.paisRegistro || 'Sin país registrado';
    }

    const viaje = this.obtenerViajeActual(trailer.id);

    if (viaje && viaje.paisActual?.trim()) {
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
    return this.viajes.filter(v => v.estado === 'En curso').length;
  }

  get viajesRetrasados(): number {
    return this.viajes.filter(v => v.estado === 'Retrasado').length;
  }

  get viajesCompletados(): number {
    return this.viajes.filter(v => v.estado === 'Completado').length;
  }

  get viajesProgramados(): number {
    return this.viajes.filter(v => v.estado === 'Programado').length;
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
      .filter(u => u.trailerId === id)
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

    const trailer = this.trailers.find(t => t.id === id);

    return trailer ? trailer.placa : 'Tráiler no encontrado';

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

  // =====================================================
  // NUEVO: CÁLCULO DE LOS OCHO INDICADORES ESTADÍSTICOS
  // =====================================================

  calcularEstadisticas(): void {

    this.calcularTiempoPromedioRuta();
    this.calcularTiempoPromedioAduana();
    this.calcularRutasConRetrasos();
    this.calcularComparacionDistancias();
    this.calcularViajesPorTrailer();
    this.calcularOperacionesPorPais();
    this.calcularTiempoTransitoPaises();
    this.calcularPorcentajeCompletados();

  }

  // 1. Tiempo promedio de viaje por ruta.
  calcularTiempoPromedioRuta(): void {

    const grupos: Record<string, number[]> = {};

    for (const viaje of this.viajes) {

      if (
        viaje.estado !== 'Completado' ||
        !viaje.fechaLlegadaReal
      ) {
        continue;
      }

      const horas = this.diferenciaHoras(
        viaje.fechaSalida,
        viaje.fechaLlegadaReal
      );

      if (horas === null || horas < 0) continue;

      const ruta = viaje.ruta?.trim() || 'Ruta sin nombre';

      grupos[ruta] ??= [];
      grupos[ruta].push(horas);

    }

    this.tiemposPromedioRuta = Object.entries(grupos)
      .map(([ruta, valores]) => ({
        ruta,
        cantidad: valores.length,
        horas: this.promedio(valores)
      }))
      .sort((a, b) => b.horas - a.horas);

  }

  // 2. Tiempo promedio de espera en aduanas.
  calcularTiempoPromedioAduana(): void {

    const grupos: Record<string, number[]> = {};

    for (const viaje of this.viajes) {

      for (const cruce of viaje.crucesFronterizos ?? []) {

        if (!cruce.fechaHoraEntrada || !cruce.fechaHoraSalida) {
          continue;
        }

        const horas = this.diferenciaHoras(
          cruce.fechaHoraEntrada,
          cruce.fechaHoraSalida
        );

        if (horas === null || horas < 0) continue;

        const pais = cruce.pais || 'País no especificado';
        const puesto = cruce.puestoFronterizo || 'Puesto no especificado';
        const clave = `${pais}|||${puesto}`;

        grupos[clave] ??= [];
        grupos[clave].push(horas);

      }

    }

    this.tiemposPromedioAduana = Object.entries(grupos)
      .map(([clave, valores]) => {

        const [pais, puesto] = clave.split('|||');

        return {
          pais,
          puesto,
          cantidad: valores.length,
          horas: this.promedio(valores)
        };

      })
      .sort((a, b) => b.horas - a.horas);

  }

  // 3. Rutas con mayores retrasos.
  calcularRutasConRetrasos(): void {

    const grupos: Record<string, number[]> = {};

    for (const viaje of this.viajes) {

      if (
        viaje.estado !== 'Completado' ||
        !viaje.fechaLlegadaReal
      ) {
        continue;
      }

      const retraso = this.diferenciaHoras(
        viaje.fechaEstimadaLlegada,
        viaje.fechaLlegadaReal
      );

      if (retraso === null || retraso <= 0) continue;

      const ruta = viaje.ruta?.trim() || 'Ruta sin nombre';

      grupos[ruta] ??= [];
      grupos[ruta].push(retraso);

    }

    this.rutasConRetrasos = Object.entries(grupos)
      .map(([ruta, valores]) => ({
        ruta,
        cantidad: valores.length,
        horas: this.promedio(valores)
      }))
      .sort((a, b) => b.horas - a.horas);

  }

  // 4. Comparación de distancia planificada y recorrida.
  calcularComparacionDistancias(): void {

    this.comparacionDistancias = this.viajes
      .filter(v =>
        typeof v.distanciaPlanificadaKm === 'number' &&
        typeof v.distanciaRecorridaKm === 'number'
      )
      .map(v => ({
        ruta: v.ruta || 'Ruta sin nombre',
        planificada: v.distanciaPlanificadaKm!,
        recorrida: v.distanciaRecorridaKm!,
        diferencia: v.distanciaRecorridaKm! - v.distanciaPlanificadaKm!
      }));

  }

  // 5. Cantidad de viajes por tráiler.
  calcularViajesPorTrailer(): void {

    const conteo: Record<number, number> = {};

    for (const viaje of this.viajes) {
      conteo[viaje.trailerId] = (conteo[viaje.trailerId] ?? 0) + 1;
    }

    this.viajesPorTrailer = Object.entries(conteo)
      .map(([id, cantidad]) => ({
        placa: this.nombreTrailer(Number(id)),
        cantidad
      }))
      .sort((a, b) => b.cantidad - a.cantidad);

  }

  // 6. Países con mayor volumen de operaciones.
  // Se cuenta cada origen, destino y cruce fronterizo registrado.
  calcularOperacionesPorPais(): void {

    const conteo: Record<string, number> = {};

    const sumar = (pais?: string): void => {

      const nombre = pais?.trim();

      if (!nombre) return;

      conteo[nombre] = (conteo[nombre] ?? 0) + 1;

    };

    for (const viaje of this.viajes) {

      sumar(viaje.paisOrigen);
      sumar(viaje.paisDestino);

      for (const cruce of viaje.crucesFronterizos ?? []) {
        sumar(cruce.pais);
      }

    }

    this.operacionesPorPais = Object.entries(conteo)
      .map(([pais, cantidad]) => ({ pais, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad);

  }

  // 7. Tiempo promedio de tránsito entre países.
  // Es una estimación usando salida, cruces fronterizos y llegada real.
  calcularTiempoTransitoPaises(): void {

    const grupos: Record<string, number[]> = {};

    for (const viaje of this.viajes) {

      const origenInicial = viaje.paisOrigen?.trim();

      if (!origenInicial) continue;

      const eventos = (viaje.crucesFronterizos ?? [])
        .map(cruce => ({
          pais: cruce.pais?.trim(),
          fecha: cruce.fechaHoraEntrada || cruce.fechaHora
        }))
        .filter(evento => !!evento.pais && !!evento.fecha)
        .map(evento => ({
          pais: evento.pais!,
          fecha: new Date(evento.fecha).getTime()
        }))
        .filter(evento => Number.isFinite(evento.fecha))
        .sort((a, b) => a.fecha - b.fecha);

      let paisAnterior = origenInicial;
      let fechaAnterior = new Date(viaje.fechaSalida).getTime();

      if (!Number.isFinite(fechaAnterior)) continue;

      for (const evento of eventos) {

        if (evento.pais.toLowerCase() === paisAnterior.toLowerCase()) {
          continue;
        }

        const horas = (evento.fecha - fechaAnterior) / 3600000;

        if (horas >= 0) {

          const clave = `${paisAnterior}|||${evento.pais}`;

          grupos[clave] ??= [];
          grupos[clave].push(horas);

        }

        paisAnterior = evento.pais;
        fechaAnterior = evento.fecha;

      }

      if (
        viaje.estado === 'Completado' &&
        viaje.fechaLlegadaReal &&
        viaje.paisDestino?.trim()
      ) {

        const fechaLlegada = new Date(viaje.fechaLlegadaReal).getTime();
        const horas = (fechaLlegada - fechaAnterior) / 3600000;

        if (
          Number.isFinite(fechaLlegada) &&
          horas >= 0 &&
          viaje.paisDestino.toLowerCase() !== paisAnterior.toLowerCase()
        ) {

          const clave = `${paisAnterior}|||${viaje.paisDestino}`;

          grupos[clave] ??= [];
          grupos[clave].push(horas);

        }

      }

    }

    this.tiemposTransitoPaises = Object.entries(grupos)
      .map(([clave, valores]) => {

        const [origen, destino] = clave.split('|||');

        return {
          origen,
          destino,
          cantidad: valores.length,
          horas: this.promedio(valores)
        };

      })
      .sort((a, b) => b.horas - a.horas);

  }

  // 8. Porcentaje de viajes completados.
  calcularPorcentajeCompletados(): void {

    const total = this.viajes.filter(
      v => v.estado !== 'Cancelado'
    ).length;

    this.porcentajeViajesCompletados = total > 0
      ? (this.viajesCompletados / total) * 100
      : 0;

  }

  // =====================================================
  // FUNCIONES AUXILIARES
  // =====================================================

  diferenciaHoras(inicio: string, fin: string): number | null {

    const fechaInicio = new Date(inicio).getTime();
    const fechaFin = new Date(fin).getTime();

    if (
      !Number.isFinite(fechaInicio) ||
      !Number.isFinite(fechaFin)
    ) {
      return null;
    }

    return (fechaFin - fechaInicio) / 3600000;

  }

  promedio(valores: number[]): number {

    if (valores.length === 0) return 0;

    return valores.reduce((total, valor) => total + valor, 0)
      / valores.length;

  }

  formatoHoras(horas: number): string {

    if (!Number.isFinite(horas)) return 'Sin datos';

    const dias = Math.floor(horas / 24);
    const restantes = Math.floor(horas % 24);
    const minutos = Math.round((horas % 1) * 60);

    if (dias > 0) {
      return `${dias} d ${restantes} h`;
    }

    if (restantes > 0) {
      return `${restantes} h ${minutos} min`;
    }

    return `${minutos} min`;

  }

  maximo(valores: number[]): number {

    return valores.length > 0
      ? Math.max(...valores, 1)
      : 1;

  }

}
