// @ts-nocheck
import { createClient } from '@supabase/supabase-js';
// @ts-ignore
import type { Database } from './types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('ERROR: Supabase credentials not found in environment variables!');
  console.error('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✅ Configured' : '❌ Missing');
  console.error('NEXT_PUBLIC_SUPABASE_ANON_KEY:', supabaseAnonKey ? '✅ Configured' : '❌ Missing');
  throw new Error(
    'Missing Supabase credentials. Please check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.'
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Helper functions for common operations
export async function createRoom(hostId: string) {
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();

  // @ts-ignore
  const { data, error } = await supabase
    .from('rooms')
    .insert([
      {
        code,
        host_id: hostId,
        current_game: null,
        status: 'waiting',
        settings: {},
      },
    ])
    .select()
    .single();

  if (error) throw error;
  if (!data) throw new Error('Failed to create room');
  return data as Database['public']['Tables']['rooms']['Row'];
}

export async function joinRoom(code: string, playerId: string, nickname: string, avatar: string) {
  // First, get the room
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', code)
    .single();

  if (roomError) throw new Error('Sala no encontrada');
  if (!room) throw new Error('Room not found');

  // Add player to room
  // @ts-ignore
  const { data: player, error: playerError } = await supabase
    .from('players')
    .insert([
      {
        id: playerId,
        room_id: (room as any).id,
        nickname,
        avatar,
        score_total: 0,
        is_host: false,
        is_ready: false,
        connected: true,
      },
    ])
    .select()
    .single();

  if (playerError) throw playerError;
  if (!player) throw new Error('Failed to create player');

  return {
    room: room as Database['public']['Tables']['rooms']['Row'],
    player: player as Database['public']['Tables']['players']['Row'],
  };
}

export async function updatePlayerStatus(playerId: string, isReady: boolean) {
  // @ts-ignore
  const { error } = await supabase
    .from('players')
    .update({ is_ready: isReady })
    .eq('id', playerId);

  if (error) throw error;
}

export async function updateGameState(roomId: string, gameType: string, phase: string, data: Record<string, unknown>) {
  // @ts-ignore
  const { data: gameState, error } = await supabase
    .from('game_state')
    .upsert([
      {
        room_id: roomId,
        game_type: gameType,
        phase,
        data,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return gameState;
}

export async function insertGameEvent(roomId: string, playerId: string, eventType: string, payload: Record<string, unknown>) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('game_events')
    .insert([
      {
        room_id: roomId,
        player_id: playerId,
        event_type: eventType,
        payload,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}
