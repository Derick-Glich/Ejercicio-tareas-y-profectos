
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';

import { TrailerService } from '../../../servicios/trailer';
import { ViajeService } from '../../../servicios/viaje';
import { UbicacionService } from '../../../servicios/ubicacion';

import {
  Trailer,
  EstadoTrailer
} from '../../../modelos/trailer.model';

import {
  Viaje,
  EstadoViaje,
  CruceFronterizo
} from '../../../modelos/viaje.model';

import { Ubicacion } from '../../../modelos/ubicacion.model';

@Component({
  selector: 'app-gestion-viajes',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './gestion-viajes.html',
  styleUrl: './gestion-viajes.css'
})
export class GestionViajes implements OnInit {

  trailers: Trailer[] = [];
  viajes: Viaje[] = [];

  estados: EstadoViaje[] = [
    'Programado',
    'En curso',
    'Completado',
    'Cancelado',
    'Retrasado'
  ];

  viaje: Viaje = this.nuevoViaje();

  nuevoCruce: CruceFronterizo = {
    pais: '',
    puestoFronterizo: '',
    fechaHora: ''
  };

  esEdicion = false;
  guardando = false;
  mensajeError = '';
  mensajeExito = '';

  constructor(
    private trailerService: TrailerService,
    private viajeService: ViajeService,
    private ubicacionService: UbicacionService
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  nuevoViaje(): Viaje {
    return {
      trailerId: 0,
      paisOrigen: '',
      paisDestino: '',
      ruta: '',
      fechaSalida: '',
      fechaEstimadaLlegada: '',
      paisActual: '',
      estado: 'Programado',
      crucesFronterizos: []
    };
  }

  cargarDatos(): void {

    this.trailerService.obtenerTrailers().subscribe({
      next: datos => this.trailers = datos,
      error: error => console.error('Error al cargar tráileres:', error)
    });

    this.cargarViajes();
  }

  cargarViajes(): void {

    this.viajeService.obtenerViajes().subscribe({

      next: datos => {

        this.viajes = datos.sort(
          (a, b) =>
            new Date(b.fechaSalida).getTime() -
            new Date(a.fechaSalida).getTime()
        );

      },

      error: error => {

        console.error('Error al cargar viajes:', error);
        this.mensajeError = 'No fue posible cargar los viajes.';

      }

    });

  }

  agregarCruce(): void {

    this.mensajeError = '';

    if (
      !this.nuevoCruce.pais.trim() ||
      !this.nuevoCruce.puestoFronterizo.trim() ||
      !this.nuevoCruce.fechaHora
    ) {

      this.mensajeError =
        'Completa el país, el puesto fronterizo y la fecha del cruce.';

      return;

    }

    const coordenadas = this.ubicacionService.obtenerCoordenadasPais(
      this.nuevoCruce.pais,
      this.viaje.trailerId
    );

    if (!coordenadas) {

      this.mensajeError =
        'El país del cruce no está configurado en la simulación GPS.';

      return;

    }

    const cruce: CruceFronterizo = {

      pais: this.nuevoCruce.pais.trim(),

      puestoFronterizo:
        this.nuevoCruce.puestoFronterizo.trim(),

      fechaHora:
        new Date(this.nuevoCruce.fechaHora).toISOString()

    };

    if (!this.viaje.crucesFronterizos) {
      this.viaje.crucesFronterizos = [];
    }

    this.viaje.crucesFronterizos.push(cruce);

    // El último cruce registrado determina el país actual.
    this.viaje.paisActual = cruce.pais;

    this.nuevoCruce = {
      pais: '',
      puestoFronterizo: '',
      fechaHora: ''
    };

  }

  eliminarCruce(indice: number): void {

    if (!this.viaje.crucesFronterizos) {
      return;
    }

    this.viaje.crucesFronterizos.splice(indice, 1);

    const cruces = this.viaje.crucesFronterizos;

    if (cruces.length > 0) {

      const ultimo = [...cruces].sort(
        (a, b) =>
          new Date(b.fechaHora).getTime() -
          new Date(a.fechaHora).getTime()
      )[0];

      this.viaje.paisActual = ultimo.pais;

    } else {

      this.viaje.paisActual = this.viaje.paisOrigen;

    }

  }

  guardarViaje(): void {

    this.mensajeError = '';
    this.mensajeExito = '';

    if (
      !this.viaje.trailerId ||
      !this.viaje.paisOrigen.trim() ||
      !this.viaje.paisDestino.trim() ||
      !this.viaje.ruta.trim() ||
      !this.viaje.fechaSalida ||
      !this.viaje.fechaEstimadaLlegada ||
      !this.viaje.paisActual.trim()
    ) {

      this.mensajeError = 'Completa todos los campos obligatorios.';
      return;

    }

    if (
      new Date(this.viaje.fechaEstimadaLlegada).getTime() <
      new Date(this.viaje.fechaSalida).getTime()
    ) {

      this.mensajeError =
        'La llegada estimada no puede ser anterior a la salida.';

      return;

    }

    // Comprobar que el país actual esté disponible en la simulación.
    const coordenadas = this.ubicacionService.obtenerCoordenadasPais(
      this.viaje.paisActual,
      this.viaje.trailerId
    );

    if (!coordenadas) {

      this.mensajeError =
        'El país actual no está configurado en la simulación GPS.';

      return;

    }

    this.guardando = true;

    const datos: Viaje = {

      ...this.viaje,

      paisOrigen: this.viaje.paisOrigen.trim(),
      paisDestino: this.viaje.paisDestino.trim(),
      paisActual: this.viaje.paisActual.trim(),
      ruta: this.viaje.ruta.trim(),

      fechaSalida: new Date(
        this.viaje.fechaSalida
      ).toISOString(),

      fechaEstimadaLlegada: new Date(
        this.viaje.fechaEstimadaLlegada
      ).toISOString(),

      crucesFronterizos: [
        ...(this.viaje.crucesFronterizos ?? [])
      ]

    };

    const peticion = this.esEdicion && this.viaje.id
      ? this.viajeService.actualizarViaje(this.viaje.id, datos)
      : this.viajeService.registrarViaje(datos);

    peticion.subscribe({

      next: () => {

        this.actualizarUbicacionYEstado(
          datos,
          coordenadas.latitud,
          coordenadas.longitud
        );

      },

      error: error => {

        console.error('Error al guardar viaje:', error);

        this.mensajeError = 'No fue posible guardar el viaje.';
        this.guardando = false;

      }

    });

  }

  private actualizarUbicacionYEstado(
    viaje: Viaje,
    latitud: number,
    longitud: number
  ): void {

    const nuevaUbicacion: Ubicacion = {

      trailerId: viaje.trailerId,
      latitud,
      longitud,
      fechaActualizacion: new Date().toISOString()

    };

    const nuevoEstado = this.obtenerEstadoTrailer(viaje.estado);

    forkJoin({

      ubicacion: this.ubicacionService.registrarUbicacion(
        nuevaUbicacion
      ),

      estado: this.trailerService.cambiarEstado(
        viaje.trailerId,
        nuevoEstado
      )

    }).subscribe({

      next: () => {

        this.mensajeExito =
          'Viaje, ubicación y estado del tráiler actualizados correctamente.';

        alert(this.mensajeExito);

        this.cancelarEdicion();
        this.cargarDatos();

        this.guardando = false;

      },

      error: error => {

        console.error(
          'Error al actualizar ubicación o estado del tráiler:',
          error
        );

        this.mensajeError =
          'El viaje se guardó, pero ocurrió un error al actualizar la ubicación o el estado del tráiler.';

        this.cargarDatos();
        this.guardando = false;

      }

    });

  }

  private obtenerEstadoTrailer(
    estado: EstadoViaje
  ): EstadoTrailer {

    switch (estado) {

      case 'Programado':
        return 'Asignado';

      case 'En curso':
      case 'Retrasado':
        return 'En tránsito';

      case 'Completado':
      case 'Cancelado':
        return 'Disponible';

    }

  }

  editarViaje(viaje: Viaje): void {

    this.viaje = {

      ...viaje,

      fechaSalida: this.fechaLocal(viaje.fechaSalida),

      fechaEstimadaLlegada:
        this.fechaLocal(viaje.fechaEstimadaLlegada),

      crucesFronterizos: [
        ...(viaje.crucesFronterizos ?? [])
      ]

    };

    this.nuevoCruce = {
      pais: '',
      puestoFronterizo: '',
      fechaHora: ''
    };

    this.esEdicion = true;
    this.mensajeError = '';
    this.mensajeExito = '';

  }

  fechaLocal(fecha: string): string {

    const date = new Date(fecha);
    const offset = date.getTimezoneOffset() * 60000;

    return new Date(date.getTime() - offset)
      .toISOString()
      .slice(0, 16);

  }

  cancelarEdicion(): void {

    this.viaje = this.nuevoViaje();

    this.nuevoCruce = {
      pais: '',
      puestoFronterizo: '',
      fechaHora: ''
    };

    this.esEdicion = false;
    this.mensajeError = '';
    this.mensajeExito = '';

  }

  eliminarViaje(id: number): void {

    if (!confirm('¿Deseas eliminar este viaje?')) {
      return;
    }

    this.viajeService.eliminarViaje(id).subscribe({

      next: () => {

        alert('Viaje eliminado correctamente.');
        this.cargarViajes();

      },

      error: error => {

        console.error(error);
        alert('No fue posible eliminar el viaje.');

      }

    });

  }

  nombreTrailer(id: number): string {

    const trailer = this.trailers.find(t => t.id === id);

    return trailer ? trailer.placa : 'Tráiler no encontrado';

  }

}
