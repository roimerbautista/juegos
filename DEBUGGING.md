# 🐛 Guía de Debugging y Troubleshooting

## Problemas Comunes

### 1. "Cannot find module '@supabase/supabase-js'"

**Causa**: Dependencias no instaladas

**Solución**:
```bash
npm install
npm install @supabase/supabase-js
npm install supabase
```

---

### 2. Error en Build: "Cannot find property 'update' on undefined"

**Causa**: Variables de entorno faltantes o inválidas

**Solución**:
```bash
# Verifica que .env.local existe:
cat .env.local

# Debe contener:
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxxxx
```

---

### 3. Error de Conexión: "Invalid Supabase URL"

**Causa**: URL de Supabase incorrecta

**Solución**:
1. Abre https://app.supabase.com
2. Selecciona tu proyecto
3. Ve a Settings > API
4. Copia la URL completa desde "Project URL"
5. Actualiza `.env.local`

**Formato correcto**:
```
https://xxxxxxxxxxxxxx.supabase.co/
```

---

### 4. Realtime no funciona: Los cambios no sincronican

**Causa**: Realtime no habilitado en Supabase

**Solución**:
```bash
# En la consola de Supabase:
1. Ve a Database > Replication
2. Habilita para estas tablas:
   - rooms
   - players
   - game_state
   - game_events
```

**Si aún no funciona**:
```bash
# Reinicia el servidor:
npm run dev

# Limpia cache del navegador:
# Ctrl+Shift+Delete en Chrome
```

---

### 5. Error: "Cannot read property 'length' of undefined"

**Causa**: Datos de Supabase vacíos o estructura incorrecta

**Solución**:
```typescript
// Siempre valida antes de usar:
if (!data || data.length === 0) {
  return <LoadingSpinner />;
}

// Mejor aún, usa optional chaining:
const firstItem = data?.[0]?.name ?? 'Unknown';
```

---

### 6. Juego no avanza: Stuck en cierta fase

**Causa**: updateGameState() falló sin error visible

**Solución**:
```bash
# 1. Abre la consola del navegador (F12)
# 2. Ve a Network tab
# 3. Busca la request a Supabase
# 4. Revisa el response - habrá un error específico

# O en el código:
const { data, error } = await supabase
  .from('game_state')
  .update(...)
  
if (error) {
  console.error('Update failed:', error);
  toast.error(error.message);
}
```

---

### 7. Audio no funciona

**Causa 1**: Sonidos no inicializados
```typescript
// En el componente:
useEffect(() => {
  soundManager.preload(); // Carga todos los sonidos
}, []);
```

**Causa 2**: Audio deshabilitado en el navegador
```bash
# Chrome/Edge: Click el candado junto a la URL
# Firefox: Revisa Permissions
# Safari: Settings > Websites > Audio
```

**Causa 3**: Base64 audio invalida
```bash
# Reemplaza en soundManager.ts con archivos reales:
const bell = new Howl({
  src: ['/sounds/bell.mp3'], // Archivo real, no base64
  volume: 0.7
});
```

---

### 8. Animaciones laggy: UI se congela

**Causa**: Renderizado excesivo

**Solución**:
```typescript
// Usa useMemo para prevenir re-renders innecesarios:
const players = useMemo(() => 
  filteredPlayers.sort(...), 
  [filteredPlayers]
);

// Usa useCallback para funciones estables:
const handleClick = useCallback(() => {
  // ...
}, [dependency]);
```

---

### 9. Canvas en Dibuja no funciona

**Causa 1**: Contexto de canvas no inicializado
```typescript
useEffect(() => {
  if (canvasRef.current) {
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    // Ahora ctx es seguro usar
  }
}, []);
```

**Causa 2**: Tamaño de canvas incorrecto
```typescript
// Asegúrate que canvas tenga width y height en HTML:
<canvas 
  ref={canvasRef} 
  width={800} 
  height={600}
  className="border-2"
/>
```

---

### 10. Error CORS: "Access to XMLHttpRequest blocked"

**Causa**: Llamadas a API no autorizadas

**Solución**:
```bash
# Supabase CORS está configurado automáticamente
# Si persiste, el problema es probablemente:
# 1. URL de Supabase incorrecta en .env.local
# 2. Proyecto Supabase eliminado
# 3. Anon key expirada

# Para verificar:
fetch('https://xxxxx.supabase.co/rest/v1/rooms', {
  headers: {
    'apikey': 'tu-anon-key'
  }
})
.then(r => r.json())
.then(console.log)
```

---

## Debugging Activo

### Habilitar Logs Detallados

