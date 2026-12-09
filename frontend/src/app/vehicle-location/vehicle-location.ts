import {AfterViewInit,Component,OnDestroy,computed,effect,inject,input,output,signal,} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import * as L from 'leaflet';

import { Vehicle } from '../models/model';
import { VehicleService } from '../services/vehicleservices';
import { AuthService } from '../services/authservice';
import { NotificationService } from '../services/notifiservice';

@Component({
  selector: 'app-vehicle-location',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './vehicle-location.html',
  styleUrl: './vehicle-location.css',
})
export class VehicleLocation implements AfterViewInit, OnDestroy {
  private readonly vehicleService = inject(VehicleService);
  private readonly authService = inject(AuthService);
  private readonly notify = inject(NotificationService);

  vehicle = input.required<Vehicle>();
  saved = output<Vehicle>();
  closed = output<void>();

  readonly canEdit = computed(() => this.authService.isAdmin());

  latitude = signal<number | null>(null);
  longitude = signal<number | null>(null);
  saving = signal(false);

  private map?: L.Map;
  private marker?: L.Marker;
  private viewReady = false;

  constructor() {
    effect(() => {
      const current = this.vehicle();
      this.latitude.set(current.latitude ?? null);
      this.longitude.set(current.longitude ?? null);

      if (this.viewReady) {
        this.initMap();
      }
    });
  }

  ngAfterViewInit() {
    this.viewReady = true;
    this.initMap();
  }

  ngOnDestroy() {
    this.map?.remove();
  }

  private initMap() {
    this.map?.remove();
    this.marker = undefined;

    const lat = this.latitude();
    const lng = this.longitude();
    const editable = this.canEdit();

    this.map = L.map('vehicle-map-canvas');

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);

    if (lat != null && lng != null) {
      this.map.setView([lat, lng], 13.5);
      this.setMarker(lat, lng, editable);
    } else {
      this.map.setView([0, 0], 2);
    }

    if (editable) {
      this.map.on('click', (e: L.LeafletMouseEvent) => {
        this.latitude.set(Number(e.latlng.lat.toFixed(6)));
        this.longitude.set(Number(e.latlng.lng.toFixed(6)));
        this.setMarker(e.latlng.lat, e.latlng.lng, true);
      });
    }

    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  private setMarker(lat: number, lng: number, draggable: boolean) {
    if (!this.map) return;

    if (!this.marker) {
      this.marker = L.marker([lat, lng], { draggable }).addTo(this.map);

      if (draggable) {
        this.marker.on('dragend', () => {
          const pos = this.marker?.getLatLng();
          if (pos) {
            this.latitude.set(Number(pos.lat.toFixed(6)));
            this.longitude.set(Number(pos.lng.toFixed(6)));
          }
        });
      }
    } else {
      this.marker.setLatLng([lat, lng]);
    }
  }

  save() {
    if (!this.canEdit()) return;
    const lat = this.latitude();
    const lng = this.longitude();
    if (lat === null || lng === null) return;

    this.saving.set(true);
    this.vehicleService
      .updateLocation(this.vehicle().id, { latitude: lat, longitude: lng })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (updated) => {
          this.notify.success('Vehicle location updated successfully!');
          this.saved.emit(updated);
        },
        error: (err: HttpErrorResponse) => {
          this.notify.handleHttpError(err, undefined);
        },
      });
  }

  close() {
    this.closed.emit();
  }
}