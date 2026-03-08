# 🚀 Guía de Despliegue (Deployment)

## Opciones de Hosting

### 1. **Vercel** (Recomendado para Next.js)

#### Ventajas:
- ✅ Optimizado para Next.js
- ✅ Despliegue automático desde Git
- ✅ Edge Functions gratuitas
- ✅ Serverless functions
- ✅ SSL/HTTPS incluido
- ✅ Plan gratuito generoso

#### Pasos:

1. **Crear cuenta en Vercel**:
   ```bash
   https://vercel.com/signup
   ```

2. **Pushear código a GitHub** (si aún no lo hiciste):
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Friend Zone Games"
   git remote add origin https://github.com/tuusuario/friend-zone-games.git
   git push -u origin main
   ```

3. **Importar proyecto en Vercel**:
   - Ve a https://vercel.com/new
   - Selecciona tu repositorio
   - Click "Import"

4. **Configurar variables de entorno**:
   ```
   NEXT_PUBLIC_SUPABASE_URL = https://xxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJxxxxx
   ```
   - En Vercel Dashboard > Settings > Environment Variables

5. **Desplegar**:
   ```bash
   # Vercel automáticamente hace build y deploy
   # Solo necesitas hacer push a main
   git push origin main
   ```

6. **Tu app estará en**:
   ```
   https://tu-proyecto.vercel.app
   ```

---

### 2. **Netlify**

#### Pasos:

1. Pushea a GitHub

2. Ve a https://app.netlify.com/teams/nuevo

3. Click "New site from git"

4. Selecciona GitHub y tu repo

5. Configura build:
   ```
   Build command: npm run build
   Publish directory: .next
   ```

6. Agrega variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL
   NEXT_PUBLIC_SUPABASE_ANON_KEY
   ```

---

### 3. **Railway.app**

#### Pasos:

1. Ve a https://railway.app

2. New Project > GitHub Repo

3. Selecciona tu repo

4. Railway detecta Next.js automáticamente

5. Agrega env vars

6. Deploy automático en commit a main

---

### 4. **Self-Hosted (VPS)**

Para Hetzner, Linode, DigitalOcean, etc:

```bash
## En tu servidor:

# 1. Clona el repo
git clone tu-repo.git
cd friend-zone-games

# 2. Instala Node.js
curl https://deb.nodesource.com/setup_20.x | sudo bash
sudo apt install nodejs

# 3. Instala dependencias
npm install
npm run build

# 4. Instala PM2 (mantiene el app corriendo)
npm install -g pm2

# 5. Inicia la app
pm2 start npm --name "friend-zone-games" -- start

# 6. Guarda la lista de procesos
pm2 save

# 7. Habilita startup automático
pm2 startup

# 8. Configura Nginx como reverse proxy:
sudo apt install nginx

# Edita /etc/nginx/sites-available/default:
server {
    listen 80;
    server_name tudominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
}

# 9. Instala SSL gratuito (Let's Encrypt)
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d tudominio.com

# 10. Reinicia Nginx
sudo systemctl restart nginx
```

---

## Pre-Deployment Checklist

### 📋 Código
- [ ] Todos los TODOs resueltos
- [ ] Sin console.log() de debug
- [ ] Sin @ts-ignore innecesarios
- [ ] TypeScript compila sin errores
- [ ] Tests pasan (si existen)

### 🌐 Configuración
```bash
# .env.local correctamente configurado:
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxxxx
```

### 🗄️ Base de Datos
- [ ] Todas las tablas creadas
- [ ] Realtime habilitado
- [ ] Índices configurados (opcional pero recomendado)
- [ ] Backups habilitados en Supabase

### 🔒 Seguridad
- [ ] Anon key **NO** debe estar hardcodeada
- [ ] RLS policies configuradas (opcional)
- [ ] Validación en servidor de lógica crítica
- [ ] Https habilitado

### 🎨 Optimización
- [ ] Imágenes optimizadas
- [ ] Audio comprimido (no base64)
- [ ] Lazy loading activado
- [ ] Cache headers configurados

### 📱 Responsiveness
- [ ] Probado en mobile
- [ ] Probado en tablet
- [ ] Probado en desktop

### 🔗 DNS
- [ ] Dominio apunta a servidor
- [ ] SSL/HTTPS funciona
- [ ] Redirección HTTP → HTTPS

---

## Passo a Paso para Vercel (Lo más fácil)

### 1. Prepara tu código:
```bash
# Asegúrate que tu código está limpio
npm run build
# Si hay errores, arrégglalos ANTES de hacer push
```

### 2. Crea repositorio en GitHub:
```bash
# En tu máquina:
git init
git add .
git commit -m "Friend Zone Games - Ready to deploy"

# En GitHub:
# 1. Crea nuevo repo
# 2. Copia los comandos:
git remote add origin https://github.com/tuuser/friend-zone-games.git
git branch -M main
git push -u origin main
```

### 3. Configura Vercel:
```
1. https://vercel.com/new
2. Conecta tu cuenta GitHub
3. Selecciona el repo
4. Framework Preset: Next.js
5. Click "Deploy"
```

