# Friend Zone Games 🎮

Una plataforma web multijugador en tiempo real construida con Next.js, React, Tailwind CSS, Framer Motion y Supabase.

## 🎯 Características

La plataforma soporta 5-8 jugadores con 6 juegos diferentes:

### Juegos Incluidos

1. **Trivia Battle Royale** 🧠
   - 10 rondas de preguntas de opción múltiple
   - Puntos basados en velocidad y exactitud
   - Sistema de rachas para bonificación de puntos

2. **¿Quién Soy?** 🎭
   - Un jugador en "hot seat" sin ver su personaje
   - Los demás asignan un personaje secreto por votación
   - Máx 20 preguntas de sí/no para adivinar

3. **Yo Nunca...** 🍷
   - Modo suave o picante
   - Turnos donde un jugador escribe una frase "Yo nunca..."
   - Los demás votan si lo han hecho o no

4. **Hot Takes** 🔥
   - Opiniones polémicas que provocan división
   - Gana siendo controversial (objetivo: 50/50 split)
   - Gráficas animadas de votos en tiempo real

5. **Mafia (Werewolf)** 🕵️
   - Roles secretos: Mafia (2), Detective (1), Doctor (1), Ciudadanos
   - Fases de noche y día
   - Chat privado para la mafia
   - Eliminación por votación

6. **Dibuja y Adivina** 🎨
   - Canvas en tiempo real para dibujar
   - Otros jugadores adivinan con chat
   - 3 niveles de dificultad
   - Sincronización en tiempo real de trazos

## 📋 Requisitos Previos

- Node.js 18+
- npm o yarn
- Cuenta de Supabase

## 🚀 Quick Start

### 1. Instalar Dependencias

```bash
npm install
```

### 2. Configurar Supabase

Copia tu URL y ANON KEY de Supabase a `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

### 3. Crear Tablas en Supabase

Ejecuta el SQL en tu Supabase SQL editor (ver documentación completa):

```sql
-- Tabla de salas
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) UNIQUE NOT NULL,
  host_id VARCHAR(255) NOT NULL,
  current_game VARCHAR(20),
  status VARCHAR(20) DEFAULT 'waiting',
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de jugadores
CREATE TABLE players (
  id VARCHAR(255) PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  nickname VARCHAR(50) NOT NULL,
  avatar VARCHAR(10) NOT NULL,
  score_total INTEGER DEFAULT 0,
  is_host BOOLEAN DEFAULT FALSE,
  is_ready BOOLEAN DEFAULT FALSE,
  connected BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de estado del juego
CREATE TABLE game_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  game_type VARCHAR(20) NOT NULL,
  round INTEGER DEFAULT 0,
  phase VARCHAR(50),
  data JSONB DEFAULT '{}',
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de eventos del juego
CREATE TABLE game_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  player_id VARCHAR(255) NOT NULL,
  event_type VARCHAR(50) NOT NULL,
  payload JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 4. Habilitar Realtime

En tu proyecto Supabase:
1. Selecciona "Realtime" en el panel lateral
2. Habilita Realtime para: `rooms`, `players`, `game_state`, `game_events`

### 5. Ejecutar Desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
