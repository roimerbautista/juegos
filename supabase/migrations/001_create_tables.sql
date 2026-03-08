-- ============================================
-- Friend Zone Games - Database Schema
-- Complete Migration SQL
-- ============================================

-- ============================================
-- DROP EXISTING TABLES (Optional - uncomment if needed)
-- ============================================
-- DROP TABLE IF EXISTS game_events CASCADE;
-- DROP TABLE IF EXISTS game_state CASCADE;
-- DROP TABLE IF EXISTS players CASCADE;
-- DROP TABLE IF EXISTS rooms CASCADE;

-- ============================================
-- TABLA 1: rooms (Salas de Juego)
-- ============================================
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(6) UNIQUE NOT NULL,
  host_id varchar(255) NOT NULL,
  current_game varchar(50),
  status varchar(20) DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'finished')),
  settings jsonb DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Comentario en tabla
COMMENT ON TABLE public.rooms IS 'Salas de juego multijugador';
COMMENT ON COLUMN public.rooms.code IS 'Código único de 6 caracteres para unirse a la sala';
COMMENT ON COLUMN public.rooms.host_id IS 'ID del jugador que es anfitrión';
COMMENT ON COLUMN public.rooms.current_game IS 'Tipo de juego actual (trivia, mafia, etc)';
COMMENT ON COLUMN public.rooms.status IS 'Estado de la sala: waiting, playing, finished';

-- ============================================
-- TABLA 2: players (Jugadores)
-- ============================================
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

-- Comentario en tabla
COMMENT ON TABLE public.players IS 'Jugadores dentro de una sala';
COMMENT ON COLUMN public.players.id IS 'ID único del jugador (generado en cliente)';
COMMENT ON COLUMN public.players.room_id IS 'Referencia a la sala en la que está';
COMMENT ON COLUMN public.players.nickname IS 'Nombre del jugador';
COMMENT ON COLUMN public.players.avatar IS 'Emoji avatar del jugador';
COMMENT ON COLUMN public.players.score_total IS 'Puntuación total acumulada';

-- ============================================
-- TABLA 3: game_state (Estado del Juego)
-- ============================================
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

-- Comentario en tabla
COMMENT ON TABLE public.game_state IS 'Estado actual del juego en una sala';
COMMENT ON COLUMN public.game_state.game_type IS 'Tipo de juego: trivia, mafia, quien-soy, yo-nunca, hot-takes, dibuja';
COMMENT ON COLUMN public.game_state.phase IS 'Fase actual del juego (ej: question, reveal, voting, etc)';
COMMENT ON COLUMN public.game_state.data IS 'Datos específicos del juego en formato JSON';

-- ============================================
-- TABLA 4: game_events (Eventos del Juego)
-- ============================================
CREATE TABLE IF NOT EXISTS public.game_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  player_id varchar(255) NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  event_type varchar(50) NOT NULL,
  payload jsonb DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Comentario en tabla
COMMENT ON TABLE public.game_events IS 'Eventos generados durante un juego (respuestas, votos, etc)';
COMMENT ON COLUMN public.game_events.event_type IS 'Tipo de evento: answer_submitted, vote_cast, question_answered, etc';
COMMENT ON COLUMN public.game_events.payload IS 'Datos del evento en formato JSON';

-- ============================================
-- CREAR ÍNDICES (Para mejor performance)
-- ============================================

-- Índices en rooms
CREATE INDEX IF NOT EXISTS idx_rooms_code ON public.rooms(code);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON public.rooms(status);
CREATE INDEX IF NOT EXISTS idx_rooms_host_id ON public.rooms(host_id);

-- Índices en players
CREATE INDEX IF NOT EXISTS idx_players_room_id ON public.players(room_id);
CREATE INDEX IF NOT EXISTS idx_players_connected ON public.players(connected);
CREATE INDEX IF NOT EXISTS idx_players_is_host ON public.players(is_host);

-- Índices en game_state
CREATE INDEX IF NOT EXISTS idx_game_state_room_id ON public.game_state(room_id);
CREATE INDEX IF NOT EXISTS idx_game_state_game_type ON public.game_state(game_type);

-- Índices en game_events
CREATE INDEX IF NOT EXISTS idx_game_events_room_id ON public.game_events(room_id);
CREATE INDEX IF NOT EXISTS idx_game_events_player_id ON public.game_events(player_id);
CREATE INDEX IF NOT EXISTS idx_game_events_event_type ON public.game_events(event_type);
CREATE INDEX IF NOT EXISTS idx_game_events_created_at ON public.game_events(created_at);

-- ============================================
-- HABILITAR ROW LEVEL SECURITY (RLS)
-- ============================================

-- Habilitar RLS
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_events ENABLE ROW LEVEL SECURITY;

-- Policies para rooms (permitir lectura pública por ahora)
CREATE POLICY "Allow all for rooms" ON public.rooms
  FOR ALL USING (true) WITH CHECK (true);

-- Policies para players
CREATE POLICY "Allow all for players" ON public.players
  FOR ALL USING (true) WITH CHECK (true);

-- Policies para game_state
CREATE POLICY "Allow all for game_state" ON public.game_state
  FOR ALL USING (true) WITH CHECK (true);

-- Policies para game_events
CREATE POLICY "Allow all for game_events" ON public.game_events
  FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- CREAR TRIGGERS (Para auto-actualizar updated_at)
-- ============================================

-- Función para actualizar updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger en rooms
DROP TRIGGER IF EXISTS update_rooms_updated_at ON public.rooms;
CREATE TRIGGER update_rooms_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger en players
DROP TRIGGER IF EXISTS update_players_updated_at ON public.players;
CREATE TRIGGER update_players_updated_at
  BEFORE UPDATE ON public.players
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger en game_state
DROP TRIGGER IF EXISTS update_game_state_updated_at ON public.game_state;
CREATE TRIGGER update_game_state_updated_at
  BEFORE UPDATE ON public.game_state
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- VERIFICACIÓN DE CREACIÓN
-- ============================================

-- Comentario final
COMMENT ON SCHEMA public IS 'Friend Zone Games - Base de datos para juegos multijugador en tiempo real';

-- Mensajes informativos (estos aparecerán en la consola de Supabase)
-- SELECT 'All tables created successfully!' AS status;
