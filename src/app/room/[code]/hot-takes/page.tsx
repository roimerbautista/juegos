import { Suspense } from 'react';
import HotTakesGame from '@/components/games/hot-takes/HotTakesGame';

export default function HotTakesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-cyan-400">Cargando Hot Takes...</p>
          </div>
        </div>
      }
    >
      <HotTakesGame />
    </Suspense>
  );
}
