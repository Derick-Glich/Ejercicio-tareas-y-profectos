
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap, tap } from 'rxjs';

import { Trailer, EstadoTrailer } from '../modelos/trailer.model';
import { ActividadService } from './actividad';
import { TipoActividad } from '../modelos/actividad.model';

@Injectable({
  providedIn: 'root'
})
export class TrailerService {

  private apiUrl = 'http://localhost:3000/trailers';

  constructor(
    private http: HttpClient,
    private actividadService: ActividadService
  ) {}

  // Consultar todos los tráileres
  obtenerTrailers(): Observable<Trailer[]> {
    return this.http.get<Trailer[]>(this.apiUrl);
  }

  // Consultar un tráiler por su ID
  obtenerTrailer(id: number): Observable<Trailer> {
    return this.http.get<Trailer>(`${this.apiUrl}/${id}`);
  }

  // Registrar un nuevo tráiler
  registrarTrailer(trailer: Trailer): Observable<Trailer> {
    return this.http.post<Trailer>(this.apiUrl, trailer).pipe(
      tap(nuevo => {
        if (nuevo.id !== undefined) {
          this.registrarEvento(
            nuevo.id,
            'Tráiler registrado',
            `Se registró el tráiler con placa ${nuevo.placa}.`,
            nuevo.placa
          );
        }
      })
    );
  }

  // Actualizar los datos de un tráiler
  actualizarTrailer(id: number, trailer: Trailer): Observable<Trailer> {
    return this.obtenerTrailer(id).pipe(
      switchMap(anterior =>
        this.http.put<Trailer>(`${this.apiUrl}/${id}`, trailer).pipe(
          tap(actualizado => {

            this.registrarEvento(
              id,
              'Tráiler actualizado',
              `Se actualizaron los datos del tráiler ${actualizado.placa}.`,
              actualizado.placa
            );

            // Registrar si también cambió su estado
            if (anterior.estado !== actualizado.estado) {
              this.registrarEvento(
                id,
                'Estado modificado',
                `El estado cambió de ${anterior.estado} a ${actualizado.estado}.`,
                actualizado.placa
              );
            }

          })
        )
      )
    );
  }

  // Cambiar únicamente el estado del tráiler
  cambiarEstado(id: number, estado: EstadoTrailer): Observable<Trailer> {
    return this.obtenerTrailer(id).pipe(
      switchMap(anterior =>
        this.http.patch<Trailer>(
          `${this.apiUrl}/${id}`,
          { estado }
        ).pipe(
          tap(actualizado => {

            if (anterior.estado !== estado) {
              this.registrarEvento(
                id,
                'Estado modificado',
                `El estado cambió de ${anterior.estado} a ${estado}.`,
                actualizado.placa
              );
            }

          })
        )
      )
    );
  }

  // Eliminar un tráiler y conservar su placa en el historial
  eliminarTrailer(id: number): Observable<void> {
    return this.obtenerTrailer(id).pipe(
      switchMap(trailer =>
        this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
          tap(() => {

            this.registrarEvento(
              id,
              'Tráiler eliminado',
              `Se eliminó el tráiler con placa ${trailer.placa}.`,
              trailer.placa
            );

          })
        )
      )
    );
  }

  // Registrar automáticamente cada actividad
  private registrarEvento(
    trailerId: number,
    tipo: TipoActividad,
    descripcion: string,
    placa?: string
  ): void {

    this.actividadService.registrarActividad({
      trailerId,
      placa,
      tipo,
      descripcion,
      fechaHora: new Date().toISOString()
    }).subscribe({
      error: error => console.error(
        'No se pudo guardar la actividad:',
        error
      )
    });

  }

}
