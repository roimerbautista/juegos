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

        // Subscribe to realtime updates
        const roomChannel = supabase
          .channel(`room:${(roomData as any).id}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'players',
              filter: `room_id=eq.${(roomData as any).id}`,
            },
            (payload) => {
              if (payload.eventType === 'INSERT') {
                setPlayers((prev) => [...prev, payload.new as Player]);
              } else if (payload.eventType === 'UPDATE') {
                setPlayers((prev) =>
                  prev.map((p) => (p.id === payload.new.id ? (payload.new as Player) : p))
                );
              } else if (payload.eventType === 'DELETE') {
                setPlayers((prev) => prev.filter((p) => p.id !== payload.old.id));
              }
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
              setRoom(payload.new as Room);
            }
          )
          .subscribe();

        setLoading(false);
        return () => {
          roomChannel.unsubscribe();
        };
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading room');
        setLoading(false);
      }
    };

    if (roomCode) {
      fetchRoom();
    }
  }, [roomCode]);

  return { room, players, loading, error };
}
