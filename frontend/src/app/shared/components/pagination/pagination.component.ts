import { Component, input, output } from '@angular/core';
import { Pagination } from '../../../core/models/api.models';

@Component({
  selector: 'app-pagination',
  standalone: true,
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.css'
})
export class PaginationComponent {
  readonly pagination = input<Pagination | null>(null);
  readonly pageChange = output<number>();
}
