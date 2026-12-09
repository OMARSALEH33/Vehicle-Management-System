import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VehicleService } from '../services/vehicleservices';
import { Vehicle } from '../models/model';
import { VehicleForm } from '../vehicle-form/vehicle-form';
import { AuthService } from '../services/authservice';
import { HttpErrorResponse } from '@angular/common/http';
import { NotificationService } from '../services/notifiservice';
import { VehicleLocation } from '../vehicle-location/vehicle-location';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [CommonModule, FormsModule, VehicleForm, VehicleLocation],
  templateUrl: './vehicles.html',
  styleUrl: './vehicles.css',
})
export class Vehicles implements OnInit {
  private readonly vehicleService = inject(VehicleService);
  private readonly authService = inject(AuthService);
  private readonly notify = inject(NotificationService);

  readonly pageSizeOptions = [1, 5, 10, 25, 50, 100];

  vehicles = signal<Vehicle[]>([]);
  keyword = signal('');
  loading = signal(true);

  editing = signal<Vehicle | null>(null);
  drawerOpen = signal(false);

  selectedVehicleForMap = signal<Vehicle | null>(null);
  mapOpen = signal(false);

  page = signal(1);
  pageSize = signal(5);
  totalCount = signal(0);

  totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize())));

  pageNumbers = computed<(number | '...')[]>(() => {
    const total = this.totalPages();
    const current = this.page();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    if (current <= 4) {
      return [1, 2, 3, 4, 5, '...', total];
    }

    if (current >= total - 3) {
      return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
    }

    return [1, '...', current - 1, current, current + 1, '...', total];
  });

  startItem = computed(() => {
    if (this.totalCount() === 0) return 0;
    return (this.page() - 1) * this.pageSize() + 1;
  });

  endItem = computed(() => {
    return Math.min(this.page() * this.pageSize(), this.totalCount());
  });

  filtered = computed(() => {
    const query = this.keyword().trim().toLowerCase();
    if (!query) return this.vehicles();

    return this.vehicles().filter((vehicle) => {
      const searchFields = [
        vehicle.make.name,
        vehicle.model.name,
        vehicle.contact.phone,
        vehicle.contact.email ?? '',
        ...vehicle.features.map((f) => f.name),
      ];
      return searchFields.some((text) => text.toLowerCase().includes(query));
    });
  });

  ngOnInit() {
    this.loadVehicles();
  }

  loadVehicles(targetPage = this.page()) {
    this.page.set(targetPage);
    this.loading.set(true);

    this.vehicleService.getVehicles(this.page(), this.pageSize(), this.keyword()).subscribe({
      next: (response) => {
        this.vehicles.set(response.data.items);
        this.totalCount.set(response.data.totalCount);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  goToPage(targetPage: number) {
    if (targetPage < 1 || targetPage > this.totalPages() || targetPage === this.page()) {
      return;
    }
    this.loadVehicles(targetPage);
  }

  onPageSizeChange(value: string | number) {
    const newSize = Number(value) || 5;
    if (newSize === this.pageSize()) return;
    this.pageSize.set(newSize);
    this.loadVehicles(1);
  }

  search(value: string) {
    this.keyword.set(value);
    this.loadVehicles(1);
  }

  onKeywordChange(value: string) {
  this.keyword.set(value);
  if (!value.trim()) {
    this.loadVehicles(1);
    }
  }

  isRegistered(name: string): boolean {
    return name.toLowerCase().startsWith('regist');
  }

  openCreate() {
    this.editing.set(null);
    this.drawerOpen.set(true);
  }

  openEdit(vehicle: Vehicle) {
    this.editing.set(vehicle);
    this.drawerOpen.set(true);
  }

  closeDrawer() {
    this.drawerOpen.set(false);
  }

  onSaved() {
    this.drawerOpen.set(false);
    this.loadVehicles();
  }

  openMap(vehicle: Vehicle) {
    this.selectedVehicleForMap.set(vehicle);
    this.mapOpen.set(true);
  }

  closeMap() {
    this.mapOpen.set(false);
    this.selectedVehicleForMap.set(null);
  }
  onLocationSaved(updatedVehicle: Vehicle) {
    this.vehicles.update((list) =>
      list.map((item) => (item.id === updatedVehicle.id ? { ...item, ...updatedVehicle } : item))
    );
    this.selectedVehicleForMap.set(updatedVehicle);
    this.closeMap();
  }

   remove(vehicle: Vehicle) {
    const isConfirmed = confirm(`Are you sure you want to delete ${vehicle.name}?`);
    if (!isConfirmed) return;

    this.vehicleService.delete(vehicle.id).subscribe({
      next: () => {
        this.notify.success('Vehicle deleted successfully!');
        const nextPage =
          this.vehicles().length === 1 && this.page() > 1
            ? this.page() - 1
            : this.page();
        this.loadVehicles(nextPage);
      },
      error: (err: HttpErrorResponse) => {
        this.notify.handleHttpError(
          err,
          undefined,
        );
      },
    });
  }
}