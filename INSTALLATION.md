# Instalación de Migraciones SQL

## ⚡ Pasos para Aplicar las Nuevas Características

### 1. Ejecutar la Migración SQL

**Opción A: Via Dashboard de Supabase** (Recomendado)

1. Ve a https://app.supabase.com
2. Selecciona tu proyecto: `Friend Zone Games`
3. Ir a **SQL Editor** en el sidebar
4. Hacer click en **New Query**
5. Copiar el contenido de `supabase/migrations/002_add_chat_achievements_leaderboard.sql`
6. Pegar en el editor
7. Hacer click en **Run**

**Opción B: Via Supabase CLI** (Si tienes CLI instalado)

```bash
# Desde la raíz del proyecto
supabase db push

# O específicamente la migración:
supabase migration up 002_add_chat_achievements_leaderboard.sql
```

### 2. Verificar que las Tablas se Crearon

En Supabase Dashboard → **Table Editor**, deberías ver:

```
✅ chat_messages
✅ player_achievements
✅ player_stats
✅ player_reactions
✅ notifications
```

### 3. Habilitar Realtime (IMPORTANTE)

Para que las actualizaciones en tiempo real funcionen:

1. Ir a **Authentication** → **Policies** (o **Database** → **Replication**)
2. Para cada tabla, hacer click en el switch de "Realtime" para HABILITAR:
   - ✅ chat_messages
   - ✅ player_achievements
   - ✅ player_stats
   - ✅ player_reactions
   - ✅ notifications

### 4. Verificar RLS (Row Level Security)

Las políticas están configuradas en la migración:
- Todos pueden LEER (`SELECT`)
- Todos pueden INSERTAR (`INSERT`)
- Todos pueden ACTUALIZAR (`UPDATE`) - solo para notificaciones

Si necesitas cambiar esto para mayor seguridad en producción:

```sql
-- Ejemplo: Permitir actualizar solo notificaciones propias
CREATE POLICY "users_update_own_notifications" ON notifications
  FOR UPDATE USING (player_id = auth.uid())
  WITH CHECK (player_id = auth.uid());
```

---

## 📋 Contenido de la Migración

La migración `002_add_chat_achievements_leaderboard.sql` contiene:

### Tablas Creadas:

1. **chat_messages** - Mensajes del chat en tiempo real
   - Campos: id, room_id, player_id, message, emoji_reaction, created_at
   - Índices: room_id, player_id, created_at

2. **player_achievements** - Logros desbloqueados
   - Campos: id, player_id, achievement_key, name, description, icon_emoji, rarity, unlocked_at
   - Índices: player_id, rarity
   - UNIQUE: (player_id, achievement_key)

3. **player_stats** - Estadísticas de jugadores
   - Campos: id, player_id, games_played, games_won, total_score, avg_score, best_game_score, win_rate, favorite_game, streaks_current, streaks_best
   - Índices: games_won, win_rate, total_score (para ordenar)

4. **player_reactions** - Reacciones entre jugadores
   - Campos: id, from_player_id, to_player_id, room_id, emoji, created_at
   - Índices: room_id, created_at

5. **notifications** - Centro de notificaciones
   - Campos: id, player_id, type, title, description, icon_emoji, read, created_at
   - Índices: player_id, read, created_at

### Cambios en Tabla `players`:

Se agregan 4 nuevos campos al `ALTER TABLE`:
```sql
ALTER TABLE players ADD COLUMN IF NOT EXISTS last_seen TIMESTAMP;
ALTER TABLE players ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'online';
ALTER TABLE players ADD COLUMN IF NOT EXISTS favorite_emoji TEXT DEFAULT '😎';
ALTER TABLE players ADD COLUMN IF NOT EXISTS badge_collection TEXT DEFAULT '[]';
```

### Triggers Automáticos:

- `update_player_stats_on_game_end` - Actualiza stats cuando termina un juego

### Realtime Publications:

Se agregan las 5 nuevas tablas a la publicación de Realtime automáticamente.

---

## 🔍 Verificación Post-Instalación

### Test 1: Chat
```
1. Dos navegadores en la misma sala
2. Browser A envía mensaje en chat
3. Browser B ve el mensaje instantáneamente
✅ Si funciona = Realtime está OK
```

### Test 2: Logros
```
1. Termina un juego
2. Deberías ver animación épica de victoria
3. En Supabase > player_achievements, deberías ver registros nuevos
✅ Si funciona = Logros funcionan
```

### Test 3: Leaderboard
```
1. Ir a room page
2. Hacer click en 🏆 Leaderboard
3. Deberías ver top 5 jugadores ordenados por win_rate
4. Termina otro juego de prueba
5. El leaderboard se actualiza automáticamente
✅ Si funciona = Estadísticas sincronizables
```

---

## 🐛 Troubleshooting

### El chat no actualiza en tiempo real
- Verificar que `realtime` está habilitado en `chat_messages`
- Verificar que `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` son correctas

### Los logros no se desbloquean
- Verificar que `updateGameStats()` se llama al terminar juego
- Revisar console de browser para errores de Supabase
- Verificar em Supabase que insert en `player_achievements` funciona

### El leaderboard está vacío
- Los jugadores deben haber jugado al menos una partida
- `player_stats` deben tener registros con `win_rate > 0`
- Verificar que `getLeaderboard()` query es correcta

---

## 💾 Backup (Recomendado)

Antes de ejecutar la migración:

```sql
-- Backup de datos existentes (opcional)
CREATE TABLE IF NOT EXISTS players_backup AS SELECT * FROM players;
CREATE TABLE IF NOT EXISTS rooms_backup AS SELECT * FROM rooms;
```

---

## ✅ Checklist Final

- [ ] Ejecuté la migración SQL
- [ ] Verifiqué que las 5 tablas existen
- [ ] Habilité Realtime en las 5 tablas
- [ ] Probé chat en tiempo real
- [ ] Probé desbloqueo de logros
- [ ] Probé leaderboard
- [ ] Verifiqué que `npm run build` compila sin errores
- [ ] Deployé cambios a Vercel

---

**¡Listo! Ahora tu plataforma tiene todo lo necesario para ser competitiva y social.** 🚀
