import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateProjectRequest,
  DeleteProjectResponse,
  ProjectDetailResponse,
  ProjectListResponse,
  ProjectMutationResponse,
  ProjectStatus,
  UpdateProjectRequest
} from '../models/api.models';

export interface ProjectQuery {
  page?: number;
  limit?: number;
  status?: ProjectStatus | '';
  managerId?: number | '';
  search?: string;
}

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/projects`;

  list(query: ProjectQuery = {}): Observable<ProjectListResponse> {
    let params = new HttpParams();

    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));
    if (query.status) params = params.set('status', query.status);
    if (query.managerId) params = params.set('managerId', String(query.managerId));
    if (query.search?.trim()) params = params.set('search', query.search.trim());

    return this.http.get<ProjectListResponse>(this.baseUrl, { params });
  }

  getById(id: number): Observable<ProjectDetailResponse> {
    return this.http.get<ProjectDetailResponse>(`${this.baseUrl}/${id}`);
  }

  create(payload: CreateProjectRequest): Observable<ProjectMutationResponse> {
    return this.http.post<ProjectMutationResponse>(this.baseUrl, payload);
  }

  update(id: number, payload: UpdateProjectRequest): Observable<ProjectMutationResponse> {
    return this.http.put<ProjectMutationResponse>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<DeleteProjectResponse> {
    return this.http.delete<DeleteProjectResponse>(`${this.baseUrl}/${id}`);
  }
}
