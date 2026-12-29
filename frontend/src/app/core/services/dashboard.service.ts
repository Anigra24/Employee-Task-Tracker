import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminDashboardData,
  DashboardResponse,
  UserDashboardData
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/dashboard`;

  getDashboard(): Observable<AdminDashboardData | UserDashboardData> {
    return this.http
      .get<DashboardResponse>(this.baseUrl)
      .pipe(map(response => response.dashboard));
  }
}
