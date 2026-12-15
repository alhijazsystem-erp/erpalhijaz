'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  VolumeX, 
  Music, 
  Radio, 
  Headphones, 
  X, 
  Sparkles, 
  ChevronUp, 
  ChevronDown,
  Minimize2,
  Maximize2,
  Flame,
  Zap
} from 'lucide-react';

export type MusicGenre = 'dangdut' | 'pop' | 'campursari' | 'lofi' | 'acoustic' | 'murottal' | 'upbeat';

interface MusicTrack {
  id: string;
  title: string;
  shortTitle: string;
  artist?: string;
  category: string;
  genre: MusicGenre;
  url: string;
}

const PLAYLIST: MusicTrack[] = [
  {
    id: 'pop-geronimo',
    title: 'Top 40 & Pop Indonesia Viral 2026',
    shortTitle: 'Pop Indo Viral 2026',
    artist: 'Bernadya, Sal Priadi, Mahalini, Juicy Luicy',
    category: 'Geronimo FM 106.1 - Live Streaming',
    genre: 'pop',
    url: 'https://ig.idstreamer.com:8090//live',
  },
  {
    id: 'koplo-mettaswara',
    title: 'Dangdut Koplo & Pongdut Viral 2026',
    shortTitle: 'Koplo Viral 2026',
    artist: 'Denny Caknan, Difarina Indra, Happy Asmara',
    category: 'Mettaswara FM - Non-stop Koplo Lembur',
    genre: 'dangdut',
    url: 'https://mettaswara.com:8700/d4d',
  },
  {
    id: 'dangdut-beat',
    title: 'Radio Dangdut & Pongdut Live 24 Jam',
    shortTitle: 'Radio Dangdut 24 Jam',
    artist: 'BeatRadio ID - Pongdut & Bajidor Sunda',
    category: 'Dangdut Workshop Bandung & Jawa Barat',
    genre: 'dangdut',
    url: 'https://stream.beatradioid.com:8000//dangdut',
  },
  {
    id: 'campursari-siar',
    title: 'Campursari & Langgam Jawa Santai',
    shortTitle: 'Campursari Santai',
    artist: 'Siar Campursari Nusantara Live',
    category: 'Temani Jahit & Potong Bahan Santai',
    genre: 'campursari',
    url: 'https://a8.siar.us/listen/campursari/stream',
  },
  {
    id: 'pop-mstri',
    title: 'Hits Indonesia & Akustik Santai',
    shortTitle: 'Hits Indo & Akustik',
    artist: 'Mstri FM 104.2 Jakarta Live',
    category: 'Lagu Kerja Kantor & Desain Santai',
    genre: 'pop',
    url: 'https://c2.siar.us:8120/live',
  },
  {
    id: 'murottal-1',
    title: 'Murottal Merdu Surah Ar-Rahman',
    shortTitle: 'Murottal Penyejuk',
    artist: 'Syaikh Misyari Rasyid Alafasy',
    category: 'Penyejuk Hati & Keberkahan Usaha',
    genre: 'murottal',
    url: 'https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/055.mp3',
  },
  {
    id: 'lofi-1',
    title: 'Lofi Chill Beats & Focus Work',
    shortTitle: 'Lofi Fokus Kerja',
    artist: 'Chillhop Studio Production',
    category: 'Fokus Kerja, Desain & Admin',
    genre: 'lofi',
    url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3',
  },
  {
    id: 'acoustic-1',
    title: 'Acoustic Morning Coffee & Indie Guitar',
    shortTitle: 'Akustik Pagi Santai',
    artist: 'Acoustic Guitar Sessions',
    category: 'Akustik Santai Temani Pagi',
    genre: 'acoustic',
    url: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=acoustic-guitar-loop-f-91bpm-14421.mp3',
  },
  {
    id: 'upbeat-1',
    title: 'Semangat Target & Kejar Deadline SPK',
    shortTitle: 'Semangat Target SPK',
    artist: 'High Energy Motivational Beats',
    category: 'Energi Lembur & Target Workshop',
    genre: 'upbeat',
    url: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3?filename=corporate-motivational-108743.mp3',
  },
];

