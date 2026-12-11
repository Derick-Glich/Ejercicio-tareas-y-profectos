export type TipoActividad =
  | 'Tráiler registrado'
  | 'Tráiler actualizado'
  | 'Tráiler eliminado'
  | 'Estado modificado'
  | 'Viaje registrado'
  | 'Viaje actualizado'
  | 'Viaje eliminado'
  | 'Cruce fronterizo registrado'
  | 'Cruce fronterizo eliminado';

export interface Actividad {
  id?: number;
  trailerId: number;
  tipo: TipoActividad;
  descripcion: string;
  fechaHora: string;
}
export interface Actividad {
  id?: number;
  trailerId: number;
  placa?: string;
  tipo: TipoActividad;
  descripcion: string;
  fechaHora: string;
}