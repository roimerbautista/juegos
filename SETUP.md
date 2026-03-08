# 📚 Guía Completa de Configuración - Friend Zone Games

## 1. Configuración Inicial de Supabase

### 1.1 Crear un Proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com)
2. Haz clic en "Crear Proyecto Nuevo"
3. Completa los detalles:
   - **Nombre del Proyecto**: Friend Zone Games
   - **Contraseña de BD**: Genera una contraseña fuerte
   - **Región**: Selecciona la más cercana a ti
4. Espera a que se cree el proyecto (2-5 minutos)

### 1.2 Obtener Credenciales

1. Una vez creado, ve a **Settings** → **API**
2. Copia:
   - **Project URL**: Este es tu `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key**: Este es tu `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Pega estos valores en `.env.local`

## 2. Crear la Base de Datos

### 2.1 Ir al SQL Editor

1. En tu proyecto Supabase, ve a **SQL Editor** en el panel izquierdo
2. Haz clic en "New Query" o "New SQL Snippet"

### 2.2 Crear Tablas

Copia y pega el siguiente SQL:

```sql
-- Tabla de salas (rooms)
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) UNIQUE NOT NULL,
  host_id VARCHAR(255) NOT NULL,
  current_game VARCHAR(20),
  status VARCHAR(20) DEFAULT 'waiting',
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de jugadores (players)
CREATE TABLE players (
  id VARCHAR(255) PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  nickname VARCHAR(50) NOT NULL,
  avatar VARCHAR(10) NOT NULL,
  score_total INTEGER DEFAULT 0,
  is_host BOOLEAN DEFAULT FALSE,
  is_ready BOOLEAN DEFAULT FALSE,
  connected BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de estado del juego (game_state)
CREATE TABLE game_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  game_type VARCHAR(20) NOT NULL,
  round INTEGER DEFAULT 0,
  phase VARCHAR(50),
  data JSONB DEFAULT '{}',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de eventos del juego (game_events)
CREATE TABLE game_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  player_id VARCHAR(255) NOT NULL,
  event_type VARCHAR(50) NOT NULL,
  payload JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

3. Haz clic en **Run** (o Cmd+Enter)
4. Deberías ver un mensaje de éxito

### 2.3 Verificar las Tablas

1. Ve a **Table Editor** en el panel izquierdo
2. Deberías ver las 4 tablas creadas:
   - `rooms`
   - `players`
   - `game_state`
   - `game_events`

## 3. Configurar Realtime (Crítico para el Juego)

### 3.1 Habilitar Realtime

1. Ve a **Realtime** en el panel izquierdo
2. Haz clic en "Manage realtime events"
3. Busca y habilita las siguientes tablas:
   - ✅ `rooms`
   - ✅ `players`
   - ✅ `game_state`
   - ✅ `game_events`

Nota: Asegúrate de que los eventos **INSERT**, **UPDATE**, y **DELETE** estén habilitados para cada tabla.

## 4. Configuración del Proyecto Next.js

### 4.1 Variables de Entorno

Crea un archivo `.env.local` en la raíz del proyecto:

```env
# Supabase - REEMPLAZA CON TUS VALORES
NEXT_PUBLIC_SUPABASE_URL=https://xyz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ... (tu anon key)

