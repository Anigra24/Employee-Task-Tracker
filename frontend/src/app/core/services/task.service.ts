import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateTaskRequest,
  DeleteTaskResponse,
  TaskDetailResponse,
  TaskListResponse,
  TaskMutationResponse,
  TaskStatus,
  UpdateTaskRequest
} from '../models/api.models';

export interface TaskQuery {
  page?: number;
  limit?: number;
  status?: TaskStatus | '';
  employeeId?: number | '';
  projectId?: number | '';
  search?: string;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tasks`;

  list(query: TaskQuery = {}): Observable<TaskListResponse> {
    let params = new HttpParams();

    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));
    if (query.status) params = params.set('status', query.status);
    if (query.employeeId) params = params.set('employeeId', String(query.employeeId));
    if (query.projectId) params = params.set('projectId', String(query.projectId));
    if (query.search?.trim()) params = params.set('search', query.search.trim());

    return this.http.get<TaskListResponse>(this.baseUrl, { params });
  }

  getById(id: number): Observable<TaskDetailResponse> {
    return this.http.get<TaskDetailResponse>(`${this.baseUrl}/${id}`);
  }

  create(payload: CreateTaskRequest): Observable<TaskMutationResponse> {
    return this.http.post<TaskMutationResponse>(this.baseUrl, payload);
  }

  update(id: number, payload: UpdateTaskRequest): Observable<TaskMutationResponse> {
    return this.http.put<TaskMutationResponse>(`${this.baseUrl}/${id}`, payload);
  }

  updateStatus(id: number, status: TaskStatus): Observable<TaskMutationResponse> {
    return this.http.patch<TaskMutationResponse>(`${this.baseUrl}/${id}/status`, { status });
  }

  delete(id: number): Observable<DeleteTaskResponse> {
    return this.http.delete<DeleteTaskResponse>(`${this.baseUrl}/${id}`);
  }
}
