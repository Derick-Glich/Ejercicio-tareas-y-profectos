import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MonitoreoUbicaciones } from './monitoreo-ubicaciones';

describe('MonitoreoUbicaciones', () => {
  let component: MonitoreoUbicaciones;
  let fixture: ComponentFixture<MonitoreoUbicaciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MonitoreoUbicaciones],
    }).compileComponents();

    fixture = TestBed.createComponent(MonitoreoUbicaciones);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