const renderGenreIcon = (genre: MusicGenre, className = 'h-3.5 w-3.5') => {
  switch (genre) {
    case 'dangdut':
      return <Flame className={`${className} text-amber-500`} />;
    case 'pop':
      return <Sparkles className={`${className} text-pink-500`} />;
    case 'campursari':
      return <Music className={`${className} text-orange-500`} />;
    case 'murottal':
      return <Headphones className={`${className} text-emerald-500`} />;
    case 'lofi':
      return <Headphones className={`${className} text-cyan-400`} />;
    case 'acoustic':
      return <Music className={`${className} text-amber-400`} />;
    case 'upbeat':
      return <Zap className={`${className} text-indigo-400`} />;
    default:
      return <Music className={`${className} text-slate-400`} />;
  }
};

export const WorkMusicPlayer: React.FC = () => {
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.6);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(true);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = PLAYLIST[currentTrackIndex];

  // Listener untuk Auto-Pause saat Adzan berbunyi atau AI berbicara, dan listener buka player
  useEffect(() => {
    const handlePauseEvent = () => {
      if (audioRef.current && isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };

    const handleOpenEvent = () => {
      setIsDismissed(false);
      setIsMinimized(false);
    };

    window.addEventListener('armey_pause_media', handlePauseEvent);
    window.addEventListener('armey_open_music_player', handleOpenEvent);
    return () => {
      window.removeEventListener('armey_pause_media', handlePauseEvent);
      window.removeEventListener('armey_open_music_player', handleOpenEvent);
    };
  }, [isPlaying]);

  // Handle Play/Pause
  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current.play()
        .then(() => {
          setIsPlaying(true);
          setAudioError(false);
        })
        .catch((err) => {
          console.warn('Audio play error:', err);
          setAudioError(true);
        });
    }
  };

  // Next Track
  const handleNext = () => {
    const nextIdx = (currentTrackIndex + 1) % PLAYLIST.length;
    setCurrentTrackIndex(nextIdx);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.src = PLAYLIST[nextIdx].url;
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    }, 100);
  };

  // Prev Track
  const handlePrev = () => {
    const prevIdx = (currentTrackIndex - 1 + PLAYLIST.length) % PLAYLIST.length;
    setCurrentTrackIndex(prevIdx);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.src = PLAYLIST[prevIdx].url;
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    }, 100);
  };

  // Volume Change
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
    }
    if (val === 0) setIsMuted(true);
    else setIsMuted(false);
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={currentTrack.url}
        loop
        onEnded={handleNext}
        onError={() => setAudioError(true)}
      />

      {/* Floating Widget: Posisi Rapi di Bagian Bawah Layar, Sejajar dengan Launcher HT Workshop */}
      {!isDismissed && (
        <div
          className={`fixed z-40 select-none print:hidden transition-all duration-300 ${
            isMinimized
              ? 'bottom-16 right-16 sm:right-20 md:bottom-5 md:right-22'
              : 'bottom-16 sm:bottom-18 md:bottom-16 right-3 sm:right-6'
          }`}
        >
          {isMinimized ? (
            // Chip Mini Saat Di-minimize (Tersandar Rapi di Bawah, Tidak Terlalu Atas)
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsMinimized(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-full border shadow-xl backdrop-blur-md transition-all cursor-pointer hover:scale-105 active:scale-95 ${
                  isPlaying
                    ? 'bg-slate-900/95 text-white border-amber-400 ring-2 ring-amber-400/40 shadow-amber-500/20'
                    : 'bg-white/95 text-slate-800 border-slate-300 hover:border-amber-400 hover:bg-amber-50/80 shadow-md'
                }`}
                title="Buka Pemutar AL HIJAZ Radio Santai & Musik Kerja"
              >
                <div className="flex items-center justify-center h-5 w-5 rounded-full bg-amber-500/10">
                  {isPlaying ? (
                    <Radio className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
                  ) : (
                    <Music className="h-3.5 w-3.5 text-amber-600" />
                  )}
                </div>

                {isPlaying ? (
                  <>
                    <div className="text-left hidden sm:block max-w-[130px]">
                      <span className="text-[11px] font-black block leading-tight text-white truncate">
                        {currentTrack.shortTitle}
                      </span>
                      <span className="text-[9px] text-amber-400 font-bold block leading-none mt-0.5">
                        Memutar Live...
                      </span>
                    </div>
                    {/* Equalizer animation saat memutar */}
                    <span className="flex gap-0.5 items-end h-3 px-1">
                      <span className="w-0.5 h-3 bg-amber-400 animate-bounce" />
                      <span className="w-0.5 h-1.5 bg-amber-400 animate-bounce delay-75" />
                      <span className="w-0.5 h-3.5 bg-amber-400 animate-bounce delay-150" />
                    </span>
                  </>
                ) : (
                  <>
                    <div className="text-left hidden sm:block max-w-[120px]">
                      <span className="text-[11px] font-black block leading-tight text-slate-900 truncate">
                        Radio Santai
                      </span>
                      <span className="text-[9px] text-amber-600 font-bold block leading-none mt-0.5">
                        Viral 2026
                      </span>
                    </div>
                    <Sparkles className="h-3.5 w-3.5 text-amber-500 hidden sm:inline" />
                  </>
                )}
              </button>

              {/* Tombol Tutup/Sembunyikan Chip Mini */}
              <button
                type="button"
                onClick={() => setIsDismissed(true)}
                className="p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-900 text-slate-300 hover:text-white border border-slate-700 shadow-md transition-colors cursor-pointer"
                title="Sembunyikan Pemutar Musik (Bisa dibuka lagi dari Navbar)"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            // Player Lengkap
            <div className="w-[calc(100vw-24px)] max-w-xs sm:w-80 rounded-2xl bg-slate-900 text-white border border-slate-800 shadow-2xl p-4 space-y-3 animate-in fade-in zoom-in duration-200">
              {/* Header Player */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-sm shadow-xs">
                    {renderGenreIcon(currentTrack.genre, 'h-4 w-4')}
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-white leading-none">
                      AL HIJAZ Radio Kerja
                    </h5>
                    <span className="text-[9px] text-amber-400 font-medium">Hits & Viral 2026</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsMinimized(true)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Sembunyikan ke ikon mini"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDismissed(true)}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Tutup Widget Mengambang (Bisa dibuka lagi dari Navbar)"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Info Track Aktif */}
              <div className="space-y-0.5 text-center py-1">
                <p className="text-xs font-black text-amber-300 truncate" title={currentTrack.title}>
                  {currentTrack.title}
                </p>
                {currentTrack.artist && (
                  <p className="text-[10px] text-amber-200/90 font-bold truncate">
                    {currentTrack.artist}
                  </p>
                )}
                <p className="text-[9px] text-slate-400 font-medium truncate">
                  {currentTrack.category}
                </p>
              </div>

              {/* Controls: Prev, Play/Pause, Next */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="p-2 rounded-full hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Saluran Sebelumnya"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  className="h-11 w-11 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black flex items-center justify-center shadow-lg shadow-amber-500/25 transition-transform active:scale-95 cursor-pointer"
                  title={isPlaying ? 'Jeda Musik' : 'Putar Musik'}
                >
                  {isPlaying ? <Pause className="h-5 w-5 fill-slate-950" /> : <Play className="h-5 w-5 fill-slate-950 ml-0.5" />}
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="p-2 rounded-full hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Saluran Berikutnya"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>

              {/* Volume Slider & Track Selector Pills */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2 text-slate-400 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isMuted;
                      setIsMuted(next);
                      if (audioRef.current) audioRef.current.volume = next ? 0 : volume;
                    }}
                    className="hover:text-white cursor-pointer"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                {/* Genre & Song Pills */}
                <div className="grid grid-cols-2 gap-1.5 pt-1 max-h-40 overflow-y-auto pr-0.5">
                  {PLAYLIST.map((t, idx) => {
                    const isSelected = currentTrackIndex === idx;

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setCurrentTrackIndex(idx);
                          if (audioRef.current) {
                            audioRef.current.src = t.url;
                            audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
                          }
                        }}
                        className={`px-2 py-1.5 rounded-lg text-[10px] font-bold text-left truncate transition-all cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-xs'
                            : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300'
                        }`}
                      >
                        {renderGenreIcon(t.genre, isSelected ? 'h-3.5 w-3.5 text-slate-950' : 'h-3.5 w-3.5')}
                        <span className="truncate">{t.shortTitle}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
