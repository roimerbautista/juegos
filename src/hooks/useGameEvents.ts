'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { GameEvent } from '@/types';

export function useGameEvents(roomId: string | null, onEvent?: (event: GameEvent) => void) {
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    const fetchEvents = async () => {
      try {
        const { data, error } = await supabase
          .from('game_events')
          .select('*')
          .eq('room_id', roomId)
          .order('created_at', { ascending: true });

        if (error) throw error;
        setEvents(data || []);

        // Subscribe to realtime updates
        const eventsChannel = supabase
          .channel(`game_events:${roomId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'game_events',
              filter: `room_id=eq.${roomId}`,
            },
            (payload) => {
              const newEvent = payload.new as GameEvent;
              setEvents((prev) => [...prev, newEvent]);
              onEvent?.(newEvent);
            }
          )
          .subscribe();

        setLoading(false);
        return () => {
          eventsChannel.unsubscribe();
        };
      } catch (err) {
        console.error('Error fetching game events:', err);
        setLoading(false);
      }
    };

    fetchEvents();
  }, [roomId, onEvent]);

  return { events, loading };
}
