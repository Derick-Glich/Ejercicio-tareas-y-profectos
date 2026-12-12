import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Actividad } from '../modelos/actividad.model';

@Injectable({
  providedIn: 'root'
})
export class ActividadService {

  private apiUrl = 'http://localhost:3000/actividades';

  constructor(private http: HttpClient) {}

  obtenerActividades(): Observable<Actividad[]> {
    return this.http.get<Actividad[]>(this.apiUrl);
  }

  registrarActividad(
    actividad: Omit<Actividad, 'id'>
  ): Observable<Actividad> {
    return this.http.post<Actividad>(this.apiUrl, actividad);
  }

  eliminarActividad(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}