### 4. Agrega variables de entorno:
```
Dashboard → Settings → Environment Variables

NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY

Luego click "redeploy" en Deployments
```

### 5. ¡Listo!
Tu app estará en `https://xxx.vercel.app`

---

## Monitoreo en Producción

### Logs en Vercel
```
Dashboard → Logs (Tail)
```

### Alertas de Error
```
Settings → Alerts
Selecciona email para notificaciones
```

### Performance Metrics
```
Analytics → Core Web Vitals
Verifica LCP, FID, CLS
```

---

## Actualizar después del Deployment

### Método 1: Con Git (Automático)
```bash
# Haces cambios localmente
git add .
git commit -m "Update game logic"
git push origin main

# Vercel automáticamente redeploy
```

### Método 2: Manual en Vercel
```
Dashboard → Deployments → Redeploy
```

---

## Troubleshooting Deployment

### Error: "Cannot find module"
```bash
# Verifica que todas las dependencias están instaladas:
npm install

# Check package.json:
npm ls

# Luego hace push:
git push origin main
```

### Error: "Build failed"
```bash
# Revisa los logs de build en Vercel
Dashboard → Deployments → Failed Deploy → View Build Logs

# Arregla localmente:
npm run build

# Si pasa localmente, debería pasar en Vercel
```

### Error: "Realtime not working"
```bash
# En Vercel:
# 1. Settings > Environment Variables
# 2. Verifica que NEXT_PUBLIC_SUPABASE_URL y KEY son correctos
# 3. Redeploy

# En Supabase:
# 1. Asegúrate que Realtime está enabled
# 2. Revisa status en https://status.supabase.com
```

### Error: "Timeout"
```bash
# Posibles causas:
# 1. Supabase query muy lenta → optimiza índices
# 2. Función tarda mucho → agrega timeouts
# 3. Muchas conexiones → reduce concurrent connections

# En el código:
const { data, error } = await Promise.race([
  supabase.from('table').select(),
  new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Timeout')), 5000)
  )
]);
```

---

## Optimizaciones para Producción

### 1. Comprime Audio
```bash
# En lugar de base64, usa MP3s reales:
# Comprime con ffmpeg:
ffmpeg -i sound.wav -b:a 128k sound.mp3
# Copia en public/sounds/

# Luego en soundManager.ts:
const bell = new Howl({
  src: ['/sounds/bell.mp3'],
  volume: 0.7
});
```

### 2. Optimiza Imágenes
```bash
# En lugar de avatares emojis, podrías usar:
import Image from 'next/image';

<Image 
  src="/avatars/avatar1.webp"
  alt="Avatar"
  width={48}
  height={48}
/>
```

### 3. Lazy Load Games
```typescript
// En lugar de importar todos los juegos:
const TriviaGame = dynamic(
  () => import('@/components/games/trivia/TriviaGame'),
  { loading: () => <Skeleton /> }
);
```

### 4. Database Optimization
```sql
-- En Supabase SQL Editor:
-- Crea índices para queries frecuentes:
CREATE INDEX idx_rooms_code ON rooms(code);
CREATE INDEX idx_players_room_id ON players(room_id);
CREATE INDEX idx_game_state_room_id ON game_state(room_id);
CREATE INDEX idx_game_events_room_id ON game_events(room_id);
```

### 5. Caché Headers
```js
// En next.config.ts:
module.exports = {
  headers: async () => {
    return [
      {
        source: '/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};
```

---

## Dominios Personalizados

### En Vercel:
```
Dashboard → Settings > Domains
Agrega tu dominio personalizado
Vercel te dará nameservers
```

### Para el dominio (ej: GoDaddy, Namecheap):
```
1. Accede a donde compraste el dominio
2. Busca DNS Settings
3. Copia nameservers de Vercel
4. Reemplaza los nameservers
5. Espera 24-48 horas
```

### Verificar:
```bash
nslookup tudominio.com
# Debería resolver a Vercel's IP
```

---

## Cost Analysis

### Gratis:
- Vercel (hasta 100GB bandwidth/mes)
- Supabase (hasta 500K API calls gratis)
- GitHub (hosting de repo)

### Pagado (opcional):
- Vercel Pro: $20/mes (más build time)
- Supabase Pro: $25/mes (más database)
- Dominio: $10-15/año

---

## Monitoreo y Maintenance

### Semanal:
```bash
# Revisa logs
# Monitorea errors en production
# Valida que funciona bien
```

### Mensual:
```bash
# Revisa performance metrics
# Optimiza slow queries
# Aplica updates de seguridad
```

### Anual:
```bash
# Revisa costos
# Actualiza dependencias
# Refactor código antiguo
```

---

## Próximas Mejoras Después de Deploy

1. **Analytics**: 
   - Agrega Vercel's Web Vitals
   - O Google Analytics

2. **Feedback**:
   - Implementa feedback widget
   - Recolecta bugs de usuarios

3. **A/B Testing**:
   - Prueba variaciones de UI
   - Mide engagement

4. **Mobile App**:
   - Convierte a React Native
   - Distribuye en App Store / Play Store

---

**Próximo paso**: Una vez hayas completado SETUP.md, sigue estos pasos para deploying en Vercel.
