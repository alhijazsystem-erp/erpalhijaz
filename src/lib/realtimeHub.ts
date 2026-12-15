// src/lib/realtimeHub.ts
// Hub Komunikasi Real-Time Server-Sent Events (SSE) AL HIJAZ GARMENT ERP
// Memungkinkan server mengirimkan sinyal pembaruan instan (<100ms) ke semua perangkat

type ClientController = ReadableStreamDefaultController<Uint8Array>;

interface RealtimeHubState {
  clients: Set<ClientController>;
}

declare global {
  var __armeyRealtimeHub: RealtimeHubState | undefined;
}

if (!globalThis.__armeyRealtimeHub) {
  globalThis.__armeyRealtimeHub = {
    clients: new Set<ClientController>(),
  };
}

const hubState = globalThis.__armeyRealtimeHub;

/**
 * Mendaftarkan klien browser/HP yang baru membuka koneksi SSE
 */
export function registerRealtimeClient(controller: ClientController): () => void {
  hubState.clients.add(controller);

  // Kirim sinyal selamat datang & status handshake
  const welcomePayload = `data: ${JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() })}\n\n`;
  try {
    controller.enqueue(new TextEncoder().encode(welcomePayload));
  } catch (err) {
    hubState.clients.delete(controller);
  }

  return () => {
    hubState.clients.delete(controller);
  };
}

/**
 * Menyiarkan (Broadcast) pembaruan data ke SELURUH klien (Laptop, HP, Tablet) yang sedang online
 */
export function broadcastRealtimeUpdate(payload: {
  type: string;
  version?: number;
  entity?: string;
  id?: string;
  timestamp?: number;
  [key: string]: any;
}): void {
  if (hubState.clients.size === 0) return;

  const eventData = `data: ${JSON.stringify({
    timestamp: Date.now(),
    ...payload,
  })}\n\n`;
  const encoded = new TextEncoder().encode(eventData);

  const deadControllers: ClientController[] = [];

  hubState.clients.forEach((controller) => {
    try {
      controller.enqueue(encoded);
    } catch (err) {
      deadControllers.push(controller);
    }
  });

  deadControllers.forEach((dead) => {
    hubState.clients.delete(dead);
  });
}

/**
 * Mengetahui jumlah perangkat yang sedang aktif terhubung secara realtime
 */
export function getActiveRealtimeClientsCount(): number {
  return hubState.clients.size;
}