# Configuración de la App
NEXT_PUBLIC_APP_NAME=Friend Zone Games
NEXT_PUBLIC_MAX_PLAYERS=8
NEXT_PUBLIC_MIN_PLAYERS=2
```

### 4.2 Instalar Dependencias

```bash
npm install
```

### 4.3 Ejecutar Localmente

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

## 5. Probar el Juego

### 5.1 Crear una Sala

1. En la página de inicio, ingresa tu nickname (ej: "Juan")
2. Selecciona un avatar
3. Haz clic en "Crear Sala"
4. Se generará un código de 6 dígitos (ej: ABC123)
5. Anotalo

### 5.2 Unirse a la Sala

Abre una **ventana incógnito** (Ctrl+Shift+N en Chrome) o **nueva sesión**:

1. Ve a `localhost:3000`
2. Ingresa un nickname diferente (ej: "Maria")
3. Haz clic en "Unirse"
4. Ingresa el código de la sala (ej: ABC123)

### 5.3 Jugar

1. Como host, en la sala central puedes:
   - Ver la lista de jugadores
   - Ver el código de la sala
   - Seleccionar un juego
2. Haz clic en cualquier juego para comenzar
3. Sigue las instrucciones de cada juego

## 6. Soluciona Problemas

### Error: "Invalid supabaseUrl"

**Problema**: El proyecto no puede conectar con Supabase

**Solución**:
1. Verifica que `NEXT_PUBLIC_SUPABASE_URL` esté correcto
2. Verifica que `NEXT_PUBLIC_SUPABASE_ANON_KEY` esté correcto
3. Recarga la página (Ctrl+R)

### No veo cambios en tiempo real

**Problema**: Los cambios de otros jugadores no aparecen

**Solución**:
1. Ve a Supabase → **Realtime**
2. Verifica que todas las tablas estén habilitadas
3. Revisa que INSERT, UPDATE, DELETE estén permitidos

### El código de la sala no funciona al unirse

**Problema**: "Sala no encontrada"

**Solución**:
1. Verifica que el código sea exacto (mayúsculas/minúsculas)
2. Asegúrate de que el host esté en la misma sala
3. Intenta refrescar la página

### Sonidos no funcionan

**Problema**: No escuchas los sonidos del juego

**Solución**:
1. Verifica los permisos de audio del navegador
2. Abre Developer Tools (F12) → Console
3. Busca errores de audio

## 7. Desplegar a Producción

### 7.1 Con Vercel (Recomendado)

```bash
npm install -g vercel
vercel
```

1. Sigue los pasos del wizard
2. Configura las variables de entorno:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 7.2 Build Local para Verificar

```bash
npm run build
npm run start
```

## 8. Estructura de la Base de Datos

### Tabla: `rooms`
- `id`: UUID único de la sala
- `code`: Código de 6 dígitos para unirse (ABC123)
- `host_id`: ID del jugador host
- `current_game`: Tipo de juego actual
- `status`: waiting | playing | finished
- `settings`: Configuración JSON personalizada
- `created_at`: Timestamp de creación

### Tabla: `players`
- `id`: ID único del jugador (generado localmente)
- `room_id`: ID de la sala
- `nickname`: Nombre del jugador
- `avatar`: Emoji del avatar
- `score_total`: Puntuación acumulada
- `is_host`: Booleano (usuario es host)
- `is_ready`: Booleano (listo para jugar)
- `connected`: Booleano (conectado en tiempo real)

### Tabla: `game_state`
- `id`: UUID único del estado
- `room_id`: ID de la sala
- `game_type`: Tipo de juego (trivia, dibuja, etc)
- `round`: Número de ronda
- `phase`: Fase actual del juego
- `data`: JSON con estado específico del juego

### Tabla: `game_events`
- `id`: UUID único del evento
- `room_id`: ID de la sala
- `player_id`: ID del jugador que causó el evento
- `event_type`: Tipo de evento (answer, vote, etc)
- `payload`: JSON con datos del evento

## 9. Notas de Seguridad

⚠️ **Importante para Producción**:

1. **RLS (Row Level Security)**: Configura políticas RLS para:
   - Jugadores solo vean su propia información
   - El host controle el estado del juego

2. **Validación Server-Side**: Implementa Edge Functions para:
   - Validar respuestas de trivia
   - Calcular puntos de forma segura
   - Prevenir trampa

3. **Rate Limiting**: Limita eventos por jugador para preventr spam

Contacta al equipo de Supabase para configuración de seguridad avanzada.

---

¿Necesitas ayuda? Revisa la documentación oficial:
- [Supabase Docs](https://supabase.com/docs)
- [Next.js Docs](https://nextjs.org/docs)
