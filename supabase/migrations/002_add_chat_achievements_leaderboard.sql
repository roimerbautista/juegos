-- ============================================================================
-- ENHANCEMENT 1: Chat en Tiempo Real
-- ============================================================================

CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  emoji_reaction TEXT, -- Quick emoji reaction
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_room_id ON chat_messages(room_id);
CREATE INDEX idx_chat_messages_player_id ON chat_messages(player_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at DESC);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_read_chat" ON chat_messages FOR SELECT USING (true);
CREATE POLICY "allow_insert_chat" ON chat_messages FOR INSERT WITH CHECK (true);

-- ============================================================================
-- ENHANCEMENT 2: Sistema de Logros/Badges
-- ============================================================================

CREATE TABLE IF NOT EXISTS player_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  achievement_key TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon_emoji TEXT DEFAULT '⭐',
  rarity TEXT DEFAULT 'common', -- common, rare, epic, legendary
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(player_id, achievement_key)
);

CREATE INDEX idx_player_achievements_player_id ON player_achievements(player_id);
CREATE INDEX idx_player_achievements_rarity ON player_achievements(rarity);

ALTER TABLE player_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_read_achievements" ON player_achievements FOR SELECT USING (true);
CREATE POLICY "allow_insert_achievements" ON player_achievements FOR INSERT WITH CHECK (true);

-- ============================================================================
-- ENHANCEMENT 3: Estadísticas de Jugadores
-- ============================================================================

CREATE TABLE IF NOT EXISTS player_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL UNIQUE REFERENCES players(id) ON DELETE CASCADE,
  games_played INT DEFAULT 0,
  games_won INT DEFAULT 0,
  total_score BIGINT DEFAULT 0,
  avg_score FLOAT DEFAULT 0,
  best_game_score INT DEFAULT 0,
  win_rate FLOAT DEFAULT 0,
  favorite_game TEXT,
  streaks_current INT DEFAULT 0,
  streaks_best INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_player_stats_games_won ON player_stats(games_won DESC);
CREATE INDEX idx_player_stats_win_rate ON player_stats(win_rate DESC);
CREATE INDEX idx_player_stats_total_score ON player_stats(total_score DESC);

ALTER TABLE player_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_read_stats" ON player_stats FOR SELECT USING (true);
CREATE POLICY "allow_insert_stats" ON player_stats FOR INSERT WITH CHECK (true);

-- ============================================================================
-- ENHANCEMENT 4: Reacciones y Emojis Rápidos
-- ============================================================================

CREATE TABLE IF NOT EXISTS player_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  to_player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_player_reactions_room_id ON player_reactions(room_id);
CREATE INDEX idx_player_reactions_created_at ON player_reactions(created_at DESC);

ALTER TABLE player_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_read_reactions" ON player_reactions FOR SELECT USING (true);
CREATE POLICY "allow_insert_reactions" ON player_reactions FOR INSERT WITH CHECK (true);

-- ============================================================================
-- ENHANCEMENT 5: Notificaciones del Sistema
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- 'victory', 'achievement', 'invited', 'leaderboard'
  title TEXT NOT NULL,
  description TEXT,
  icon_emoji TEXT DEFAULT '📢',
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_player_id ON notifications(player_id);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_read_notifications" ON notifications FOR SELECT USING (true);
CREATE POLICY "allow_insert_notifications" ON notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_update_notifications" ON notifications FOR UPDATE USING (true);

-- ============================================================================
-- UPDATE: Tabla de Jugadores con Nuevos Campos
-- ============================================================================

ALTER TABLE players ADD COLUMN IF NOT EXISTS last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE players ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'online'; -- online, idle, offline
ALTER TABLE players ADD COLUMN IF NOT EXISTS favorite_emoji TEXT DEFAULT '😎';
ALTER TABLE players ADD COLUMN IF NOT EXISTS badge_collection TEXT DEFAULT '[]'; -- JSON array of badge keys

-- ============================================================================
-- TRIGGERS para Auto-actualizar Estadísticas
-- ============================================================================

-- Trigger para actualizar updated_at en game_state
CREATE OR REPLACE FUNCTION update_player_stats_on_game_end()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.phase = 'finished' THEN
    -- Update player stats (simplified)
    UPDATE player_stats 
    SET 
      games_played = COALESCE(games_played, 0) + 1,
      updated_at = NOW()
    WHERE player_id IN (SELECT id FROM players WHERE room_id = NEW.room_id)
    ON CONFLICT (player_id) DO UPDATE SET
      games_played = GREATEST(games_played, 1),
      updated_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_player_stats
AFTER UPDATE ON game_state
FOR EACH ROW
EXECUTE FUNCTION update_player_stats_on_game_end();

-- ============================================================================
-- REALTIME SUBSCRIPTIONS
-- ============================================================================

ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE player_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE player_stats;

-- ============================================================================
-- SEED DATA: Logros Predefinidos
-- ============================================================================

INSERT INTO player_achievements (player_id, achievement_key, name, description, icon_emoji, rarity) VALUES
  ('00000000-0000-0000-0000-000000000001', 'first_game', '🎮 Primer Juego', 'Completa tu primer juego', '🎮', 'common'),
  ('00000000-0000-0000-0000-000000000001', 'trivia_master', '🧠 Maestro de Trivia', 'Gana 5 partidas de Trivia Battle Royale', '🧠', 'rare'),
  ('00000000-0000-0000-0000-000000000001', 'social_butterfly', '🦋 Mariposa Social', 'Envía 50 mensajes en chat', '🦋', 'epic'),
  ('00000000-0000-0000-0000-000000000001', 'legendary_gamer', '👑 Jugador Legendario', 'Alcanza 1000 puntos totales de score', '👑', 'legendary')
ON CONFLICT DO NOTHING;
