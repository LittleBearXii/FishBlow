// fish-tank/src/hooks/useMultiplayer.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { RemotePlayer, FishPositionData, FoodDropData, FoodEatenData, FishDiedData, LocalPlayer, ChatMessageData } from '../types/multiplayer';

interface UseMultiplayerOptions {
  roomId: string | null;
  localPlayer: LocalPlayer | null;
  onPlayerJoin: (player: RemotePlayer) => void;
  onPlayerLeave: (playerId: string) => void;
  onRoomState: (players: RemotePlayer[]) => void;
  onFoodDrop: (data: FoodDropData) => void;
  onFoodEaten: (data: FoodEatenData) => void;
  onFishPosition: (data: FishPositionData) => void;
  onFishDied: (data: FishDiedData) => void;
  onChatMessage: (data: ChatMessageData) => void;
}

export interface MultiplayerEmitters {
  emitPosition: (x: number, y: number, flipX: boolean, state: string) => void;
  emitFoodDrop: (foodId: string, x: number, y: number, ownerColor: string) => void;
  emitFoodEaten: (foodId: string, eaterId: string, ownerId: string) => void;
  emitFishDied: (playerId: string) => void;
  emitChatMessage: (message: string) => void;
}

export function useMultiplayer(options: UseMultiplayerOptions): { isConnected: boolean } & MultiplayerEmitters {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const optsRef = useRef(options);
  optsRef.current = options;

  useEffect(() => {
    if (!options.roomId || !options.localPlayer) return;
    const socket = io({ path: '/socket.io' });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('player:join', {
        roomId: options.roomId,
        playerId: options.localPlayer!.id,
        name: options.localPlayer!.name,
        color: options.localPlayer!.color,
      });
    });

    socket.on('disconnect', () => setIsConnected(false));
    socket.on('room:state', (players: RemotePlayer[]) => optsRef.current.onRoomState(players));
    socket.on('player:join', (p: RemotePlayer) => optsRef.current.onPlayerJoin(p));
    socket.on('player:leave', ({ playerId }: { playerId: string }) => optsRef.current.onPlayerLeave(playerId));
    socket.on('food:drop', (d: FoodDropData) => optsRef.current.onFoodDrop(d));
    socket.on('food:eaten', (d: FoodEatenData) => optsRef.current.onFoodEaten(d));
    socket.on('fish:position', (d: FishPositionData) => optsRef.current.onFishPosition(d));
    socket.on('fish:died', (d: FishDiedData) => optsRef.current.onFishDied(d));
    socket.on('chat:message', (d: ChatMessageData) => optsRef.current.onChatMessage(d));

    return () => { socket.disconnect(); socketRef.current = null; };
  }, [options.roomId, options.localPlayer?.id]);

  const emitPosition = useCallback((x: number, y: number, flipX: boolean, state: string) => {
    const lp = optsRef.current.localPlayer;
    if (!socketRef.current || !lp) return;
    socketRef.current.emit('fish:position', { playerId: lp.id, x, y, flipX, state });
  }, []);

  const emitFoodDrop = useCallback((foodId: string, x: number, y: number, ownerColor: string) => {
    const lp = optsRef.current.localPlayer;
    if (!socketRef.current || !lp) return;
    socketRef.current.emit('food:drop', { foodId, x, y, ownerId: lp.id, ownerColor });
  }, []);

  const emitFoodEaten = useCallback((foodId: string, eaterId: string, ownerId: string) => {
    socketRef.current?.emit('food:eaten', { foodId, eaterId, ownerId });
  }, []);

  const emitFishDied = useCallback((playerId: string) => {
    socketRef.current?.emit('fish:died', { playerId });
  }, []);

  const emitChatMessage = useCallback((message: string) => {
    const lp = optsRef.current.localPlayer;
    if (!socketRef.current || !lp) return;
    socketRef.current.emit('chat:message', { playerId: lp.id, message });
  }, []);

  return { isConnected, emitPosition, emitFoodDrop, emitFoodEaten, emitFishDied, emitChatMessage };
}
