'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { Room, Player } from '@/types';

export function useRoom(roomCode: string) {
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!roomCode) return;

    let roomChannel: ReturnType<typeof supabase.channel> | null = null;

    const fetchRoom = async () => {
      try {
        // Get room
        const { data: roomData, error: roomError } = await supabase
          .from('rooms')
          .select('*')
          .eq('code', roomCode)
          .single();

        if (roomError) throw roomError;
        setRoom(roomData);

        // Get players
        const { data: playersData, error: playersError } = await supabase
          .from('players')
          .select('*')
          .eq('room_id', (roomData as any).id)
          .order('created_at', { ascending: true });

        if (playersError) throw playersError;
        setPlayers(playersData || []);

        // Subscribe to realtime updates with a globally unique channel name to prevent race conditions on remounts
        roomChannel = supabase
          .channel(`room_${(roomData as any).id}_${Math.random().toString(36).substring(7)}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'players',
              filter: `room_id=eq.${(roomData as any).id}`,
            },
            (payload) => {
              setPlayers((prev) => {
                if (prev.find(p => p.id === payload.new.id)) return prev;
                return [...prev, payload.new as Player];
              });
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'players',
              filter: `room_id=eq.${(roomData as any).id}`,
            },
            (payload) => {
              setPlayers((prev) =>
                prev.map((p) => (p.id === payload.new.id ? (payload.new as Player) : p))
              );
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'DELETE',
              schema: 'public',
              table: 'players',
            },
            (payload) => {
              setPlayers((prev) => prev.filter((p) => p.id !== payload.old.id));
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'rooms',
              filter: `id=eq.${(roomData as any).id}`,
            },
            (payload) => {
              console.log('🔔 REALTIME ROOM UPDATE RECEIVED:', payload);
              setRoom(prev => {
                const next = prev ? { ...prev, ...payload.new } as Room : payload.new as Room;
                console.log('🔔 NEW ROOM STATE:', next);
                return next;
              });
            }
          );
          
        roomChannel.subscribe();
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading room');
        setLoading(false);
      }
    };

    fetchRoom();

    return () => {
      if (roomChannel) {
        supabase.removeChannel(roomChannel);
      }
    };
  }, [roomCode]);


  return { room, players, loading, error };
}
