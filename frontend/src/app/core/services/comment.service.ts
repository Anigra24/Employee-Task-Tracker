import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CommentListResponse,
  CreateCommentResponse
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class CommentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tasks`;

  list(taskId: number, page = 1, limit = 50): Observable<CommentListResponse> {
    const params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit));

    return this.http.get<CommentListResponse>(`${this.baseUrl}/${taskId}/comments`, { params });
  }

  create(taskId: number, commentText: string): Observable<CreateCommentResponse> {
    return this.http.post<CreateCommentResponse>(`${this.baseUrl}/${taskId}/comments`, {
      commentText
    });
  }
}
