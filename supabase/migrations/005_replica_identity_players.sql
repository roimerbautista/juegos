-- Migration 005: Make players table use REPLICA IDENTITY FULL
-- This ensures that DELETE events sent via Realtime contain all columns,
-- which is necessary for the `room_id=eq.uuid` filter to work on DELETE.

ALTER TABLE public.players REPLICA IDENTITY FULL;
