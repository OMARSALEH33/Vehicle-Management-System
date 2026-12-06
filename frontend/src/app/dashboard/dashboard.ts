import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { MakeService } from '../services/makeservice';
import { ModelService } from '../services/modelservices';
import { VehicleService } from '../services/vehicleservices';
import { Make, VehicleModel } from '../models/model';
import { RouterOutlet } from '@angular/router';
import { Slice } from '../models/model'
@Component({
  selector: 'app-dashboard',
  imports: [RouterOutlet],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly makeService = inject(MakeService);
  private readonly modelService = inject(ModelService);
  private readonly vehicleService = inject(VehicleService);

  readonly pageSizeOptions = [1, 5, 10, 25, 50, 100];

  makes = signal<Make[]>([]);
  models = signal<VehicleModel[]>([]);
  chartMakes = signal<Make[]>([]);
  chartModels = signal<VehicleModel[]>([]);
  vehiclesCount = signal(0);
  hovered = signal<Slice | null>(null);
  makesPage = signal<number>(1);
  modelsPage = signal<number>(1);
  vehiclePage = signal<number>(1);
  makesPageSize = signal<number>(5);
  modelsPageSize = signal<number>(5);
  vehiclePageSize = signal<number>(5);
  totalMakesCount = signal<number>(0);

  totalModels = computed(() => this.chartModels().length);

  slices = computed<Slice[]>(() => {
    const allMakes = this.chartMakes();
    const allModels = this.chartModels();
    const maxVisible = 6;

    const counts = allMakes.map((make) => ({
      id: make.id,
      name: make.name,
      models: allModels.filter((model) => model.makeId === make.id).length,
    }));

    let items = counts;
    if (counts.length > maxVisible) {
      const visible = counts.slice(0, maxVisible);
      const rest = counts.slice(maxVisible);
      const otherModelsCount = rest.reduce((sum, item) => sum + item.models, 0);

      items = [
        ...visible,
        {
          id: -1,
          name: `Other (${rest.length})`,
          models: otherModelsCount,
        },
      ];
    }

    const totalModelsCount = counts.reduce((sum, current) => sum + current.models, 0);
    let startAngle = -Math.PI / 2;

    return counts.map((sliceData, index) => {
      const angle = totalModelsCount ? (sliceData.models / totalModelsCount) * 2 * Math.PI : 0;
      const endAngle = startAngle + angle;
      const path = this.calculateArcPath(startAngle, endAngle, angle);

      startAngle = endAngle;

      const lightness = 35 + index * (45 / Math.max(counts.length - 1, 1));
      const color = `hsl(217, 85%, ${lightness}%)`;

      return { ...sliceData, color, path };
    });
  });

  ngOnInit() {
    this.loadDashboardData();
  }

  private loadDashboardData() {
    forkJoin({
      makes: this.makeService.getMakes(this.makesPage(), this.makesPageSize()),
      allMakes: this.makeService.getMakes(1, 100),
      models: this.modelService.getModels(undefined, this.modelsPage(), this.modelsPageSize()),
      allModels: this.modelService.getModels(undefined, 1, 100),
      vehicles: this.vehicleService.getVehicles(),
    }).subscribe({
      next: ({ makes, models, vehicles, allMakes, allModels }) => {
        this.makes.set(makes.items);
        this.totalMakesCount.set(makes.totalCount);
        this.chartMakes.set(allMakes.items);
        this.chartModels.set(allModels.items);    
        this.models.set(models.items);
        this.vehiclesCount.set(vehicles.data.totalCount);
      },
    });
  }

  goToMakesPage(targetPage: number) {
    if (targetPage < 1 || targetPage > this.makesTotalPages() || targetPage === this.makesPage()) {
      return;
    }
    this.loadMakesPage(targetPage);
  }

  PageSizeChange(value: string | number) {
    const newSize = Number(value) || 5;
    if (newSize === this.makesPageSize()) return;
    this.makesPageSize.set(newSize);
    this.loadMakesPage(1);
  }

  loadMakesPage(targetPage = this.makesPage()) {
    this.makesPage.set(targetPage);
    this.makeService.getMakes(this.makesPage(), this.makesPageSize()).subscribe({
      next: (res) => {
        this.makes.set(res.items);
        this.totalMakesCount.set(res.totalCount);
      },
    });
  }

  makesTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalMakesCount() / this.makesPageSize()))
  );

  makesPageNumbers = computed<(number | '...')[]>(() => {
    const total = this.makesTotalPages();
    const current = this.makesPage();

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

  makesStartItem = computed(() =>
    this.totalMakesCount() === 0 ? 0 : (this.makesPage() - 1) * this.makesPageSize() + 1
  );

  makesEndItem = computed(() =>
    Math.min(this.makesPage() * this.makesPageSize(), this.totalMakesCount())
  );

  private calculateArcPath(start: number, end: number, angle: number): string {
    if (angle === 0) return '';
    if (angle >= 2 * Math.PI - 0.0001) {
      return 'M 100 10 A 90 90 0 1 1 100 190 A 90 90 0 1 1 100 10 Z';
    }

    const x1 = 100 + 90 * Math.cos(start);
    const y1 = 100 + 90 * Math.sin(start);
    const x2 = 100 + 90 * Math.cos(end);
    const y2 = 100 + 90 * Math.sin(end);
    const largeArcFlag = angle > Math.PI ? 1 : 0;

    return `M 100 100 L ${x1} ${y1} A 90 90 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
  }
}