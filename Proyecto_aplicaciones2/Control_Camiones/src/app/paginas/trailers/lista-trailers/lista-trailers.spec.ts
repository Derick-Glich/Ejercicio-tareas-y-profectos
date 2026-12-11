import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListaTrailers } from './lista-trailers';

describe('ListaTrailers', () => {
  let component: ListaTrailers;
  let fixture: ComponentFixture<ListaTrailers>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaTrailers],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaTrailers);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
