'use client';

import React, { useState, useEffect } from 'react';
import { 
  Lightbulb, 
  RotateCw, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Check 
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import { speakAiVoice, stopAiVoice, isAiVoiceMuted, toggleAiVoiceMute } from '@/lib/aiVoice';

interface DailyGreetingCompanionProps {
  currentRole?: UserRole;
}

const ARMEY_QUOTES = [
  'Baju rapi berawal dari pola yang presisi, rezeki lancar berawal dari hati yang ikhlas dan kopi yang cukup! Semangat berkarya!',
  'Kualitas jahitan adalah cermin kejujuran workshop kita. Setiap helai benang membawa nama baik AL HIJAZ GARMENT.',
  'Presisi meja potong, ketajaman sablon, dan kerapian obras adalah standar emas kita untuk kepuasan pelanggan.',
  'Kerja kompak, komunikasi estafet lancar, target deadline tercapai dengan hasil memuaskan dan berkah.',
  'Disiplin waktu dan ketelitian QC hari ini adalah fondasi kepercayaan ribuan instansi pada AL HIJAZ GARMENT.',
];

export const DailyGreetingCompanion: React.FC<DailyGreetingCompanionProps> = ({ currentRole }) => {
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentDateStr, setCurrentDateStr] = useState('');

  useEffect(() => {
    setIsMuted(isAiVoiceMuted());

    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    setCurrentDateStr(new Date().toLocaleDateString('id-ID', options));
  }, []);

  const handleNextQuote = () => {
    stopAiVoice();
    setIsSpeaking(false);
    setQuoteIndex((prev) => (prev + 1) % ARMEY_QUOTES.length);
  };

  const handleSpeak = () => {
    if (isSpeaking) {
      stopAiVoice();
      setIsSpeaking(false);
      return;
    }

    const currentQuote = ARMEY_QUOTES[quoteIndex];
    setIsSpeaking(true);
    speakAiVoice(currentQuote, {
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleToggleMute = () => {
    const muted = toggleAiVoiceMute();
    setIsMuted(muted);
    if (muted) setIsSpeaking(false);
  };

  return (
    <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50/70 via-white to-orange-50/50 p-3.5 sm:p-4 shadow-2xs">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="h-8 w-8 rounded-xl bg-amber-400/20 text-amber-700 flex items-center justify-center shrink-0 border border-amber-300/60 shadow-2xs">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-semibold text-slate-800 italic leading-snug">
              &ldquo;{ARMEY_QUOTES[quoteIndex]}&rdquo;
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto shrink-0 text-xs">
          <span className="text-[11px] font-medium text-slate-500 hidden md:inline">
            {currentDateStr || 'Rabu, 30 September 2026'}
          </span>

          <button
            onClick={handleSpeak}
            className={`p-1.5 rounded-lg border transition-all ${
              isSpeaking 
                ? 'bg-amber-600 text-white border-amber-600 animate-pulse' 
                : 'bg-white text-slate-600 hover:text-amber-800 border-slate-200 hover:bg-amber-50'
            }`}
            title="Dengarkan Suara AI Voice"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={handleNextQuote}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 shadow-2xs transition-colors cursor-pointer"
            title="Ganti Kutipan Motivasi Harian"
          >
            <RotateCw className="h-3 w-3 text-slate-500" />
            <span>Ganti Quotes</span>
          </button>
        </div>
      </div>
    </div>
  );
};
