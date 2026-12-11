
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';

import { TrailerService } from '../../../servicios/trailer';
import { Trailer, EstadoTrailer } from '../../../modelos/trailer.model';

@Component({
  selector: 'app-lista-trailers',
  standalone: true,
  imports: [RouterLink, DecimalPipe],
  templateUrl: './lista-trailers.html',
  styleUrl: './lista-trailers.css'
})
export class ListaTrailers implements OnInit {

  trailers: Trailer[] = [];
  cargando = false;
  mensajeError = '';
  guardandoEstadoId: number | null = null;

  estados: EstadoTrailer[] = [
    'Disponible',
    'Asignado',
    'En servicio',
    'En tránsito',
    'Detenido',
    'En mantenimiento',
    'Fuera de servicio'
  ];

  constructor(private trailerService: TrailerService) {}

  ngOnInit(): void {
    this.obtenerTrailers();
  }

  // Consultar todos los trailers
  obtenerTrailers(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.trailerService.obtenerTrailers().subscribe({
      next: (datos) => {
        this.trailers = datos;
        this.cargando = false;
        console.log('Trailers cargados:', this.trailers);
      },
      error: (error) => {
        console.error('Error al obtener trailers:', error);
        this.mensajeError =
          'No se pudieron cargar los trailers. Verifica que JSON Server esté funcionando.';
        this.cargando = false;
      }
    });
  }

  // Cambiar el estado operativo de un trailer
  cambiarEstado(trailer: Trailer, nuevoEstado: EstadoTrailer): void {

    if (!trailer.id || trailer.estado === nuevoEstado) {
      return;
    }

    const estadoAnterior = trailer.estado;
    this.guardandoEstadoId = trailer.id;

    this.trailerService.cambiarEstado(
      trailer.id,
      nuevoEstado
    ).subscribe({
      next: (respuesta) => {
        trailer.estado = respuesta.estado;
        this.guardandoEstadoId = null;
        console.log('Estado actualizado:', respuesta);
      },
      error: (error) => {
        console.error('Error al cambiar el estado:', error);
        trailer.estado = estadoAnterior;
        this.guardandoEstadoId = null;
        alert('No fue posible actualizar el estado del trailer.');
      }
    });
  }

  // Obtener la clase CSS correspondiente a cada estado
  claseEstado(estado: EstadoTrailer): string {
    switch (estado) {
      case 'Disponible':
        return 'estado-disponible';

      case 'Asignado':
        return 'estado-asignado';

      case 'En servicio':
        return 'estado-servicio';

      case 'En tránsito':
        return 'estado-transito';

      case 'Detenido':
        return 'estado-detenido';

      case 'En mantenimiento':
        return 'estado-mantenimiento';

      case 'Fuera de servicio':
        return 'estado-fuera-servicio';

      default:
        return '';
    }
  }

  // Eliminar un trailer
  eliminarTrailer(id: number): void {

    const confirmar = confirm('¿Estás seguro de eliminar este trailer?');

    if (!confirmar) {
      return;
    }

    this.trailerService.eliminarTrailer(id).subscribe({
      next: () => {
        alert('Trailer eliminado correctamente.');
        this.obtenerTrailers();
      },
      error: (error) => {
        console.error('Error al eliminar:', error);
        alert('No fue posible eliminar el trailer.');
      }
    });
  }
}
