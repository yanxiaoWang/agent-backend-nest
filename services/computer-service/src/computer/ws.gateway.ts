import { WebSocketGateway, WebSocketServer, SubscribeMessage, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class WsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join')
  handleJoin(client: Socket, payload: { sessionId: string }) {
    client.join(payload.sessionId);
    return { success: true, message: `Joined session ${payload.sessionId}` };
  }

  @SubscribeMessage('leave')
  handleLeave(client: Socket, payload: { sessionId: string }) {
    client.leave(payload.sessionId);
    return { success: true, message: `Left session ${payload.sessionId}` };
  }

  @SubscribeMessage('operation')
  handleOperation(client: Socket, payload: any) {
    this.server.to(payload.sessionId).emit('operation', payload);
    return { success: true };
  }

  @SubscribeMessage('screen')
  handleScreen(client: Socket, payload: { sessionId: string; image: string }) {
    this.server.to(payload.sessionId).emit('screen', payload.image);
    return { success: true };
  }

  @SubscribeMessage('control')
  handleControl(client: Socket, payload: { sessionId: string; action: string; data: any }) {
    this.server.to(payload.sessionId).emit('control', { action: payload.action, data: payload.data });
    return { success: true };
  }
}
