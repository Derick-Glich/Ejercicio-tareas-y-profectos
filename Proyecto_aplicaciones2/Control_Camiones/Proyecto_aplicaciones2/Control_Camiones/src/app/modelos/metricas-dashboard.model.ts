
export interface TiempoPromedioRuta {
  ruta: string;
  cantidadViajes: number;
  tiempoPromedioHoras: number;
}

export interface TiempoPromedioAduana {
  pais: string;
  puestoFronterizo: string;
  cantidadCruces: number;
  tiempoPromedioHoras: number;
}

export interface RutaConRetrasos {
  ruta: string;
  cantidadViajesRetrasados: number;
  retrasoPromedioHoras: number;
}

export interface ComparacionDistancia {
  ruta: string;
  distanciaPlanificadaKm: number;
  distanciaRecorridaKm: number;
  diferenciaKm: number;
}

export interface ViajesPorTrailer {
  trailerId: number;
  placa: string;
  cantidadViajes: number;
}

export interface OperacionesPorPais {
  pais: string;
  cantidadOperaciones: number;
}

export interface TiempoTransitoEntrePaises {
  paisOrigen: string;
  paisDestino: string;
  cantidadTramos: number;
  tiempoPromedioHoras: number;
}

export interface PorcentajeViajesCompletados {
  totalViajes: number;
  viajesCompletados: number;
  porcentaje: number;
}

export interface MetricasDashboard {
  tiempoPromedioPorRuta: TiempoPromedioRuta[];
  tiempoPromedioAduanas: TiempoPromedioAduana[];
  rutasConRetrasos: RutaConRetrasos[];
  comparacionDistancias: ComparacionDistancia[];
  viajesPorTrailer: ViajesPorTrailer[];
  operacionesPorPais: OperacionesPorPais[];
  tiempoTransitoEntrePaises: TiempoTransitoEntrePaises[];
  porcentajeViajesCompletados: PorcentajeViajesCompletados;
}
