import {
    HttpErrorResponse,
    HttpInterceptorFn
} from '@angular/common/http';

import {
    catchError,
    throwError
} from 'rxjs';


export const errorInterceptor: HttpInterceptorFn = (req, next) => {

    return next(req).pipe(

        catchError((error: unknown) => {

            if (error instanceof HttpErrorResponse) {

                let message: string;

                switch (error.status) {

                    case 0:
                        message = 'Network error. Check your connection or backend server.';
                        break;

                    case 400:
                        message = 'Bad request.';
                        break;
                    case 403:
                        message = 'Access forbidden.';
                        break;

                    case 404:
                        message = 'Requested resource was not found.';
                        break;

                    case 409:
                        message = 'Request conflicts with the current game state.';
                        break;

                    case 500:
                        message = 'Internal server error.';
                        break;

                    case 503:
                        message = 'Backend service is unavailable.';
                        break;

                    default:
                        message = `Unexpected HTTP error: ${error.status}`;
                }

                console.error(
                    `[HTTP ERROR] ${req.method} ${req.urlWithParams}`,
                    {
                        status: error.status,
                        message
                    }
                );

            } else {

                console.error('Unexpected HTTP pipeline error:', error);

            }

            // Forward the original error to the caller.
            return throwError(() => error);

        })

    );

};