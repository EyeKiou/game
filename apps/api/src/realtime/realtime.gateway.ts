import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import type {
  GameHostState,
  GamePlayerState,
  GamePublicState,
  LobbySnapshot,
} from "@gameon/types";
import { corsOrigin } from "../deployment";
import { EventsService } from "../events/events.service";

@WebSocketGateway({
  cors: {
    origin: corsOrigin,
    credentials: false,
  },
  transports: ["websocket", "polling"],
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  constructor(private readonly events: EventsService) {}
  async handleConnection(@ConnectedSocket() client: Socket) {
    const code = String(client.handshake.auth?.roomCode ?? "").toUpperCase();
    const role = client.handshake.auth?.role;
    try {
      await this.events.open(code);
      // They may have left while the room was loading.
      if (!client.connected) return;
      if (role === "host")
        this.events.authorize(code, String(client.handshake.auth?.token ?? ""));
      else if (role === "player") {
        const p = this.events.participantForToken(
          code,
          String(client.handshake.auth?.token ?? ""),
        );
        this.events.setConnected(code, p.id, true);
        client.data.participantId = p.id;
      } else if (role !== "display") return client.disconnect(true);
      client.data.roomCode = code;
      client.join(code);
      if (role === "host") client.join(`host:${code}`);
      else if (role === "display") client.join(`display:${code}`);
      else if (role === "player")
        client.join(`player:${code}:${client.data.participantId}`);
      this.broadcast(code);
    } catch {
      client.disconnect(true);
    }
  }
  handleDisconnect(@ConnectedSocket() client: Socket) {
    if (client.data.participantId && client.data.roomCode) {
      try {
        this.events.setConnected(
          client.data.roomCode,
          client.data.participantId,
          false,
        );
        this.broadcast(client.data.roomCode);
      } catch {
        /* room may have expired */
      }
    }
  }
  disconnectParticipant(code: string, participantId: string, status: string) {
    for (const client of this.server?.sockets.sockets.values() ?? []) {
      if (
        client.data.roomCode === code.toUpperCase() &&
        client.data.participantId === participantId
      ) {
        client.emit("participant:status", status);
        client.disconnect(true);
      }
    }
  }
  closeRoom(code: string) {
    this.server?.in(code).disconnectSockets(true);
  }
  broadcast(code: string) {
    const snapshot: LobbySnapshot = this.events.snapshot(code);
    const publicSnapshot = {
      ...snapshot,
      participants: snapshot.participants.map(
        ({
          status: _status,
          timesSelected: _times,
          employeeScore: _employee,
          audienceScore: _audience,
          competitionStatus: _competition,
          teamId: _team,
          ...participant
        }) => participant,
      ),
    };
    const roomCode = code.toUpperCase();
    this.server
      ?.to(`display:${roomCode}`)
      .emit("lobby:snapshot", publicSnapshot);
    this.server?.to(`host:${roomCode}`).emit("lobby:host-snapshot", snapshot);
    for (const participant of snapshot.participants)
      this.server
        ?.to(`player:${roomCode}:${participant.id}`)
        .emit("participant:profile", participant);
  }
  broadcastGame(
    code: string,
    publicState: GamePublicState,
    hostState: GameHostState,
    players: Array<{ id: string; state: GamePlayerState }>,
  ) {
    const roomCode = code.toUpperCase();
    this.server
      ?.to(`display:${roomCode}`)
      .emit("game:public-state", publicState);
    this.server?.to(`host:${roomCode}`).emit("game:host-state", hostState);
    for (const player of players)
      this.server
        ?.to(`player:${roomCode}:${player.id}`)
        .emit("game:player-state", player.state);
  }
}
