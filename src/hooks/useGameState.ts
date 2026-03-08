'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { GameState } from '@/types';

export function useGameState(roomId: string | null) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    const fetchGameState = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from('game_state')
          .select('*')
          .eq('room_id', roomId)
          .order('updated_at', { ascending: false })
          .limit(1)
          .single();

        if (fetchError && fetchError.code !== 'PGRST116') {
          // PGRST116 is "not found" error, which is fine
          throw fetchError;
        }

        setGameState(data || null);

        // Subscribe to realtime updates
        const gameStateChannel = supabase
          .channel(`game_state:${roomId}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'game_state',
              filter: `room_id=eq.${roomId}`,
            },
            (payload) => {
              setGameState(payload.new as GameState);
            }
          )
          .subscribe();

        setLoading(false);
        return () => {
          gameStateChannel.unsubscribe();
        };
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading game state');
        setLoading(false);
      }
    };

    fetchGameState();
  }, [roomId]);

  return { gameState, loading, error };
}
