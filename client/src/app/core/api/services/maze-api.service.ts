import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment.development';
import { MazeDto } from '../dtos';

@Injectable({ providedIn: 'root' })
export class MazeApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/mazes`;

  /**
   * Get all available mazes
   * GET /api/mazes
   */
  getAllMazes(): Observable<MazeDto[]> {
    return this.http.get<MazeDto[]>(this.baseUrl);
  }

}
