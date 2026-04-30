import { describe, it, expect, beforeEach } from 'vitest';
import { createRoomStore, joinRoom, leaveRoom, getPlayers, roomExists } from './rooms.js';

describe('room management', () => {
  let store: ReturnType<typeof createRoomStore>;

  beforeEach(() => {
    store = createRoomStore();
  });

  it('joinRoom adds player to room', () => {
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    expect(getPlayers(store, 'room1')).toHaveLength(1);
  });

  it('joinRoom creates room implicitly', () => {
    expect(roomExists(store, 'room1')).toBe(false);
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    expect(roomExists(store, 'room1')).toBe(true);
  });

  it('getPlayers returns all players in room', () => {
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    joinRoom(store, 'room1', { playerId: 'p2', name: 'Bob', color: '#00f' });
    const players = getPlayers(store, 'room1');
    expect(players).toHaveLength(2);
    expect(players.map((p) => p.name)).toContain('Alice');
    expect(players.map((p) => p.name)).toContain('Bob');
  });

  it('leaveRoom removes player', () => {
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    joinRoom(store, 'room1', { playerId: 'p2', name: 'Bob', color: '#00f' });
    leaveRoom(store, 'room1', 'p1');
    expect(getPlayers(store, 'room1')).toHaveLength(1);
  });

  it('leaveRoom deletes room when last player leaves', () => {
    joinRoom(store, 'room1', { playerId: 'p1', name: 'Alice', color: '#f00' });
    leaveRoom(store, 'room1', 'p1');
    expect(roomExists(store, 'room1')).toBe(false);
  });

  it('getPlayers returns empty array for unknown room', () => {
    expect(getPlayers(store, 'unknown')).toEqual([]);
  });
});
