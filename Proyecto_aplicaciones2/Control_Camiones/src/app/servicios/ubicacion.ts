
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Ubicacion } from '../modelos/ubicacion.model';

export interface CoordenadasPais {
  latitud: number;
  longitud: number;
}

@Injectable({
  providedIn: 'root'
})
export class UbicacionService {

  private apiUrl = 'http://localhost:3000/ubicaciones';

  constructor(private http: HttpClient) {}

  obtenerUbicaciones(): Observable<Ubicacion[]> {
    return this.http.get<Ubicacion[]>(this.apiUrl);
  }

  obtenerUbicacionesTrailer(id: number): Observable<Ubicacion[]> {
    return this.http.get<Ubicacion[]>(
      `${this.apiUrl}?trailerId=${id}&_sort=fechaActualizacion&_order=desc`
    );
  }

  registrarUbicacion(ubicacion: Ubicacion): Observable<Ubicacion> {
    return this.http.post<Ubicacion>(this.apiUrl, ubicacion);
  }

  // Convierte el nombre del país en coordenadas simuladas.
  obtenerCoordenadasPais(
    pais: string,
    trailerId: number = 0
  ): CoordenadasPais | undefined {

    const nombre = pais
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    const paises: Record<string, CoordenadasPais> = {

      'guatemala': { latitud: 14.6349, longitud: -90.5069 },
      'mexico': { latitud: 19.4326, longitud: -99.1332 },
      'el salvador': { latitud: 13.6929, longitud: -89.2182 },
      'honduras': { latitud: 14.0723, longitud: -87.1921 },
      'nicaragua': { latitud: 12.1149, longitud: -86.2362 },
      'costa rica': { latitud: 9.9281, longitud: -84.0907 },
      'panama': { latitud: 8.9824, longitud: -79.5199 },
      'belice': { latitud: 17.2510, longitud: -88.7590 },
      'belize': { latitud: 17.2510, longitud: -88.7590 },

      'estados unidos': { latitud: 29.7604, longitud: -95.3698 },
      'eeuu': { latitud: 29.7604, longitud: -95.3698 },
      'usa': { latitud: 29.7604, longitud: -95.3698 },
      'canada': { latitud: 45.4215, longitud: -75.6972 },

      'colombia': { latitud: 4.7110, longitud: -74.0721 },
      'ecuador': { latitud: -0.1807, longitud: -78.4678 },
      'peru': { latitud: -12.0464, longitud: -77.0428 },
      'chile': { latitud: -33.4489, longitud: -70.6693 },
      'argentina': { latitud: -34.6037, longitud: -58.3816 },
      'brasil': { latitud: -15.7939, longitud: -47.8828 },
      'brazil': { latitud: -15.7939, longitud: -47.8828 }

    };

    const coordenadas = paises[nombre];

    if (!coordenadas) {
      return undefined;
    }

    // Pequeña variación para evitar que todos los tráileres
    // aparezcan exactamente en el mismo punto.
    const variacion = (trailerId % 5) * 0.004;

    return {
      latitud: coordenadas.latitud + variacion,
      longitud: coordenadas.longitud + variacion
    };
  }
}
