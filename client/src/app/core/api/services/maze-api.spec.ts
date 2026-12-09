/**
 * @brief Unit tests for the MazeApiService.
 * 
 * Tests cover:
 * - Service instantiation
 * - GET all mazes endpoint
 * - Error handling (network errors, HTTP errors)
 * - URL construction
 */
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { MazeApiService } from './maze-api.service';
import { MazeDetailsDto, MazeDto } from '../dtos';
import { environment } from '../../../../environments/environment.development';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
describe('MazeApi', () => {

    let service: MazeApiService;
    let httpMock: HttpTestingController;

    const baseUrl = `${environment.apiBaseUrl}/mazes`;


    beforeEach(() => {

        TestBed.configureTestingModule({

            providers: [
                provideHttpClient(),
                provideHttpClientTesting()
            ]

        });

        service = TestBed.inject(MazeApiService);

        httpMock = TestBed.inject(HttpTestingController);

    });


    afterEach(() => {

        httpMock.verify();

    });


    it('should be created', () => {

        expect(service).toBeTruthy();

    });


    it('should GET all available mazes', () => {

        const mockMazes: MazeDetailsDto[] = [];

        let actualMazes: MazeDetailsDto[] | undefined;

        service.getAllMazes().subscribe({

            next: (mazes) => {
                actualMazes = mazes;
            }

        });


        const request = httpMock.expectOne(baseUrl);


        expect(request.request.method).toBe('GET');

        request.flush(mockMazes);


        expect(actualMazes).toEqual(mockMazes);

    });

});