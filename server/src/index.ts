// server/src/index.ts
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createRoomStore, joinRoom, leaveRoom, getPlayers } from './rooms.js';
import type { PlayerInfo } from './rooms.js';

interface JoinPayload extends PlayerInfo { roomId: string }
interface PositionPayload { playerId: string; x: number; y: number; flipX: boolean; state: string }
interface FoodDropPayload { foodId: string; x: number; y: number; ownerId: string; ownerColor: string }
interface FoodEatenPayload { foodId: string; eaterId: string; ownerId: string }
interface FishDiedPayload { playerId: string }
interface ChatMessagePayload { playerId: string; message: string }

const store = createRoomStore();
const httpServer = createServer();
const io = new Server(httpServer, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  let currentRoom: string | null = null;
  let currentPlayerId: string | null = null;

  socket.on('player:join', ({ roomId, playerId, name, color }: JoinPayload) => {
    currentRoom = roomId;
    currentPlayerId = playerId;
    const others = getPlayers(store, roomId);
    joinRoom(store, roomId, { playerId, name, color });
    socket.join(roomId);
    socket.emit('room:state', others);
    socket.to(roomId).emit('player:join', { playerId, name, color });
  });

  socket.on('fish:position', (data: PositionPayload) => {
    if (currentRoom) socket.to(currentRoom).emit('fish:position', data);
  });

  socket.on('food:drop', (data: FoodDropPayload) => {
    if (currentRoom) io.to(currentRoom).emit('food:drop', data);
  });

  socket.on('food:eaten', (data: FoodEatenPayload) => {
    if (currentRoom) io.to(currentRoom).emit('food:eaten', data);
  });

  socket.on('fish:died', (data: FishDiedPayload) => {
    if (currentRoom) io.to(currentRoom).emit('fish:died', data);
  });

  socket.on('chat:message', (data: ChatMessagePayload) => {
    if (currentRoom) socket.to(currentRoom).emit('chat:message', data);
  });

  socket.on('disconnect', () => {
    if (!currentRoom || !currentPlayerId) return;
    leaveRoom(store, currentRoom, currentPlayerId);
    socket.to(currentRoom).emit('player:leave', { playerId: currentPlayerId });
  });
});

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;
httpServer.listen(PORT, () => console.log(`Server on port ${PORT}`));
