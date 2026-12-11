
import { Routes } from '@angular/router';

export const routes: Routes = [

  {
    path: '',
    redirectTo: 'trailers',
    pathMatch: 'full'
  },

  {
  path: 'dashboard',
  loadComponent: () =>
    import('./paginas/dashboard/panel-control/panel-control')
      .then(m => m.PanelControl)
  },

  {
    path: 'trailers',
    loadComponent: () =>
      import('./paginas/trailers/lista-trailers/lista-trailers')
        .then(m => m.ListaTrailers)
  },

  {
    path: 'registrar-trailer',
    loadComponent: () =>
      import('./paginas/trailers/formulario-trailer/formulario-trailer')
        .then(m => m.FormularioTrailer)
  },

  {
    path: 'editar-trailer/:id',
    loadComponent: () =>
      import('./paginas/trailers/formulario-trailer/formulario-trailer')
        .then(m => m.FormularioTrailer)
  },

  {
    path: 'monitoreo',
    loadComponent: () =>
      import('./paginas/monitoreo/monitoreo-ubicaciones/monitoreo-ubicaciones')
        .then(m => m.MonitoreoUbicaciones)
  },

  {
    path: 'viajes',
    loadComponent: () =>
      import('./paginas/viajes/gestion-viajes/gestion-viajes')
        .then(m => m.GestionViajes)
  },

  {
    path: 'mapa',
    loadComponent: () =>
      import('./paginas/monitoreo/mapa-trailers/mapa-trailers')
        .then(m => m.MapaTrailers)
  },

  {
    path: 'buscar-trailer',
    loadComponent: () =>
      import('./paginas/busqueda/busqueda-trailer/busqueda-trailer')
        .then(m => m.BusquedaTrailer)
  },

  {
  path: 'historial',
  loadComponent: () =>
    import('./paginas/historial/historial-actividades/historial-actividades')
      .then(m => m.HistorialActividades)
  },

];
