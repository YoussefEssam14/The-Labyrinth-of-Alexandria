import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment.development';
import { MazeDto } from '../dtos';
import { MazeSummaryDto } from '../dtos';
/**
 * @brief API service for maze-related operations.
 *
 * Provides methods to retrieve available mazes from the server.
 * Maze data includes layout, dimensions, entrance, and exit positions.
 */
@Injectable({ providedIn: 'root' })
export class MazeApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/mazes`;

  /**
   * @brief Retrieves all available mazes.
   * @returns Observable emitting an array of maze data transfer objects.
   */
  getAllMazes(): Observable<MazeSummaryDto[]> {
    return this.http.get<MazeSummaryDto[]>(this.baseUrl);
  }

  /**
   * @brief Retrieves an maze by its ID.
   * @returns Observable emitting an maze data transfer object.
   */
  getMazeById(id: number): Observable<MazeDto> {
    return this.http.get<MazeDto>(`${this.baseUrl}/${id}`);
  }

  /**
   * @brief Retrieves all available difficulty levels from the server.
   * @returns Observable emitting an array of difficulty level IDs.
   */
  getLevels(): Observable<string[]> {
    return this.http.get<string[]>(`${environment.apiBaseUrl}/levels`);
  }
}
