'use client';

import React from 'react';

interface MeyAnimatedAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isTalking?: boolean;
  showOnlineBadge?: boolean;
  className?: string;
}

export const MeyAnimatedAvatar: React.FC<MeyAnimatedAvatarProps> = ({
  size = 'md',
  isTalking = false,
  showOnlineBadge = true,
  className = ''
}) => {
  // Size presets
  const sizeClasses = {
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  const badgeSizeClasses = {
    sm: 'w-2 h-2 -bottom-0.5 -right-0.5 border',
    md: 'w-3 h-3 -bottom-0.5 -right-0.5 border-2',
    lg: 'w-3.5 h-3.5 -bottom-0.5 -right-0.5 border-2',
    xl: 'w-4 h-4 -bottom-1 -right-1 border-2'
  };

  return (
    <div className={`relative shrink-0 select-none ${className}`}>
      {/* CSS Animation Keyframes for Natural Blinking & 3D Gestures */}
      <style jsx>{`
        .mey-3d-avatar-box {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 9999px;
          overflow: hidden;
          perspective: 450px;
          transition: transform 0.25s cubic-bezier(0.25, 1, 0.5, 1);
        }
        .mey-3d-head {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 9999px;
          transform-style: preserve-3d;
          transform-origin: 50% 65%;
          animation: mey3DLookAround 7.5s infinite ease-in-out;
        }
        .mey-3d-head.mey-talking {
          animation: mey3DTalkingGesture 2.2s infinite ease-in-out !important;
        }

        /* Eyelids Natural Blink (Mata Berkedip Natural) */
        .mey-eyelid-left,
        .mey-eyelid-right {
          position: absolute;
          top: 34%;
          width: 11.2%;
          height: 8.5%;
          border-radius: 50% 50% 45% 45%;
          background: linear-gradient(180deg, #fed3be 0%, #f7b494 70%, #2a171a 100%);
          border-bottom: 2px solid #231215;
          box-shadow: 0 1px 2px rgba(35, 18, 21, 0.35);
          transform-origin: top center;
          transform: scaleY(0);
          opacity: 0;
          pointer-events: none;
          animation: meyNaturalBlink 4.2s infinite ease-in-out;
        }
        .mey-eyelid-left {
          left: 34.6%;
        }
        .mey-eyelid-right {
          left: 55.2%;
          animation-delay: 0.02s;
        }

        @keyframes meyNaturalBlink {
          0%, 91%, 100% {
            transform: scaleY(0);
            opacity: 0;
          }
          93% {
            transform: scaleY(1);
            opacity: 1;
          }
          95% {
            transform: scaleY(0);
            opacity: 0;
          }
          96.5% {
            transform: scaleY(0.85);
            opacity: 1;
          }
          98% {
            transform: scaleY(0);
            opacity: 0;
          }
        }

        /* 3D Tengok Kiri Kanan & Bernapas Alami */
        @keyframes mey3DLookAround {
          0%, 100% {
            transform: perspective(400px) rotateY(0deg) rotateX(0deg) rotateZ(0deg) translateY(0);
          }
          18% {
            transform: perspective(400px) rotateY(-8deg) rotateX(-1deg) rotateZ(-1.2deg) translateY(-0.8px);
          }
          35% {
            transform: perspective(400px) rotateY(-3deg) rotateX(1.5deg) rotateZ(-0.4deg) translateY(0.4px);
          }
          52% {
            transform: perspective(400px) rotateY(0deg) rotateX(0deg) rotateZ(0deg) translateY(0);
          }
          70% {
            transform: perspective(400px) rotateY(8deg) rotateX(-1deg) rotateZ(1.2deg) translateY(-0.8px);
          }
          86% {
            transform: perspective(400px) rotateY(2deg) rotateX(1.2deg) rotateZ(0.4deg) translateY(0.4px);
          }
        }

        /* 3D Talking Gesture saat Bicara */
        @keyframes mey3DTalkingGesture {
          0%, 100% {
            transform: perspective(400px) rotateY(0deg) rotateX(0deg) scale(1);
          }
          16% {
            transform: perspective(400px) rotateY(-5deg) rotateX(3.5deg) rotateZ(-1deg) scale(1.02);
          }
          36% {
            transform: perspective(400px) rotateY(3deg) rotateX(-2deg) rotateZ(1deg) scale(1.01);
          }
          56% {
            transform: perspective(400px) rotateY(-2.5deg) rotateX(3deg) rotateZ(-0.6deg) scale(1.02);
          }
          76% {
            transform: perspective(400px) rotateY(5deg) rotateX(-1.5deg) rotateZ(1.2deg) scale(1.015);
          }
        }

        .mey-sheen {
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          background: radial-gradient(circle at 35% 25%, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 55%);
          pointer-events: none;
          mix-blend-mode: overlay;
        }
      `}</style>

      {/* Outer Glow Halo Ring */}
      <div
        className={`${sizeClasses[size]} rounded-full p-0.5 bg-gradient-to-tr from-purple-400 via-indigo-300 to-amber-300 shadow-md group-hover:scale-105 transition-transform`}
      >
        <div className="mey-3d-avatar-box">
          <div className={`mey-3d-head ${isTalking ? 'mey-talking' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://www.alhijaz-management-system.com/images/mey-avatar.png"
              alt="Asisten Owner AL HIJAZ"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.triedLocal) {
                  target.dataset.triedLocal = '1';
                  target.src = '/mey-avatar.png';
                }
              }}
              className="w-full h-full object-cover rounded-full bg-white shadow-inner block"
              loading="eager"
            />
            {/* Eyelid Overlays (Mata Berkedip Natural) */}
            <span className="mey-eyelid-left" />
            <span className="mey-eyelid-right" />
            {/* 3D Specular Sheen */}
            <span className="mey-sheen" />
          </div>
        </div>
      </div>

      {/* Online Status Pulsing Dot */}
      {showOnlineBadge && (
        <span
          className={`absolute ${badgeSizeClasses[size]} rounded-full bg-emerald-400 border-slate-900 shadow-xs animate-pulse`}
          title="MEY Online & Siap Membantu"
        />
      )}
    </div>
  );
};
