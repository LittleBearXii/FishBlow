export interface PlayerInfo {
  playerId: string;
  name: string;
  color: string;
}

export type RoomStore = Map<string, Map<string, PlayerInfo>>;

export function createRoomStore(): RoomStore {
  return new Map();
}

export function joinRoom(store: RoomStore, roomId: string, player: PlayerInfo): void {
  if (!store.has(roomId)) store.set(roomId, new Map());
  store.get(roomId)!.set(player.playerId, player);
}

export function leaveRoom(store: RoomStore, roomId: string, playerId: string): void {
  const room = store.get(roomId);
  if (!room) return;
  room.delete(playerId);
  if (room.size === 0) store.delete(roomId);
}

export function getPlayers(store: RoomStore, roomId: string): PlayerInfo[] {
  return Array.from(store.get(roomId)?.values() ?? []);
}

export function roomExists(store: RoomStore, roomId: string): boolean {
  return store.has(roomId);
}
