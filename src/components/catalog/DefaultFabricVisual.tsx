'use client';

import React from 'react';
import { Layers } from 'lucide-react';
import { FabricItem } from '@/lib/portalCatalogData';

export function DefaultFabricVisual({ 
  item, 
  className = 'h-40 sm:h-44' 
}: { 
  item: FabricItem; 
  className?: string;
}) {
  const isHoneycomb = item.texturePattern === 'pique_honeycomb';
  const isDiagonal = item.texturePattern?.includes('twill') || item.texturePattern?.includes('diagonal');
  const isRipstop = item.texturePattern === 'ripstop_grid';
  const isDryfit = item.texturePattern?.includes('dryfit');
  const isFleece = item.texturePattern?.includes('fleece');

  return (
    <div className={`relative w-full ${className} rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center p-3 select-none`}>
      {/* Pattern Simulation Texture */}
      {isHoneycomb ? (
        /* Sarang lebah pique heksagonal */
        <div className="absolute inset-0 bg-[radial-gradient(#10b981_1.5px,transparent_1.5px)] [background-size:8px_8px] opacity-40" />
      ) : isDiagonal ? (
        /* Garis diagonal serat drill twill */
        <div className="absolute inset-0 opacity-30 bg-[repeating-linear-gradient(45deg,#3b82f6_0px,#3b82f6_2px,transparent_2px,transparent_6px)]" />
      ) : isRipstop ? (
        /* Kotak-kotak anyaman ripstop */
        <div className="absolute inset-0 opacity-40 bg-[linear-gradient(to_right,#059669_1px,transparent_1px),linear-gradient(to_bottom,#059669_1px,transparent_1px)] bg-[size:14px_14px]" />
      ) : isDryfit ? (
        /* Pori-pori mikro dry-fit */
        <div className="absolute inset-0 bg-[radial-gradient(#06b6d4_1.5px,transparent_1.5px)] [background-size:6px_6px] opacity-45" />
      ) : isFleece ? (
        /* Bulu lembut fleece brushed */
        <div className="absolute inset-0 opacity-25 bg-[radial-gradient(#a855f7_2px,transparent_2px)] [background-size:5px_5px]" />
      ) : (
        /* Anyaman katun halus single jersey */
        <div className="absolute inset-0 bg-[radial-gradient(#64748b_1px,transparent_1px)] [background-size:6px_6px] opacity-30" />
      )}

      {/* Texture Badge Overlay */}
      <div className="relative z-10 p-2.5 sm:p-3 rounded-2xl bg-slate-900/90 border border-slate-700/80 backdrop-blur-xs text-center shadow-xl max-w-[200px]">
        <div className="flex items-center justify-center gap-1.5 text-emerald-400 mb-0.5">
          <Layers className="h-3.5 w-3.5" />
          <span className="text-[9px] font-black uppercase tracking-wider">Tekstur Serat</span>
        </div>
        <p className="text-xs font-black text-white truncate">{item.name}</p>
        <p className="text-[10px] text-slate-400 font-mono mt-0.5">{item.gsm}</p>
      </div>

      <span className="absolute bottom-2 right-2 text-[9px] font-mono text-emerald-400/80 bg-slate-900/80 px-1.5 py-0.5 rounded border border-emerald-500/20">
        Garment Certified
      </span>
    </div>
  );
}
