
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
  paisActual: string;
  estado: EstadoViaje;

  // Historial de cruces fronterizos del viaje
  crucesFronterizos?: CruceFronterizo[];
}
