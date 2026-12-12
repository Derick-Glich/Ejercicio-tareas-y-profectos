
export type EstadoTrailer =
  | 'Disponible'
  | 'Asignado'
  | 'En servicio'
  | 'En tránsito'
  | 'Detenido'
  | 'En mantenimiento'
  | 'Fuera de servicio';

export interface Trailer {
  id?: number;
  placa: string;
  paisRegistro: string;
  tipoTrailer: string;
  capacidad: number;
  descripcion: string;
  estado: EstadoTrailer;
}
