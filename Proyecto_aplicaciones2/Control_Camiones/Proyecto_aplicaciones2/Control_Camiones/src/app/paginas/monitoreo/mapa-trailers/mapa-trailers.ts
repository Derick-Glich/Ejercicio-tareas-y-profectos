
import {
  Component,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild
} from '@angular/core';

import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import * as L from 'leaflet';

import { TrailerService } from '../../../servicios/trailer';
import { UbicacionService } from '../../../servicios/ubicacion';
import { ViajeService } from '../../../servicios/viaje';

import { Trailer, EstadoTrailer } from '../../../modelos/trailer.model';
import { Ubicacion } from '../../../modelos/ubicacion.model';
import { Viaje } from '../../../modelos/viaje.model';

@Component({
  selector: 'app-mapa-trailers',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './mapa-trailers.html',
  styleUrl: './mapa-trailers.css'
})
export class MapaTrailers implements AfterViewInit, OnDestroy {

  @ViewChild('mapa') mapaElemento!: ElementRef<HTMLDivElement>;

  trailers: Trailer[] = [];
  ubicaciones: Ubicacion[] = [];
  viajes: Viaje[] = [];

  trailerSeleccionado?: Trailer;
  ubicacionSeleccionada?: Ubicacion;
  viajeSeleccionado?: Viaje;

  cargando = true;
  mensajeError = '';

  private mapa?: L.Map;
  private capas = L.layerGroup();

  constructor(
    private trailerService: TrailerService,
    private ubicacionService: UbicacionService,
    private viajeService: ViajeService
  ) {}

  ngAfterViewInit(): void {
    this.inicializarMapa();
    this.cargarDatos();
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }

  inicializarMapa(): void {

    this.mapa = L.map(this.mapaElemento.nativeElement)
      .setView([14.6349, -90.5069], 6);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(this.mapa);

    this.capas.addTo(this.mapa);

  }

  cargarDatos(): void {

    this.cargando = true;
    this.mensajeError = '';

    forkJoin({

      trailers: this.trailerService.obtenerTrailers(),
      ubicaciones: this.ubicacionService.obtenerUbicaciones(),
      viajes: this.viajeService.obtenerViajes()

    }).subscribe({

      next: datos => {

        this.trailers = datos.trailers;
        this.ubicaciones = datos.ubicaciones;
        this.viajes = datos.viajes;

        this.dibujarTrailers();

        this.cargando = false;

      },

      error: error => {

        console.error('Error al cargar mapa:', error);

        this.mensajeError =
          'No fue posible cargar la información del mapa.';

        this.cargando = false;

      }

    });

  }

  // Obtiene el viaje más reciente que no esté cancelado.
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

  // Obtiene la última ubicación GPS registrada.
  obtenerUltimaUbicacion(id: number): Ubicacion | undefined {

    return this.ubicaciones

      .filter(u => u.trailerId === id)

      .sort(
        (a, b) =>
          new Date(b.fechaActualizacion).getTime() -
          new Date(a.fechaActualizacion).getTime()
      )[0];

  }

  // Prioriza el país actual del viaje sobre las coordenadas anteriores.
  obtenerUbicacionVisible(trailer: Trailer): Ubicacion | undefined {

    if (trailer.id === undefined) {
      return undefined;
    }

    const ultima = this.obtenerUltimaUbicacion(trailer.id);
    const viaje = this.obtenerViajeActual(trailer.id);

    if (viaje) {

      const coordenadas =
        this.ubicacionService.obtenerCoordenadasPais(
          viaje.paisActual,
          trailer.id
        );

      if (coordenadas) {

        return {

          id: ultima?.id,
          trailerId: trailer.id,
          latitud: coordenadas.latitud,
          longitud: coordenadas.longitud,
          fechaActualizacion:
            ultima?.fechaActualizacion ?? new Date().toISOString()

        };

      }

    }

    return ultima;

  }

