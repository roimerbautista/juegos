'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Camera, Upload, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

interface AvatarSelectorProps {
  selected: string;
  onSelect: (avatar: string) => void;
}

export function AvatarSelector({ selected, onSelect }: AvatarSelectorProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (!e.target.files || e.target.files.length === 0) {
        return;
      }
      
      const file = e.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
      const filePath = `public/${fileName}`;

      setUploading(true);

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      if (data?.publicUrl) {
        onSelect(data.publicUrl);
      }
    } catch (error) {
      console.error('Error uploading avatar:', error);
      alert('Error al subir la imagen. Inténtalo de nuevo.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex justify-center py-2">
      <motion.div 
        className="relative group cursor-pointer" 
        onClick={() => !uploading && fileInputRef.current?.click()}
        whileHover={{ scale: uploading ? 1 : 1.05 }}
        whileTap={{ scale: uploading ? 1 : 0.95 }}
      >
        <input 
          type="file" 
          accept="image/*"
          className="hidden" 
          ref={fileInputRef}
          onChange={handleFileChange}
          disabled={uploading}
        />
        
        <div className={`w-28 h-28 rounded-full border-4 overflow-hidden transition-all duration-300 flex items-center justify-center bg-gray-900/80 shadow-xl
          ${selected ? 'border-cyan-400 shadow-cyan-500/20' : 'border-purple-500/50 group-hover:border-cyan-400 group-hover:shadow-cyan-500/20'}`}>
          {uploading ? (
            <Loader2 className="w-10 h-10 text-cyan-400 animate-spin" />
          ) : selected ? (
            <img src={selected} alt="Tu Avatar" className="w-full h-full object-cover" />
          ) : (
            <div className="flex flex-col items-center justify-center text-gray-400 group-hover:text-cyan-400 transition-colors">
              <Camera className="w-10 h-10 mb-1" />
              <span className="text-[10px] uppercase font-bold tracking-widest text-white">Subir Foto</span>
            </div>
          )}
        </div>
        
        {/* Helper badge */}
        {!uploading && (
          <div className="absolute bottom-0 right-0 bg-gradient-to-r from-cyan-500 to-purple-500 p-2.5 rounded-full shadow-lg shadow-purple-500/40 border-2 border-gray-900">
            <Upload className="w-4 h-4 text-white" />
          </div>
        )}
      </motion.div>
    </div>
  );
}
