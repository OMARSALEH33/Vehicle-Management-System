import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { MakeService } from '../services/makeservice';
import { NotificationService } from '../services/notifiservice';
import { Make } from '../models/model';
import { AddMakes } from '../add-makes/add-makes';

interface Slice {
  id: number;
  name: string;
}

@Component({
  selector: 'app-makes',
  standalone: true,
  imports: [RouterLink, AddMakes, CommonModule, FormsModule],
  templateUrl: './makes.html',
  styleUrl: './makes.css',
})
export class Makes implements OnInit {
  private readonly makeService = inject(MakeService);
  private readonly notify = inject(NotificationService);

  readonly pageSizeOptions = [1, 5, 10, 25, 50, 100];

  makes = signal<Make[]>([]);
  keyword = signal<string>('');
  activeSearch = signal<string>('');
  loading = signal(true);

  editing = signal<Make | null>(null);
  drawerOpen = signal(false);

  page = signal<number>(1);
  pageSize = signal<number>(5);
  totalCount = signal<number>(0);

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalCount() / this.pageSize()))
  );

  startItem = computed(() =>
    this.totalCount() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1
  );

  endItem = computed(() =>
    Math.min(this.page() * this.pageSize(), this.totalCount())
  );

  slices = computed<Slice[]>(() => {
    return this.makes().map((make) => ({
      id: make.id,
      name: make.name,
    }));
  });

  filtered = computed(() => {
    const query = this.activeSearch().trim().toLowerCase();
    if (!query) return this.makes();

    return this.makes().filter(
      (make) =>
        make.name.toLowerCase().includes(query) ||
        make.code.toLowerCase().includes(query)
    );
  });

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

  ngOnInit() {
    this.loadMakes(1);
  }

 loadMakes(targetPage = this.page()) {
    this.page.set(targetPage);
    this.loading.set(true);

    const query = this.activeSearch().trim().toLowerCase();
    const requestPage = query ? 1 : this.page();
    const requestSize = query ? 1000 : this.pageSize();

    this.makeService.getMakes(requestPage, requestSize).subscribe({
      next: (data) => {
        if (query) {
          const matched = data.items.filter(
            (make) =>
              make.name.toLowerCase().includes(query) ||
              make.code.toLowerCase().includes(query)
          );
          const startIndex = (this.page() - 1) * this.pageSize();
          this.makes.set(matched.slice(startIndex, startIndex + this.pageSize()));
          this.totalCount.set(matched.length);
        } else {
          this.makes.set(data.items);
          this.totalCount.set(data.totalCount);
        }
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
    this.loadMakes(targetPage);
  }

  PageSizeChange(value: string | number) {
    const newSize = Number(value) || 5;
    if (newSize === this.pageSize()) return;
    this.pageSize.set(newSize);
    this.loadMakes(1);
  }

  onKeywordChange(value: string) {
    this.keyword.set(value);
    if (!value.trim() && this.activeSearch()) {
      this.activeSearch.set('');
      this.loadMakes(1);
    }
  }

  search() {
    this.activeSearch.set(this.keyword().trim());
    this.loadMakes(1);
  }

  openDrawer(make: Make | null) {
    this.editing.set(make);
    this.drawerOpen.set(true);
  }

  closeDrawer() {
    this.drawerOpen.set(false);
  }

  openCreate() {
    this.editing.set(null);
    this.drawerOpen.set(true);
  }

  openEdit(make: Make) {
    this.editing.set(make);
    this.drawerOpen.set(true);
  }

  onSaved() {
    this.drawerOpen.set(false);
    this.loadMakes(this.page());
  }

  remove(make: Make) {
    const isConfirmed = confirm(`Are you sure you want to delete ${make.name}?`);
    if (!isConfirmed) return;

    this.makeService.delete(make.id).subscribe({
      next: () => {
        this.notify.success('Make deleted successfully!');
        const nextPage =
          this.makes().length === 1 && this.page() > 1
            ? this.page() - 1
            : this.page();
        this.loadMakes(nextPage);
      },
      error: (err: HttpErrorResponse) => {
        this.notify.handleHttpError(err, undefined);
      },
    });
  }
}