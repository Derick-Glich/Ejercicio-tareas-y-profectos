
import { Component, OnInit, OnDestroy } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { interval, Subscription } from 'rxjs';

import { TrailerService } from '../../../servicios/trailer';
import { UbicacionService } from '../../../servicios/ubicacion';

import { Trailer } from '../../../modelos/trailer.model';
import { Ubicacion } from '../../../modelos/ubicacion.model';

@Component({
  selector: 'app-monitoreo-ubicaciones',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './monitoreo-ubicaciones.html',
  styleUrl: './monitoreo-ubicaciones.css'
})
export class MonitoreoUbicaciones implements OnInit, OnDestroy {

  trailers: Trailer[] = [];
  ubicaciones: Ubicacion[] = [];

  trailerSeleccionadoId: number | null = null;

  cargando = false;
  mensajeError = '';
  mensajeExito = '';

  simulacionActiva = false;
  private simulacionSubscription?: Subscription;

  constructor(
    private trailerService: TrailerService,
    private ubicacionService: UbicacionService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  ngOnDestroy(): void {
    this.detenerSimulacion();
  }

  // Cargar trailers y ubicaciones
  cargarDatos(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.trailerService.obtenerTrailers().subscribe({
      next: (datosTrailers) => {

        this.trailers = datosTrailers;

        if (this.trailers.length > 0) {
          this.trailerSeleccionadoId = this.trailers[0].id ?? null;
        }

        this.ubicacionService.obtenerUbicaciones().subscribe({
          next: (datosUbicaciones) => {

            this.ubicaciones = datosUbicaciones;

            // Crear ubicaciones iniciales para los trailers nuevos
            this.crearUbicacionesIniciales();

          },
          error: (error) => {
            console.error('Error al cargar ubicaciones:', error);
            this.mensajeError =
              'No fue posible cargar las ubicaciones GPS.';
            this.cargando = false;
          }
        });

      },
      error: (error) => {
        console.error('Error al cargar trailers:', error);
        this.mensajeError =
          'No fue posible cargar los trailers.';
        this.cargando = false;
      }
    });
  }

  // Crear ubicación inicial para trailers que no tengan GPS
  crearUbicacionesIniciales(): void {

    const trailersSinUbicacion = this.trailers.filter(trailer =>
      trailer.id !== undefined &&
      !this.ubicaciones.some(
        ubicacion => ubicacion.trailerId === trailer.id
      )
    );

    // Si todos ya tienen ubicación, terminar la carga
    if (trailersSinUbicacion.length === 0) {
      this.cargando = false;
      return;
    }

    let pendientes = trailersSinUbicacion.length;
    let errores = 0;

    trailersSinUbicacion.forEach((trailer) => {

      const id = trailer.id!;

      // Coordenadas simuladas alrededor de Ciudad de Guatemala
      const ubicacionInicial: Ubicacion = {
        trailerId: id,
        latitud: Number((14.6349 + id * 0.0002).toFixed(6)),
        longitud: Number((-90.5069 + id * 0.0002).toFixed(6)),
        fechaActualizacion: new Date().toISOString()
      };

      this.ubicacionService.registrarUbicacion(
        ubicacionInicial
      ).subscribe({

        next: (respuesta) => {

          this.ubicaciones.push(respuesta);

          console.log(
            'Ubicación inicial creada para trailer:',
            id
          );

          pendientes--;

          if (pendientes === 0) {
            this.finalizarCreacionUbicaciones(errores);
          }

        },

        error: (error) => {

          console.error(
            'Error al crear ubicación inicial:',
            error
          );

          errores++;
          pendientes--;

          if (pendientes === 0) {
            this.finalizarCreacionUbicaciones(errores);
          }

        }

      });

    });

  }

  // Finalizar la creación de ubicaciones iniciales
  finalizarCreacionUbicaciones(errores: number): void {

    this.ubicaciones.sort(
      (a, b) =>
        new Date(b.fechaActualizacion).getTime() -
        new Date(a.fechaActualizacion).getTime()
    );

    this.cargando = false;

    if (errores > 0) {
      this.mensajeError =
        'Algunas ubicaciones iniciales no pudieron guardarse.';
    } else {
      this.mensajeExito =
        'Todos los trailers tienen una ubicación GPS registrada.';
    }

  }

  // Obtener última ubicación de un trailer
  obtenerUltimaUbicacion(
    trailerId: number
  ): Ubicacion | undefined {

    return this.ubicaciones
      .filter(u => u.trailerId === trailerId)
      .sort(
        (a, b) =>
          new Date(b.fechaActualizacion).getTime() -
          new Date(a.fechaActualizacion).getTime()
      )[0];

  }

  // Ubicación del trailer seleccionado
  get ubicacionSeleccionada(): Ubicacion | undefined {

    if (this.trailerSeleccionadoId === null) {
      return undefined;
    }

    return this.obtenerUltimaUbicacion(
      this.trailerSeleccionadoId
    );

  }

  // Información del trailer seleccionado
  get trailerSeleccionado(): Trailer | undefined {

    return this.trailers.find(
      t => t.id === this.trailerSeleccionadoId
    );

  }

  // Historial GPS del trailer seleccionado
  get historialSeleccionado(): Ubicacion[] {

    if (this.trailerSeleccionadoId === null) {
      return [];
    }

    return this.ubicaciones
      .filter(
        u => u.trailerId === this.trailerSeleccionadoId
      )
      .sort(
        (a, b) =>
          new Date(b.fechaActualizacion).getTime() -
          new Date(a.fechaActualizacion).getTime()
      );

  }

  // Seleccionar otro trailer
  seleccionarTrailer(event: Event): void {

    // Detener la simulación anterior al cambiar de trailer
    this.detenerSimulacion();

    const valor = (
      event.target as HTMLSelectElement
    ).value;

    this.trailerSeleccionadoId = valor
      ? Number(valor)
      : null;

    this.mensajeExito = '';
    this.mensajeError = '';

  }

  // Iniciar simulación GPS
  iniciarSimulacion(): void {

    if (this.trailerSeleccionadoId === null) {
      this.mensajeError =
        'Selecciona un trailer para iniciar el monitoreo.';
      return;
    }

    if (!this.ubicacionSeleccionada) {
      this.mensajeError =
        'Este trailer todavía no tiene una ubicación registrada.';
      return;
    }

    if (this.simulacionActiva) {
      return;
    }

    this.mensajeError = '';
    this.mensajeExito =
      'Simulación GPS iniciada. Se actualizará cada 10 segundos.';

    this.simulacionActiva = true;

    this.simulacionSubscription = interval(10000).subscribe(() => {
      this.generarUbicacion();
    });

  }

  // Detener simulación GPS
  detenerSimulacion(): void {

    this.simulacionSubscription?.unsubscribe();

    this.simulacionSubscription = undefined;

    this.simulacionActiva = false;

  }

  // Generar y guardar nueva ubicación simulada
  generarUbicacion(): void {

    if (this.trailerSeleccionadoId === null) {
      return;
    }

    const ubicacionAnterior = this.ubicacionSeleccionada;

    if (!ubicacionAnterior) {
      return;
    }

    const nuevaUbicacion: Ubicacion = {

      trailerId: this.trailerSeleccionadoId,

      latitud: Number(
        (ubicacionAnterior.latitud + 0.0005).toFixed(6)
      ),

      longitud: Number(
        (ubicacionAnterior.longitud + 0.0004).toFixed(6)
      ),

      fechaActualizacion: new Date().toISOString()

    };

    this.ubicacionService.registrarUbicacion(
      nuevaUbicacion
    ).subscribe({

      next: (respuesta) => {

        this.ubicaciones.unshift(respuesta);

        this.mensajeError = '';
        this.mensajeExito =
          'Ubicación GPS actualizada correctamente.';

        console.log(
          'Nueva ubicación registrada:',
          respuesta
        );

      },

      error: (error) => {

        console.error(
          'Error al registrar ubicación:',
          error
        );

        this.mensajeError =
          'No fue posible guardar la nueva ubicación GPS.';

        this.detenerSimulacion();

      }

    });

  }

  // Contar ubicaciones registradas por trailer
  contarUbicaciones(trailerId: number): number {

    return this.ubicaciones.filter(
      u => u.trailerId === trailerId
    ).length;

  }

  // Crear enlace para consultar coordenadas en Google Maps
  obtenerEnlaceMapa(ubicacion: Ubicacion): string {

    return `https://www.google.com/maps?q=${ubicacion.latitud},${ubicacion.longitud}`;

  }

}
