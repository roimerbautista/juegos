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

// ============================================================================
// CHAT FUNCTIONS
// ============================================================================

export async function sendChatMessage(roomId: string, playerId: string, message: string) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('chat_messages')
    .insert([
      {
        room_id: roomId,
        player_id: playerId,
        message,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getChatMessages(roomId: string, limit = 50) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*, players(nickname, avatar)')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

// ============================================================================
// ACHIEVEMENTS & STATS
// ============================================================================

export async function unlockAchievement(playerId: string, achievementKey: string, achievementData: any) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('player_achievements')
    .insert([
      {
        player_id: playerId,
        achievement_key: achievementKey,
        name: achievementData.name,
        description: achievementData.description,
        icon_emoji: achievementData.icon_emoji,
        rarity: achievementData.rarity,
      },
    ])
    .select()
    .single();

  if (error && !error.message.includes('duplicate')) throw error;
  return data;
}

export async function getPlayerAchievements(playerId: string) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('player_achievements')
    .select('*')
    .eq('player_id', playerId)
    .order('unlocked_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function updatePlayerStats(playerId: string, updates: Record<string, any>) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('player_stats')
    .upsert([
      {
        player_id: playerId,
        ...updates,
        updated_at: new Date().toISOString(),
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getPlayerStats(playerId: string) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('player_stats')
    .select('*')
    .eq('player_id', playerId)
    .single();

  if (error && !error.message.includes('not found')) throw error;
  return data;
}

export async function getLeaderboard(gameType?: string, limit = 10) {
  // @ts-ignore
  let query = supabase
    .from('player_stats')
    .select('*, players(nickname, avatar)')
    .order('win_rate', { ascending: false })
    .limit(limit);

  const { data, error } = await query;

  if (error) throw error;
  return data || [];
}

// ============================================================================
// REACTIONS & NOTIFICATIONS
// ============================================================================

export async function sendReaction(fromPlayerId: string, toPlayerId: string, roomId: string, emoji: string) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('player_reactions')
    .insert([
      {
        from_player_id: fromPlayerId,
        to_player_id: toPlayerId,
        room_id: roomId,
        emoji,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createNotification(playerId: string, notifData: any) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('notifications')
    .insert([
      {
        player_id: playerId,
        type: notifData.type,
        title: notifData.title,
        description: notifData.description,
        icon_emoji: notifData.icon_emoji,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getNotifications(playerId: string) {
  // @ts-ignore
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('player_id', playerId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) throw error;
  return data || [];
}

export async function markNotificationAsRead(notificationId: string) {
  // @ts-ignore
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId);

  if (error) throw error;
}
