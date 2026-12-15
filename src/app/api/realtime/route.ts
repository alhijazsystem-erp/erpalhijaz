import { registerRealtimeClient } from '@/lib/realtimeHub';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  let unregister: (() => void) | null = null;
  let heartbeatTimer: NodeJS.Timeout | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      unregister = registerRealtimeClient(controller);

      // Heartbeat ping setiap 25 detik agar koneksi tetap hidup dan tidak diputus oleh proxy seluler / Nginx
      heartbeatTimer = setInterval(() => {
        try {
          const ping = `: ping ${Date.now()}\n\n`;
          controller.enqueue(new TextEncoder().encode(ping));
        } catch (err) {
          if (heartbeatTimer) clearInterval(heartbeatTimer);
          if (unregister) unregister();
        }
      }, 25000);
    },
    cancel() {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (unregister) unregister();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform, no-store, must-revalidate',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Sangat penting agar Nginx di VPS langsung meneruskan stream tanpa buffering
      'Access-Control-Allow-Origin': '*',
    },
  });
}
