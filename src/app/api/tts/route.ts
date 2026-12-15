import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function splitIntoChunks(text: string, maxLen: number = 180): string[] {
  const sentences = text.split(/(?<=[.!?,\n])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if ((current + ' ' + sentence).trim().length <= maxLen) {
      current = (current + ' ' + sentence).trim();
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxLen) {
        current = sentence;
      } else {
        // Potong kata demi kata jika satu kalimat lebih panjang dari maxLen
        const words = sentence.split(/\s+/);
        let sub = '';
        for (const w of words) {
          if ((sub + ' ' + w).trim().length <= maxLen) {
            sub = (sub + ' ' + w).trim();
          } else {
            if (sub) chunks.push(sub);
            sub = w;
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.filter((c) => c.trim().length > 0);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawText = searchParams.get('text');

    if (!rawText || !rawText.trim()) {
      return new NextResponse('Text is required', { status: 400 });
    }

    const cleanText = rawText.trim();
    const chunks = splitIntoChunks(cleanText, 180);

    if (chunks.length === 0) {
      return new NextResponse(null, { status: 204 });
    }

    const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

    const buffers: Buffer[] = [];
    for (const chunk of chunks) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=id&client=tw-ob`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': userAgent,
          'Accept': 'audio/mpeg, audio/*',
        },
      });

      if (!res.ok) {
        throw new Error(`Google TTS error: ${res.status}`);
      }

      const ab = await res.arrayBuffer();
      buffers.push(Buffer.from(ab));
    }

    const finalBuffer = Buffer.concat(buffers);

    return new NextResponse(finalBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(finalBuffer.length),
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error: any) {
    console.error('TTS Route Error:', error?.message || error);
    // Return 502 Bad Gateway agar client langsung fallback ke client-side Web Speech API
    return new NextResponse('TTS service temporarily unavailable', { status: 502 });
  }
}
