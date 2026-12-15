import { NextResponse } from 'next/server';
import { 
  getChatMessages, 
  addChatMessage, 
  toggleChatMessageReaction,
  updateTeamPresence, 
  getTeamPresence 
} from '@/lib/dbClient';
import { sanitizePayload, checkRateLimit } from '@/lib/security';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const channel = searchParams.get('channel') || 'all';
    const role = searchParams.get('role');
    const employeeName = searchParams.get('employeeName') || undefined;

    // Jika role disertakan, catat heartbeat presence aktif
    let presence = getTeamPresence();
    if (role) {
      presence = updateTeamPresence(role, employeeName);
    }

    const messages = getChatMessages(channel);
    return NextResponse.json({
      success: true,
      messages,
      presence,
      serverTime: Date.now(),
    });
  } catch (error) {
    console.error('Chat API GET error:', error);
    return NextResponse.json({ success: false, message: 'Gagal mengambil chat' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || 'local';
    const rateCheck = checkRateLimit(`chat_${ip}`, 120, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json({ success: false, message: 'Terlalu banyak permintaan chat' }, { status: 429 });
    }

    const rawBody = await request.json();
    const body = sanitizePayload(rawBody);

    // 1. Aksi Reaksi Emoji
    if (body.action === 'reaction') {
      const updated = toggleChatMessageReaction(body.messageId, body.emoji, body.senderName);
      return NextResponse.json({
        success: true,
        message: updated,
      });
    }

    // 2. Aksi Kirim Pesan Baru (Teks, Gambar, Video, Voice Note Audio)
    const newMsg = addChatMessage({
      channel: body.channel || 'all',
      senderRole: body.senderRole,
      senderName: body.senderName,
      clientSenderId: body.clientSenderId,
      text: body.text || '',
      spkMention: body.spkMention,
      timestamp: body.timestamp,
      mediaType: body.mediaType,
      mediaUrl: body.mediaUrl,
      mediaName: body.mediaName,
      createdAt: body.createdAt || Date.now(),
    });

    // Perbarui juga presence pengirim
    if (body.senderRole) {
      updateTeamPresence(body.senderRole, body.senderName);
    }

    // Background Web Push Notification (Muncul di HP meski aplikasi ditutup)
    try {
      const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
      const snippet = body.text || (body.mediaType === 'image' ? '📷 Mengirim foto' : body.mediaType === 'video' ? '🎬 Mengirim video' : '🎤 Pesan suara');
      sendPushNotificationToAll({
        title: `Pesan: ${body.senderName || 'Divisi Workshop'} (${body.senderRole || 'Chat'}) 💬`,
        body: snippet,
        type: 'chat',
        url: '/?openChat=true',
      }).catch(() => {});
    } catch {}

    return NextResponse.json({
      success: true,
      data: newMsg,
    });
  } catch (error) {
    console.error('Chat API POST error:', error);
    return NextResponse.json({ success: false, message: 'Gagal mengirim pesan chat' }, { status: 500 });
  }
}
