'use client';

import React, { useState, useEffect } from 'react';
import { 
  HeartHandshake, 
  Clock, 
  Bell, 
  MapPin, 
  Sparkles,
  ChevronRight,
  Sun,
  Moon
} from 'lucide-react';

interface SpiritualScheduleCompanionProps {
  onOpenSedekahModal: () => void;
}

export const SpiritualScheduleCompanion: React.FC<SpiritualScheduleCompanionProps> = ({
  onOpenSedekahModal,
}) => {
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 text-white text-xs px-4 py-1.5 border-b border-emerald-800/40 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="flex items-center gap-1.5 font-bold text-emerald-400 text-[11px]">
          <MapPin className="h-3 w-3" />
          <span>Waktu Workshop Cimahi / Bandung &bull; {currentTime || '11:45'} WIB</span>
        </span>

        <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-300">
          <span>Subuh <b>04:32</b></span>
          <span>Dzuhur <b>11:51</b></span>
          <span>Ashar <b>15:02</b></span>
          <span>Maghrib <b>17:55</b></span>
          <span>Isya <b>19:04</b></span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onOpenSedekahModal}
          className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs transition-all cursor-pointer"
          title="Buka Celengan Sedekah Subuh & Berkah AL HIJAZ"
        >
          <HeartHandshake className="h-3.5 w-3.5 text-emerald-200" />
          <span>Sedekah Subuh & Berkah</span>
        </button>
      </div>
    </div>
  );
};
