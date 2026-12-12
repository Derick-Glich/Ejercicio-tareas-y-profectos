
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';

import { TrailerService } from '../../../servicios/trailer';
import { Trailer, EstadoTrailer } from '../../../modelos/trailer.model';

@Component({
  selector: 'app-formulario-trailer',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './formulario-trailer.html',
  styleUrl: './formulario-trailer.css'
})
export class FormularioTrailer implements OnInit {

  trailer: Trailer = {
    placa: '',
    paisRegistro: '',
    tipoTrailer: '',
    capacidad: 0,
    descripcion: '',
    estado: 'Disponible'
  };

  estados: EstadoTrailer[] = [
    'Disponible',
    'Asignado',
    'En servicio',
    'En tránsito',
    'Detenido',
    'En mantenimiento',
    'Fuera de servicio'
  ];

  esEdicion = false;
  idTrailer = 0;
  guardando = false;
  mensajeError = '';

  constructor(
    private trailerService: TrailerService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.esEdicion = true;
      this.idTrailer = Number(id);
      this.cargarTrailer(this.idTrailer);
    }
  }

  cargarTrailer(id: number): void {
    this.trailerService.obtenerTrailer(id).subscribe({
      next: (datos) => {
        this.trailer = datos;
      },
      error: (error) => {
        console.error('Error al cargar el trailer:', error);
        this.mensajeError = 'No fue posible cargar la información del trailer.';
      }
    });
  }

  guardarTrailer(): void {
    this.mensajeError = '';

    if (
      !this.trailer.placa.trim() ||
      !this.trailer.paisRegistro ||
      !this.trailer.tipoTrailer ||
      this.trailer.capacidad <= 0
    ) {
      this.mensajeError = 'Completa todos los campos obligatorios.';
      return;
    }

    this.trailer.placa = this.trailer.placa.trim().toUpperCase();
    this.guardando = true;

    if (this.esEdicion) {
      this.trailerService.actualizarTrailer(
        this.idTrailer,
        this.trailer
      ).subscribe({
        next: () => {
          alert('Trailer actualizado correctamente.');
          this.guardando = false;
          this.router.navigateByUrl('/trailers');
        },
        error: (error) => {
          console.error('Error al actualizar trailer:', error);
          this.mensajeError = 'No fue posible actualizar el trailer.';
          this.guardando = false;
        }
      });

    } else {
      this.trailerService.registrarTrailer(this.trailer).subscribe({
        next: () => {
          alert('Trailer registrado correctamente.');
          this.guardando = false;
          this.router.navigateByUrl('/trailers');
        },
        error: (error) => {
          console.error('Error al registrar trailer:', error);
          this.mensajeError = 'No fue posible registrar el trailer.';
          this.guardando = false;
        }
      });
    }
  }
}
