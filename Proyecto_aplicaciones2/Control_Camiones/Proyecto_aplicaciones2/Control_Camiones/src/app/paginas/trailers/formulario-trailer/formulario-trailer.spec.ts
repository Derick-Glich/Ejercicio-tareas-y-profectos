import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormularioTrailer } from './formulario-trailer';

describe('FormularioTrailer', () => {
  let component: FormularioTrailer;
  let fixture: ComponentFixture<FormularioTrailer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormularioTrailer],
    }).compileComponents();

    fixture = TestBed.createComponent(FormularioTrailer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
