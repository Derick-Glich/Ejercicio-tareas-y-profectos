import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin } from 'rxjs';

import { TrailerService } from '../../../servicios/trailer';
import { UbicacionService } from '../../../servicios/ubicacion';
import { ViajeService } from '../../../servicios/viaje';

import { Trailer } from '../../../modelos/trailer.model';
import { Ubicacion } from '../../../modelos/ubicacion.model';
import { Viaje } from '../../../modelos/viaje.model';

@Component({
  selector: 'app-busqueda-trailer',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe],
  templateUrl: './busqueda-trailer.html',
  styleUrl: './busqueda-trailer.css'
})
export class BusquedaTrailer {

  placa = '';

  trailer?: Trailer;
  ubicaciones: Ubicacion[] = [];
  viajes: Viaje[] = [];

  cargando = false;
  mensajeError = '';

  constructor(
    private trailerService: TrailerService,
    private ubicacionService: UbicacionService,
    private viajeService: ViajeService
  ) {}

  buscarTrailer(): void {

    const placaBuscada = this.placa.trim().toUpperCase();

    this.trailer = undefined;
    this.ubicaciones = [];
    this.viajes = [];
    this.mensajeError = '';

    if (!placaBuscada) {
      this.mensajeError = 'Escribe un número de placa para buscar.';
      return;
    }

    this.cargando = true;

    this.trailerService.obtenerTrailers().subscribe({

      next: trailers => {

        const encontrado = trailers.find(
          t => t.placa.trim().toUpperCase() === placaBuscada
        );

        if (!encontrado || encontrado.id === undefined) {

          this.mensajeError = 'No se encontró ningún tráiler con esa placa.';
          this.cargando = false;
          return;

        }

        this.trailer = encontrado;

        forkJoin({
          ubicaciones: this.ubicacionService.obtenerUbicacionesTrailer(
            encontrado.id
          ),
          viajes: this.viajeService.obtenerViajesTrailer(
            encontrado.id
          )
        }).subscribe({

          next: datos => {

            this.ubicaciones = datos.ubicaciones.sort(
              (a, b) =>
                new Date(b.fechaActualizacion).getTime() -
                new Date(a.fechaActualizacion).getTime()
            );

            this.viajes = datos.viajes.sort(
              (a, b) =>
                new Date(b.fechaSalida).getTime() -
                new Date(a.fechaSalida).getTime()
            );

            this.cargando = false;

          },

          error: error => {

            console.error('Error al consultar información:', error);

            this.mensajeError =
              'Se encontró el tráiler, pero no fue posible consultar todo su historial.';

            this.cargando = false;

          }

        });

      },

      error: error => {

        console.error('Error al buscar tráiler:', error);

        this.mensajeError = 'No fue posible realizar la búsqueda.';
        this.cargando = false;

      }

    });

  }

  get ultimaUbicacion(): Ubicacion | undefined {
    return this.ubicaciones[0];
  }

  obtenerEnlaceMapa(ubicacion: Ubicacion): string {
    return `https://www.google.com/maps?q=${ubicacion.latitud},${ubicacion.longitud}`;
  }

}
