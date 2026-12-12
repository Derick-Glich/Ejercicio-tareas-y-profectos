
export type EstadoViaje =
  | 'Programado'
  | 'En curso'
  | 'Completado'
  | 'Cancelado'
  | 'Retrasado';

// Información de cada cruce fronterizo
export interface CruceFronterizo {
  pais: string;
  puestoFronterizo: string;
  fechaHora: string;

  // NUEVO: tiempos de entrada y salida de aduana
  fechaHoraEntrada?: string;
  fechaHoraSalida?: string;
}

// Información de los viajes internacionales
export interface Viaje {
  id?: number;
  trailerId: number;

  paisOrigen: string;
  paisDestino: string;
  ruta: string;

  fechaSalida: string;
  fechaEstimadaLlegada: string;

  // NUEVO: fecha real de finalización del viaje
  fechaLlegadaReal?: string;

  // NUEVO: información para comparar distancias
  distanciaPlanificadaKm?: number;
  distanciaRecorridaKm?: number;

  paisActual: string;
  estado: EstadoViaje;

  // Historial de cruces fronterizos del viaje
  crucesFronterizos?: CruceFronterizo[];
}
