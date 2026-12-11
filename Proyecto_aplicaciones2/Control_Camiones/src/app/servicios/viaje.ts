import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap, tap } from 'rxjs';

import { Viaje } from '../modelos/viaje.model';
import { ActividadService } from './actividad';
import { TipoActividad } from '../modelos/actividad.model';

@Injectable({
  providedIn: 'root'
})
export class ViajeService {

  private apiUrl = 'http://localhost:3000/viajes';

  constructor(
    private http: HttpClient,
    private actividadService: ActividadService
  ) {}

  obtenerViajes(): Observable<Viaje[]> {
    return this.http.get<Viaje[]>(this.apiUrl);
  }

  obtenerViajesTrailer(id: number): Observable<Viaje[]> {
    return this.http.get<Viaje[]>(
      `${this.apiUrl}?trailerId=${id}`
    );
  }

  registrarViaje(viaje: Viaje): Observable<Viaje> {
    return this.http.post<Viaje>(this.apiUrl, viaje).pipe(
      tap(nuevo => {
        this.registrarEvento(
          nuevo.trailerId,
          'Viaje registrado',
          `Se registró un viaje desde ${nuevo.paisOrigen} hasta ${nuevo.paisDestino}.`
        );

        (nuevo.crucesFronterizos || []).forEach(cruce => {
          this.registrarEvento(
            nuevo.trailerId,
            'Cruce fronterizo registrado',
            `Cruce por ${cruce.pais}, puesto fronterizo: ${cruce.puestoFronterizo}.`
          );
        });
      })
    );
  }

  actualizarViaje(id: number, viaje: Viaje): Observable<Viaje> {
    return this.http.get<Viaje>(`${this.apiUrl}/${id}`).pipe(
      switchMap(anterior =>
        this.http.put<Viaje>(
          `${this.apiUrl}/${id}`,
          viaje
        ).pipe(
          tap(actualizado => {
            this.registrarEvento(
              actualizado.trailerId,
              'Viaje actualizado',
              `Se actualizaron los datos del viaje de ${actualizado.paisOrigen} a ${actualizado.paisDestino}.`
            );

            const crucesAnteriores = anterior.crucesFronterizos || [];
            const crucesActuales = actualizado.crucesFronterizos || [];

            if (crucesActuales.length > crucesAnteriores.length) {
              const nuevosCruces = crucesActuales.slice(
                crucesAnteriores.length
              );

              nuevosCruces.forEach(cruce => {
                this.registrarEvento(
                  actualizado.trailerId,
                  'Cruce fronterizo registrado',
                  `Se registró un cruce por ${cruce.pais}, puesto fronterizo: ${cruce.puestoFronterizo}.`
                );
              });
            }

            if (crucesActuales.length < crucesAnteriores.length) {
              this.registrarEvento(
                actualizado.trailerId,
                'Cruce fronterizo eliminado',
                `Se eliminaron ${crucesAnteriores.length - crucesActuales.length} cruce(s) fronterizo(s) del viaje.`
              );
            }
          })
        )
      )
    );
  }

  eliminarViaje(id: number): Observable<void> {
    return this.http.get<Viaje>(`${this.apiUrl}/${id}`).pipe(
      switchMap(viaje =>
        this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
          tap(() => {
            this.registrarEvento(
              viaje.trailerId,
              'Viaje eliminado',
              `Se eliminó el viaje desde ${viaje.paisOrigen} hasta ${viaje.paisDestino}.`
            );
          })
        )
      )
    );
  }

  private registrarEvento(
    trailerId: number,
    tipo: TipoActividad,
    descripcion: string
  ): void {
    this.actividadService.registrarActividad({
      trailerId,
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