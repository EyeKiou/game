import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { EventsService } from "./events.service";

/** Brings the room in the URL into memory first, so the handlers can stay synchronous. */
@Injectable()
export class OpenRoomGuard implements CanActivate {
  constructor(private readonly events: EventsService) {}
  async canActivate(context: ExecutionContext) {
    const { code } = context.switchToHttp().getRequest().params;
    if (code) await this.events.open(code);
    return true;
  }
}
