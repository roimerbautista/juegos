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

    let eventsChannel: ReturnType<typeof supabase.channel> | null = null;

    const fetchEvents = async () => {
      try {
        const { data, error } = await supabase
          .from('game_events')
          .select('*')
          .eq('room_id', roomId)
          .order('created_at', { ascending: true });

        if (error) throw error;
        setEvents(data || []);

        // Subscribe to realtime updates with a globally unique channel name
        eventsChannel = supabase
          .channel(`game_events_${roomId}_${Math.random().toString(36).substring(7)}`)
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
              setEvents((prev) => {
                if (prev.find(e => e.id === newEvent.id)) return prev;
                return [...prev, newEvent];
              });
              onEvent?.(newEvent);
            }
          );
          
        eventsChannel.subscribe();
        setLoading(false);
      } catch (err) {
        console.error('Error fetching game events:', err);
        setLoading(false);
      }
    };

    fetchEvents();

    return () => {
      if (eventsChannel) {
        supabase.removeChannel(eventsChannel);
      }
    };
  }, [roomId, onEvent]);


  return { events, loading };
}
