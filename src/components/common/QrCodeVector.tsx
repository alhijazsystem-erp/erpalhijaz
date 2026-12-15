'use client';

import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrCodeVectorProps {
  value: string;
  size?: number;
  className?: string;
  margin?: number;
}

export const QrCodeVector: React.FC<QrCodeVectorProps> = ({
  value,
  size = 76,
  className = '',
  margin = 3,
}) => {
  const { pathData, matrixSize } = useMemo(() => {
    try {
      const text = value || 'AL HIJAZ-SPK';
      const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
      const modSize = qr.modules.size;
      const data = qr.modules.data;
      let d = '';
      for (let r = 0; r < modSize; r++) {
        for (let c = 0; c < modSize; c++) {
          if (data[r * modSize + c]) {
            d += `M${c + margin},${r + margin}h1v1h-1z `;
          }
        }
      }
      return { pathData: d, matrixSize: modSize + margin * 2 };
    } catch {
      return { pathData: '', matrixSize: 25 };
    }
  }, [value, margin]);

  if (!pathData) return null;

  return (
    <svg
      viewBox={`0 0 ${matrixSize} ${matrixSize}`}
      width={size}
      height={size}
      className={className}
      shapeRendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width={matrixSize} height={matrixSize} fill="#ffffff" />
      <path d={pathData} fill="#09090b" />
    </svg>
  );
};
