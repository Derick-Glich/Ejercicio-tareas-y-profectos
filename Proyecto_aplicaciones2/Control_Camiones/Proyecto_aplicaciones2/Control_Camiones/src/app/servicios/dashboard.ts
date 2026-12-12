
import { Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';

import { TrailerService } from './trailer';
import { ViajeService } from './viaje';

import { Viaje } from '../modelos/viaje.model';
import { Trailer } from '../modelos/trailer.model';

import {
  MetricasDashboard,
  TiempoPromedioRuta,
  TiempoPromedioAduana,
  RutaConRetrasos,
  ComparacionDistancia,
  ViajesPorTrailer,
  OperacionesPorPais,
  TiempoTransitoEntrePaises,
  PorcentajeViajesCompletados
} from '../modelos/metricas-dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  constructor(
    private viajeService: ViajeService,
    private trailerService: TrailerService
  ) {}

  // Consulta los datos y calcula los ocho indicadores.
  obtenerMetricas(): Observable<MetricasDashboard> {
    return forkJoin({
      viajes: this.viajeService.obtenerViajes(),
      trailers: this.trailerService.obtenerTrailers()
    }).pipe(
      map(({ viajes, trailers }) =>
        this.calcularMetricas(viajes, trailers)
      )
    );
  }

  private calcularMetricas(
    viajes: Viaje[],
    trailers: Trailer[]
  ): MetricasDashboard {

    return {
      tiempoPromedioPorRuta:
        this.calcularTiempoPromedioPorRuta(viajes),

      tiempoPromedioAduanas:
        this.calcularTiempoPromedioAduanas(viajes),

      rutasConRetrasos:
        this.calcularRutasConRetrasos(viajes),

      comparacionDistancias:
        this.calcularComparacionDistancias(viajes),

      viajesPorTrailer:
        this.calcularViajesPorTrailer(viajes, trailers),

      operacionesPorPais:
        this.calcularOperacionesPorPais(viajes),

      tiempoTransitoEntrePaises:
        this.calcularTiempoTransitoEntrePaises(viajes),

      porcentajeViajesCompletados:
        this.calcularPorcentajeViajesCompletados(viajes)
    };
  }

  // 1. Tiempo promedio de viaje por ruta.
  private calcularTiempoPromedioPorRuta(
    viajes: Viaje[]
  ): TiempoPromedioRuta[] {

    const grupos = new Map<string, number[]>();

    viajes
      .filter(v =>
        v.estado === 'Completado' &&
        this.esFechaValida(v.fechaSalida) &&
        this.esFechaValida(v.fechaLlegadaReal)
      )
      .forEach(v => {

        const horas = this.diferenciaHoras(
          v.fechaSalida,
          v.fechaLlegadaReal!
        );

        if (horas < 0) return;

        const ruta = this.obtenerNombreRuta(v);

        if (!grupos.has(ruta)) {
          grupos.set(ruta, []);
        }

        grupos.get(ruta)!.push(horas);
      });

    return Array.from(grupos.entries()).map(
      ([ruta, tiempos]) => ({
        ruta,
        cantidadViajes: tiempos.length,
        tiempoPromedioHoras: this.promedio(tiempos)
      })
    );
  }

  // 2. Tiempo promedio de espera en aduanas.
  private calcularTiempoPromedioAduanas(
    viajes: Viaje[]
  ): TiempoPromedioAduana[] {

    const grupos = new Map<
      string,
      { puesto: string; tiempos: number[] }
    >();

    viajes.forEach(v => {

      (v.crucesFronterizos || []).forEach(cruce => {

        if (
          !this.esFechaValida(cruce.fechaHoraEntrada) ||
          !this.esFechaValida(cruce.fechaHoraSalida)
        ) {
          return;
        }

        const horas = this.diferenciaHoras(
          cruce.fechaHoraEntrada!,
          cruce.fechaHoraSalida!
        );

        if (horas < 0) return;

        const pais = cruce.pais || 'Sin país';
        const puesto = cruce.puestoFronterizo || 'Sin puesto';
        const clave = `${pais}|${puesto}`;

        if (!grupos.has(clave)) {
          grupos.set(clave, {
            puesto,
            tiempos: []
          });
        }

        grupos.get(clave)!.tiempos.push(horas);
      });
    });

    return Array.from(grupos.entries()).map(
      ([clave, datos]) => ({
        pais: clave.split('|')[0],
        puestoFronterizo: datos.puesto,
        cantidadCruces: datos.tiempos.length,
        tiempoPromedioHoras: this.promedio(datos.tiempos)
      })
    );
  }

  // 3. Rutas con mayores retrasos.
  private calcularRutasConRetrasos(
    viajes: Viaje[]
  ): RutaConRetrasos[] {

    const grupos = new Map<string, number[]>();
    const ahora = new Date();

    viajes.forEach(v => {

      if (!this.esFechaValida(v.fechaEstimadaLlegada)) {
        return;
      }

      let horasRetraso = 0;

      if (
        v.estado === 'Completado' &&
        this.esFechaValida(v.fechaLlegadaReal)
      ) {
        horasRetraso = this.diferenciaHoras(
          v.fechaEstimadaLlegada,
          v.fechaLlegadaReal!
        );
      } else if (
        v.estado === 'Retrasado' ||
        v.estado === 'En curso'
      ) {
        horasRetraso = (
          ahora.getTime() -
          new Date(v.fechaEstimadaLlegada).getTime()
        ) / 3600000;
      }

      if (horasRetraso <= 0) return;

      const ruta = this.obtenerNombreRuta(v);

      if (!grupos.has(ruta)) {
        grupos.set(ruta, []);
      }

      grupos.get(ruta)!.push(horasRetraso);
    });

    return Array.from(grupos.entries())
      .map(([ruta, retrasos]) => ({
        ruta,
        cantidadViajesRetrasados: retrasos.length,
        retrasoPromedioHoras: this.promedio(retrasos)
      }))
      .sort(
        (a, b) =>
          b.retrasoPromedioHoras - a.retrasoPromedioHoras
      );
  }

  // 4. Comparación entre distancia planificada y recorrida.
  private calcularComparacionDistancias(
    viajes: Viaje[]
  ): ComparacionDistancia[] {

    return viajes
      .filter(v =>
        v.distanciaPlanificadaKm !== undefined &&
        v.distanciaRecorridaKm !== undefined &&
        Number.isFinite(Number(v.distanciaPlanificadaKm)) &&
        Number.isFinite(Number(v.distanciaRecorridaKm))
      )
      .map(v => ({
        ruta: this.obtenerNombreRuta(v),
        distanciaPlanificadaKm: Number(v.distanciaPlanificadaKm),
        distanciaRecorridaKm: Number(v.distanciaRecorridaKm),
        diferenciaKm:
          Number(v.distanciaRecorridaKm) -
          Number(v.distanciaPlanificadaKm)
      }));
  }

  // 5. Cantidad de viajes por tráiler.
  private calcularViajesPorTrailer(
    viajes: Viaje[],
    trailers: Trailer[]
  ): ViajesPorTrailer[] {

    return trailers.map(trailer => ({
      trailerId: trailer.id!,
      placa: trailer.placa,
      cantidadViajes: viajes.filter(
        v => v.trailerId === trailer.id
      ).length
    }))
    .sort(
      (a, b) => b.cantidadViajes - a.cantidadViajes
    );
  }

  // 6. Países con mayor volumen de operaciones.
  private calcularOperacionesPorPais(
    viajes: Viaje[]
  ): OperacionesPorPais[] {

    const operaciones = new Map<string, number>();

    const registrarPais = (pais: string) => {
      const nombre = pais.trim();

      if (!nombre) return;

      const clave = nombre.toLowerCase();
      const anterior = operaciones.get(clave) || 0;

      operaciones.set(clave, anterior + 1);
    };

    viajes.forEach(v => {

      registrarPais(v.paisOrigen);
      registrarPais(v.paisDestino);

      (v.crucesFronterizos || []).forEach(cruce => {
        registrarPais(cruce.pais);
      });
    });

    return Array.from(operaciones.entries())
      .map(([pais, cantidad]) => ({
        pais: this.formatearPais(pais),
        cantidadOperaciones: cantidad
      }))
      .sort(
        (a, b) =>
          b.cantidadOperaciones - a.cantidadOperaciones
      );
  }

  // 7. Tiempo de tránsito entre países.
  // Se calcula entre la salida de una aduana y la entrada
  // a la siguiente. Se necesitan ambas fechas registradas.
  private calcularTiempoTransitoEntrePaises(
    viajes: Viaje[]
  ): TiempoTransitoEntrePaises[] {

    const grupos = new Map<string, number[]>();

    viajes.forEach(v => {

      const cruces = [...(v.crucesFronterizos || [])]
        .filter(c =>
          this.esFechaValida(c.fechaHoraEntrada) &&
          this.esFechaValida(c.fechaHoraSalida) &&
          !!c.pais?.trim()
        )
        .sort(
          (a, b) =>
            new Date(a.fechaHoraEntrada!).getTime() -
            new Date(b.fechaHoraEntrada!).getTime()
        );

      for (let i = 0; i < cruces.length - 1; i++) {

        const actual = cruces[i];
        const siguiente = cruces[i + 1];

        const paisOrigen = actual.pais.trim();
        const paisDestino = siguiente.pais.trim();

        if (
          paisOrigen.toLowerCase() ===
          paisDestino.toLowerCase()
        ) {
          continue;
        }

        const horas = this.diferenciaHoras(
          actual.fechaHoraSalida!,
          siguiente.fechaHoraEntrada!
        );

        if (horas < 0) continue;

        const clave =
          `${paisOrigen.toLowerCase()}|${paisDestino.toLowerCase()}`;

        if (!grupos.has(clave)) {
          grupos.set(clave, []);
        }

        grupos.get(clave)!.push(horas);
      }
    });

    return Array.from(grupos.entries()).map(
      ([clave, tiempos]) => {
        const [paisOrigen, paisDestino] = clave.split('|');

        return {
          paisOrigen: this.formatearPais(paisOrigen),
          paisDestino: this.formatearPais(paisDestino),
          cantidadTramos: tiempos.length,
          tiempoPromedioHoras: this.promedio(tiempos)
        };
      }
    );
  }

  // 8. Porcentaje de viajes completados satisfactoriamente.
  // Los viajes cancelados no forman parte del total evaluado.
  private calcularPorcentajeViajesCompletados(
    viajes: Viaje[]
  ): PorcentajeViajesCompletados {

    const viajesEvaluados = viajes.filter(
      v => v.estado !== 'Cancelado'
    );

    const completados = viajesEvaluados.filter(
      v =>
        v.estado === 'Completado' &&
        this.esFechaValida(v.fechaLlegadaReal)
    ).length;

    const total = viajesEvaluados.length;

    return {
      totalViajes: total,
      viajesCompletados: completados,
      porcentaje: total > 0
        ? (completados / total) * 100
        : 0
    };
  }

  // Funciones auxiliares para los cálculos.
  private diferenciaHoras(
    fechaInicio: string,
    fechaFin: string
  ): number {

    return (
      new Date(fechaFin).getTime() -
      new Date(fechaInicio).getTime()
    ) / 3600000;
  }

  private promedio(valores: number[]): number {

    if (valores.length === 0) return 0;

    const total = valores.reduce(
      (suma, valor) => suma + valor,
      0
    );

    return Number((total / valores.length).toFixed(2));
  }

  private esFechaValida(
    fecha?: string
  ): boolean {

    return !!fecha &&
      !Number.isNaN(new Date(fecha).getTime());
  }

  private obtenerNombreRuta(viaje: Viaje): string {

    return viaje.ruta?.trim() ||
      `${viaje.paisOrigen} - ${viaje.paisDestino}`;
  }

  private formatearPais(pais: string): string {

    return pais
      .split(' ')
      .map(palabra =>
        palabra.charAt(0).toUpperCase() +
        palabra.slice(1)
      )
      .join(' ');
  }
}
