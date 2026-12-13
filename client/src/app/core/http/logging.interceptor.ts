import { HttpInterceptor, HttpInterceptorFn } from "@angular/common/http";


export const loggingInterceptor : HttpInterceptorFn = (req,next) => {
    console.log(`Outgoing request: ` , req.method , req.url);
    return next(req);
}