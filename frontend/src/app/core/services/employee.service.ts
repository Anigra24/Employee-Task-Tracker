import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActiveFlag,
  CreateEmployeeRequest,
  DeleteEmployeeResponse,
  EmployeeListResponse,
  EmployeeResponse,
  UserRole
} from '../models/api.models';

export interface EmployeeQuery {
  page?: number;
  limit?: number;
  role?: UserRole | '';
  isActive?: ActiveFlag | '';
  search?: string;
}

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/employees`;

  list(query: EmployeeQuery = {}): Observable<EmployeeListResponse> {
    let params = new HttpParams();

    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));
    if (query.role) params = params.set('role', query.role);
    if (query.isActive) params = params.set('isActive', query.isActive);
    if (query.search?.trim()) params = params.set('search', query.search.trim());

    return this.http.get<EmployeeListResponse>(this.baseUrl, { params });
  }

  create(payload: CreateEmployeeRequest): Observable<EmployeeResponse> {
    return this.http.post<EmployeeResponse>(this.baseUrl, payload);
  }

  delete(id: number): Observable<DeleteEmployeeResponse> {
    return this.http.delete<DeleteEmployeeResponse>(`${this.baseUrl}/${id}`);
  }
}