```typescript
// En lib/supabase/client.ts:
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(url, key, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Escuchar todos los eventos realtime:
supabase
  .channel('realtime:*')
  .on('*', (payload) => {
    console.log('Realtime event:', payload);
  })
  .subscribe();
```

### Inspeccionar Estado en Browser DevTools

```bash
# En la consola F12, accede al state local:
localStorage.getItem('playerId')
localStorage.getItem('current_room')

# Para Supabase Realtime:
console.log(window.SUPABASE_CLIENT) // Si lo expones globalmente
```

### Validar Base de Datos

```bash
# En la consola de Supabase web:
SELECT * FROM players WHERE room_id = 'ABC123';
SELECT * FROM game_events WHERE room_id = 'ABC123' LIMIT 10;
SELECT * FROM game_state WHERE room_id = 'ABC123';
```

---

## Pasos de Debugging Sistemáticos

1. **Revisar consola**: `F12` > Console tab
   - ¿Hay errores rojos?
   - ¿Hay warnings?

2. **Revisar Network**: `F12` > Network tab
   - Filtra por `supabase`
   - ¿Las requests son 200 OK?
   - ¿El response tiene datos?

3. **Revisar Application**: `F12` > Application tab
   - localStorage contiene `playerId`?
   - localStorage contiene `current_room`?

4. **Resetear Estado**:
   ```bash
   # Limpia localStorage:
   localStorage.clear()
   
   # Cierra y abre el navegador
   # O en incógnito window (auto-limpia localStorage)
   ```

5. **Comparar 2 Ventanas**:
   - Abre una en `localhost:3000`
   - Abre otra en incógnito o diferente navegador
   - Ambas accediendo a la misma sala
   - ¿Se sincronizan los cambios?

---

## Casos Específicos por Juego

### Trivia
```typescript
// Problema: Timer no baja
// Solución: Verifica que setInterval se limpie
useEffect(() => {
  const timer = setInterval(/* ... */);
  return () => clearInterval(timer);
}, []);

// Problema: Respuesta no se registra
// Solución: Verifica que game_events llegó a Supabase
// Abre: Supabase Console > game_events > busca insert más reciente
```

### Mafia
```typescript
// Problema: Roles no se asignan
// Solución: Verifica que gameState.data.roles contiene todos
console.log('Roles asignados:', gameState.data.roles);

// Problema: Votación no cuenta votos
// Solución: Revisa que game_events se inserten correctamente
const { error } = await insertGameEvent({
  event_type: 'vote',
  player_id: playerId,
  data: { target_id: targetId }
});
if (error) console.error('Vote failed:', error);
```

### Dibuja
```typescript
// Problema: Canvas está blanco
// Solución: Verifica que context existe:
const canvas = canvasRef.current;
const ctx = canvas?.getContext('2d');
if (!ctx) return;

// Problema: Strokes muy gruesos
// Solución: Cambia lineWidth:
ctx.lineWidth = 1; // Más fino
```

---

## Comandos Útiles

```bash
# Reiniciar servidor Next.js:
npm run dev

# Limpiar cache y reiniciar:
rm -r .next
npm run dev

# Verificar build:
npm run build

# Ver errores de TypeScript:
npm run type-check

# Ejecutar linter (si configurado):
npm run lint

# En Windows (PowerShell):
rmdir -Recurse .next
npm run dev
```

---

## Recursos para Debugging

- **Supabase Docs**: https://supabase.com/docs
- **Next.js Docs**: https://nextjs.org/docs
- **React Docs**: https://react.dev
- **Framer Motion**: https://www.framer.com/motion/
- **Howler.js**: https://howlerjs.com/

---

## Preguntas de Auto-Debugging

Antes de reportar un bug, responde:

1. ¿Funciona en localhost?
2. ¿Funciona en 2 navegadores separados?
3. ¿Está .env.local configurado correctamente?
4. ¿Está la tabla en Supabase y tiene datos?
5. ¿Está Realtime habilitado para esa tabla?
6. ¿Limpié localStorage y volví a intentar?
7. ¿Qué dice la consola del navegador (F12)?
8. ¿Qué dice la consola de Supabase (Logs)?
9. ¿El network tab muestra errores 5xx o 4xx?
10. ¿He reiniciado completamente el servidor?

Si responde NO a cualquiera, eso es probablemente el problema.

---

## Contacto / Escalada

Si todo lo anterior no funciona:

1. Abre la consola: `F12`
2. Copia el error exacto
3. Abre Supabase Console
4. Ve a Logs > Edge Functions
5. Busca error relacionado

Proporciona:
- El error exacto (texto completo)
- Los pasos para reproducirlo
- Tu versión de Node.js: `node -v`
- Tu versión de npm: `npm -v`
