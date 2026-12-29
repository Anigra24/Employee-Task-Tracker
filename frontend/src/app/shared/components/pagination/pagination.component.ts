import { Component, input, output } from '@angular/core';
import { Pagination } from '../../../core/models/api.models';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (pagination(); as p) {
      @if (p.totalPages > 0) {
        <div class="pagination-bar">
          <span class="pagination-info">
            Page {{ p.currentPage }} of {{ p.totalPages }} · {{ p.totalRecords }} record{{ p.totalRecords === 1 ? '' : 's' }}
          </span>
          <div class="pagination-controls">
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="p.currentPage <= 1"
              (click)="pageChange.emit(p.currentPage - 1)"
            >
              Previous
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              [disabled]="p.currentPage >= p.totalPages"
              (click)="pageChange.emit(p.currentPage + 1)"
            >
              Next
            </button>
          </div>
        </div>
      }
    }
  `,
  styles: [`
    .pagination-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.85rem 1.25rem;
      border-top: 1px solid var(--border);
      background: var(--bg-subtle);
    }
    .pagination-info {
      font-size: 0.82rem;
      color: var(--text-muted);
    }
    .pagination-controls {
      display: flex;
      gap: 0.45rem;
    }
  `]
})
export class PaginationComponent {
  readonly pagination = input<Pagination | null>(null);
  readonly pageChange = output<number>();
}