  dibujarTrailers(): void {

    if (!this.mapa) {
      return;
    }

    this.capas.clearLayers();

    const puntosMapa: L.LatLngExpression[] = [];

    for (const trailer of this.trailers) {

      if (trailer.id === undefined) {
        continue;
      }

      const historial = this.ubicaciones

        .filter(u => u.trailerId === trailer.id)

        .sort(
          (a, b) =>
            new Date(a.fechaActualizacion).getTime() -
            new Date(b.fechaActualizacion).getTime()
        );

      //const ultima = this.obtenerUltimaUbicacion(trailer.id);
      const ubicacionVisible = this.obtenerUbicacionVisible(trailer);

      if (!ubicacionVisible) {
        continue;
      }

      const viaje = this.obtenerViajeActual(trailer.id);

      const coordenadas: L.LatLngExpression[] =
        historial.map(u => [u.latitud, u.longitud]);

const ultimaHistorica = historial.length > 0
  ? historial[historial.length - 1]
  : undefined;

const cambioDePais = !ultimaHistorica ||
  ultimaHistorica.latitud !== ubicacionVisible.latitud ||
  ultimaHistorica.longitud !== ubicacionVisible.longitud;

      if (cambioDePais) {

        coordenadas.push([
          ubicacionVisible.latitud,
          ubicacionVisible.longitud
        ]);

      }

      const color = this.colorEstado(trailer.estado);

      // Dibujar el historial de ubicaciones.
      if (coordenadas.length > 1) {

        L.polyline(coordenadas, {

          color,
          weight: 4,
          opacity: 0.7

        }).addTo(this.capas);

      }

      // Crear el marcador en el país actual.
      const marcador = L.circleMarker(

        [
          ubicacionVisible.latitud,
          ubicacionVisible.longitud
        ],

        {

          radius: 9,
          color: '#ffffff',
          weight: 2,
          fillColor: color,
          fillOpacity: 1

        }

      );

      marcador.bindPopup(`

        <strong>Placa:</strong> ${trailer.placa}<br>

        <strong>Estado:</strong> ${trailer.estado}<br>

        <strong>País actual:</strong>
        ${viaje?.paisActual ?? 'Sin viaje registrado'}<br>

        <strong>Latitud:</strong>
        ${ubicacionVisible.latitud.toFixed(5)}<br>

        <strong>Longitud:</strong>
        ${ubicacionVisible.longitud.toFixed(5)}

      `);

      marcador.on('click', () => {

        this.seleccionarTrailer(
          trailer,
          ubicacionVisible
        );

      });

      marcador.addTo(this.capas);

      puntosMapa.push([

        ubicacionVisible.latitud,
        ubicacionVisible.longitud

      ]);

    }

    // Ajustar el mapa para mostrar todos los tráileres.
    if (puntosMapa.length > 0) {

      this.mapa.fitBounds(

        L.latLngBounds(puntosMapa),

        {
          padding: [35, 35],
          maxZoom: 10
        }

      );

    }

    // Seleccionar el primer tráiler con ubicación disponible.
    if (!this.trailerSeleccionado) {

      const primero = this.trailers.find(
        t => this.obtenerUbicacionVisible(t) !== undefined
      );

      if (primero) {

        const ubicacion =
          this.obtenerUbicacionVisible(primero);

        if (ubicacion) {

          this.seleccionarTrailer(
            primero,
            ubicacion
          );

        }

      }

    }

  }

  seleccionarTrailer(
    trailer: Trailer,
    ubicacion: Ubicacion
  ): void {

    this.trailerSeleccionado = trailer;
    this.ubicacionSeleccionada = ubicacion;

    this.viajeSeleccionado =
      trailer.id !== undefined
        ? this.obtenerViajeActual(trailer.id)
        : undefined;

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

  centrarTrailer(): void {

    if (!this.mapa || !this.ubicacionSeleccionada) {
      return;
    }

    this.mapa.setView(

      [
        this.ubicacionSeleccionada.latitud,
        this.ubicacionSeleccionada.longitud
      ],

      10

    );

  }

  actualizarMapa(): void {

    this.trailerSeleccionado = undefined;
    this.ubicacionSeleccionada = undefined;
    this.viajeSeleccionado = undefined;

    this.cargarDatos();

  }

}

