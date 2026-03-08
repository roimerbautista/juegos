# 🗄️ Ejecución del SQL - Friend Zone Games

## Opción 1: Copiar en Supabase Console (Recomendado)

### Pasos:

1. **Abre tu proyecto Supabase**:
   ```
   https://app.supabase.com/projects
   ```

2. **Ve a SQL Editor** (lado izquierdo)

3. **Click en "New Query"**

4. **Abre el archivo SQL**:
   - Archivo: `supabase/migrations/001_create_tables.sql`
   - Local: `d:\proyecto\juegos\supabase\migrations\001_create_tables.sql`

5. **Copia TODO el contenido del archivo**

6. **Pega en Supabase Console**

7. **Click "Run"** (abajo a la derecha)

8. **Espera a que complete** ✅

---

## Opción 2: Usando Supabase CLI

Si tienes Supabase CLI instalado:

```bash
# Instalar CLI (si no lo tienes)
npm install -g supabase

# Ir a la carpeta del proyecto
cd d:\proyecto\juegos

# Ejecutar migraciones
supabase db push
```

---

## ✅ Verificar que las Tablas se Crearon

Después de ejecutar el SQL:

### En Supabase Console:
1. Ve a **Table Editor** (lado izquierdo)
2. Deberías ver estas tablas:
   - ✅ `rooms`
   - ✅ `players`
   - ✅ `game_state`
   - ✅ `game_events`

### En SQL Editor:
Ejecuta esta query para confirmar:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
```

Deberías ver las 4 tablas listadas.

---

## 🔴 HABILITAR REALTIME (CRUCIAL)

Sin esto, los cambios en tiempo real NO funcionarán.

### Pasos:

1. Ve a **Database > Replication** (lado izquierdo)

2. Bajo "Replication Source", habilita para:
   - ☑️ **rooms**
   - ☑️ **players**
   - ☑️ **game_state**
   - ☑️ **game_events**

3. Click en cada tabla para habilitarla

---

## 🔧 Si Algo Falla

### Error: "relation already exists"
- **Causa**: Las tablas ya existen
- **Solución**: Descomentar las líneas de DROP al inicio del SQL

### Error: "permission denied"
- **Causa**: Permisos insuficientes
- **Solución**: Asegurar que usas la cuenta de admin de Supabase

### Las tablas se crean pero Realtime no funciona
- **Solución**: Ejecutar manualmente el SQL de Realtime en **Database > Replication**

---

## 📝 Contenido del SQL

El archivo `001_create_tables.sql` incluye:

✅ **Creación de 4 tablas**:
   - rooms - Salas de juego
   - players - Jugadores
   - game_state - Estado del juego
   - game_events - Eventos registrados

✅ **Índices** para optimizar queries

✅ **Row Level Security** (RLS) con políticas básicas

✅ **Triggers** para actualizar timestamps automáticamente

✅ **Comentarios** en las tablas para documentación

---

## 🚀 Próximo Paso

Una vez hecho:
1. Abre `npm run dev`
2. Ve a http://localhost:3000
3. Intenta criar una sala
4. Debería funcionar correctamente ✅
