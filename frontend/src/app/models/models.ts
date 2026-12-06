import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { MakeService } from '../services/makeservice';
import { ModelService } from '../services/modelservices';
import { Model, Make } from '../models/model';
import { AddModel } from '../add-model/add-model';
import { NotificationService } from '../services/notifiservice';

interface Slice {
  id: number;
  name: string;
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, AddModel, RouterLink],
  selector: 'app-models',
  styleUrl: './models.css',
  templateUrl: './models.html',
})
export class Models implements OnInit {
  private readonly modelService = inject(ModelService);
  private readonly makeService = inject(MakeService);
  private readonly notify = inject(NotificationService);

  readonly pageSizeOptions = [1, 5, 10, 25, 50, 100];

  models = signal<Model[]>([]);
  makes = signal<Make[]>([]);
  keyword = signal<string>('');
  activeSearch = signal<string>('');
  loading = signal(true);
  editing = signal<Model | null>(null);
  drawerOpen = signal(false);

  page = signal<number>(1);
  pageSize = signal<number>(5);
  totalCount = signal<number>(0);

  getMakeName(makeId: number): string {
    const make = this.makes().find((m) => m.id === makeId);
    return make ? make.name : 'unknown';
  }

  slices = computed<Slice[]>(() => {
    return this.models().map((model) => ({
      id: model.id,
      name: model.name,
    }));
  });

  filtered = computed(() => this.models());

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalCount() / this.pageSize()))
  );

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

  startItem = computed(() =>
    this.totalCount() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1
  );

  endItem = computed(() =>
    Math.min(this.page() * this.pageSize(), this.totalCount())
  );

  ngOnInit() {
    this.loadModelsData();
  }

  loadModelsData() {
    this.loading.set(true);
    forkJoin({
      models: this.modelService.getModels(undefined, 1, 1000),
      makes: this.makeService.getMakes(1, 1000),
    }).subscribe({
      next: (response) => {
        this.makes.set(response.makes.items);
        this.applyModelsResult(response.models.items, response.models.totalCount);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.notify.handleHttpError(err);
      },
    });
  }

  loadModels(targetPage = this.page()) {
    this.page.set(targetPage);
    this.loading.set(true);

    const query = this.activeSearch().trim().toLowerCase();
    const requestPage = query ? 1 : this.page();
    const requestSize = query ? 1000 : this.pageSize();

    this.modelService.getModels(undefined, requestPage, requestSize).subscribe({
      next: (response) => {
        this.applyModelsResult(response.items, response.totalCount);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.notify.handleHttpError(err);
      },
    });
  }

  private applyModelsResult(items: Model[], apiTotalCount: number) {
    const query = this.activeSearch().trim().toLowerCase();

    if (query) {
      const matched = items.filter(
        (model) =>
          model.name.toLowerCase().includes(query) ||
          this.getMakeName(model.makeId).toLowerCase().includes(query)
      );
      const startIndex = (this.page() - 1) * this.pageSize();
      this.models.set(matched.slice(startIndex, startIndex + this.pageSize()));
      this.totalCount.set(matched.length);
    } else {
      const startIndex = (this.page() - 1) * this.pageSize();
      const pageItems =
        items.length > this.pageSize()
          ? items.slice(startIndex, startIndex + this.pageSize())
          : items;
      this.models.set(pageItems);
      this.totalCount.set(apiTotalCount);
    }
  }

  goToPage(targetPage: number) {
    if (targetPage < 1 || targetPage > this.totalPages() || targetPage === this.page()) {
      return;
    }
    this.loadModels(targetPage);
  }

  onPageSizeChange(value: string | number) {
    const newSize = Number(value) || 5;
    if (newSize === this.pageSize()) return;
    this.pageSize.set(newSize);
    this.loadModels(1);
  }

  onKeywordChange(value: string) {
    this.keyword.set(value);
    if (!value.trim() && this.activeSearch()) {
      this.activeSearch.set('');
      this.loadModels(1);
    }
  }

  search() {
    this.activeSearch.set(this.keyword().trim());
    this.loadModels(1);
  }

  openDrawer(model: Model | null) {
    this.editing.set(model);
    this.drawerOpen.set(true);
  }

  closeDrawer() {
    this.drawerOpen.set(false);
  }

  openCreate() {
    this.editing.set(null);
    this.drawerOpen.set(true);
  }

  openEdit(model: Model) {
    this.editing.set(model);
    this.drawerOpen.set(true);
  }

  onSaved() {
    this.drawerOpen.set(false);
    this.loadModels(this.page());
  }

  remove(model: Model) {
    const isConfirmed = confirm(`Are you sure you want to delete ${model.name}?`);
    if (!isConfirmed) return;

    this.modelService.delete(model.id).subscribe({
      next: () => {
        this.notify.success('Model deleted successfully!');
        const nextPage =
          this.models().length === 1 && this.page() > 1
            ? this.page() - 1
            : this.page();
        this.loadModels(nextPage);
      },
      error: (err: HttpErrorResponse) => {
        this.notify.handleHttpError(err, undefined);
      },
    });
  }
}