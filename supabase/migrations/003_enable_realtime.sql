-- Enable Realtime for the tables to ensure synchronization works
-- This adds the tables to the supabase_realtime publication

BEGIN;
  -- 'SET TABLE' replaces the existing list of tables in the publication.
  -- This is the most idempotent way to ensure all necessary tables are included.
  ALTER PUBLICATION supabase_realtime SET TABLE 
    rooms, 
    players, 
    game_state, 
    game_events;
COMMIT;
