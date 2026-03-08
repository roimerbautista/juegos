-- Friend Zone Games - Base de Datos Completa
-- Copiar y ejecutar en Supabase SQL Editor

-- ============== PASOS ==============
-- 1. Abre https://app.supabase.com/projects
-- 2. Ve a SQL Editor > New Query
-- 3. Copia TODO este contenido
-- 4. Pega en Supabase
-- 5. Click "Run"
-- 6. Espera a que termine
-- ====================================

-- TABLA 1: rooms
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(6) UNIQUE NOT NULL,
  host_id varchar(255) NOT NULL,
  current_game varchar(50),
  status varchar(20) DEFAULT 'waiting',
  settings jsonb DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TABLA 2: players
CREATE TABLE IF NOT EXISTS public.players (
  id varchar(255) PRIMARY KEY,
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  nickname varchar(50) NOT NULL,
  avatar varchar(10) NOT NULL,
  score_total INT DEFAULT 0,
  is_host boolean DEFAULT false,
  is_ready boolean DEFAULT false,
  connected boolean DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TABLA 3: game_state
CREATE TABLE IF NOT EXISTS public.game_state (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL UNIQUE REFERENCES public.rooms(id) ON DELETE CASCADE,
  game_type varchar(50) NOT NULL,
  round INT DEFAULT 0,
  phase varchar(50) NOT NULL,
  data jsonb DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TABLA 4: game_events
CREATE TABLE IF NOT EXISTS public.game_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  player_id varchar(255) NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  event_type varchar(50) NOT NULL,
  payload jsonb DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ÍNDICES
CREATE INDEX IF NOT EXISTS idx_rooms_code ON public.rooms(code);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON public.rooms(status);
CREATE INDEX IF NOT EXISTS idx_rooms_host_id ON public.rooms(host_id);
CREATE INDEX IF NOT EXISTS idx_players_room_id ON public.players(room_id);
CREATE INDEX IF NOT EXISTS idx_players_connected ON public.players(connected);
CREATE INDEX IF NOT EXISTS idx_players_is_host ON public.players(is_host);
CREATE INDEX IF NOT EXISTS idx_game_state_room_id ON public.game_state(room_id);
CREATE INDEX IF NOT EXISTS idx_game_state_game_type ON public.game_state(game_type);
CREATE INDEX IF NOT EXISTS idx_game_events_room_id ON public.game_events(room_id);
CREATE INDEX IF NOT EXISTS idx_game_events_player_id ON public.game_events(player_id);
CREATE INDEX IF NOT EXISTS idx_game_events_event_type ON public.game_events(event_type);
CREATE INDEX IF NOT EXISTS idx_game_events_created_at ON public.game_events(created_at);

-- ROW LEVEL SECURITY
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for rooms" ON public.rooms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for players" ON public.players FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for game_state" ON public.game_state FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for game_events" ON public.game_events FOR ALL USING (true) WITH CHECK (true);

-- TRIGGERS para updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_rooms_updated_at ON public.rooms;
CREATE TRIGGER update_rooms_updated_at BEFORE UPDATE ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_players_updated_at ON public.players;
CREATE TRIGGER update_players_updated_at BEFORE UPDATE ON public.players FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_game_state_updated_at ON public.game_state;
CREATE TRIGGER update_game_state_updated_at BEFORE UPDATE ON public.game_state FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ✅ ¡Listo! Ahora ve a Database > Replication y habilita para:
-- - rooms
-- - players
-- - game_state
-- - game_events
