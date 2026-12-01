import { CanActivate, ExecutionContext } from "@nestjs/common";
import { Observable } from "rxjs";
export type { Request } from "express";

export class JwtAuthGuards implements CanActivate {
  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    return true;
  }
}
