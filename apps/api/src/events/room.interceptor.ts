import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { from, lastValueFrom, type Observable } from "rxjs";
import { RoomsService } from "../storage/rooms.service";

/** Opens the room in the URL around each handler, so the handlers can stay synchronous. */
@Injectable()
export class RoomInterceptor implements NestInterceptor {
  constructor(private readonly rooms: RoomsService) {}
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { method, params, query } = context.switchToHttp().getRequest();
    if (!params.code) return next.handle();
    const work = () =>
      lastValueFrom(next.handle(), { defaultValue: undefined });
    return from(
      method === "GET"
        ? this.rooms.read(params.code, work, Number(query.v) || 0)
        : this.rooms.write(params.code, work),
    );
  }
}
