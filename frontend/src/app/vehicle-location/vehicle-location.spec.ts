import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VehicleLocation } from './vehicle-location';

describe('VehicleLocation', () => {
  let component: VehicleLocation;
  let fixture: ComponentFixture<VehicleLocation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VehicleLocation],
    }).compileComponents();

    fixture = TestBed.createComponent(VehicleLocation);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
