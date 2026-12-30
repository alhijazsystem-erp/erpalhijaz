'use server';

import {
  getResellerApplications,
  saveResellerApplication,
  updateResellerApplication,
  getMemberApplications,
  saveMemberApplication,
  updateMemberApplication,
  getOrders,
  getResellerPriceProposals,
  saveResellerPriceProposal,
  updateResellerPriceProposal
} from '@/lib/dbClient';
import { MockOrder } from '@/lib/mockData';
import { hashPassword, isPasswordHashed, verifyPassword } from '@/lib/passwordHash';
import { ROLE_GROUPS } from '@/lib/serverAuth';
import { requireServerActionSession } from '@/lib/serverActionAuth';
import {
  ResellerApplicationData,
  MemberApplicationData,
  ResellerPriceProposal,
  createWhatsAppDirectUrl,
  buildResellerWhatsAppMessage,
  buildMemberWhatsAppMessage,
  buildResellerNegotiationWhatsAppMessage,
  RESELLER_ADMIN_CLEAN_PHONE,
  MEMBER_ADMIN_CLEAN_PHONE
} from '@/lib/memberResellerHelpers';

function sanitizeResellerForClient(app: ResellerApplicationData): ResellerApplicationData {
  return {
    ...app,
    password: '',
  };
}

function sanitizeMemberForClient(app: MemberApplicationData): MemberApplicationData {
  return {
    ...app,
    password: '',
  };
}

// ==========================================
// RESELLER ACTIONS
// ==========================================

export async function getAllResellerApplications(): Promise<ResellerApplicationData[]> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.RESELLER_ADMIN);
    if (auth.error) return [];
    return getResellerApplications().map(sanitizeResellerForClient);
  } catch (error) {
    console.error('[Action getAllResellerApplications] Error:', error);
    return [];
  }
}

export async function approveResellerAction(params: {
  applicationId: string;
  username?: string;
  password?: string;
  interviewNotes?: string;
  tier?: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
}): Promise<{ success: boolean; data?: ResellerApplicationData; waNotifUrl?: string; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.RESELLER_ADMIN);
    if (auth.error) return { success: false, error: auth.error };
    const { applicationId, username, password, interviewNotes, tier } = params;

    const apps = getResellerApplications();
    const existing = apps.find(a => a.id === applicationId);

    const finalUsername = username || existing?.username || existing?.email || existing?.phone || '';
    const trimmedNewPass = (password || '').trim();
    const hasCustomNewPass = Boolean(
      trimmedNewPass &&
      trimmedNewPass !== '••••••••' &&
      trimmedNewPass !== '********' &&
      !isPasswordHashed(trimmedNewPass)
    );

    const passwordToStore = hasCustomNewPass
      ? hashPassword(trimmedNewPass)
      : existing?.password
      ? hashPassword(existing.password)
      : hashPassword('armey2026');

    const passwordDisplayForWa = hasCustomNewPass
      ? trimmedNewPass
      : existing?.password
      ? 'Sesuai password yang Anda daftarkan'
      : 'armey2026';

    const finalTier = tier || existing?.tier || 'SILVER';

    const updated = updateResellerApplication(applicationId, {
      status: 'APPROVED',
      username: finalUsername,
      password: passwordToStore,
      tier: finalTier,
      isOfficialPartner: true,
      partnerCode: existing?.partnerCode || `ARM-MITRA-${String(apps.length + 1).padStart(3, '0')}`,
      interviewNotes,
      approvedAt: new Date().toISOString()
    });

    if (!updated) {
      return { success: false, error: 'Aplikasi reseller tidak ditemukan' };
    }

    const approvalMsg = [
      `*SELAMAT! AKUN MITRA RESELLER AL HIJAZ GARMENT TELAH DISETUJUI (ACC)* 🎉👕`,
      ``,
      `Halo Kak *${updated.fullName}*,`,
      `Kabar gembira! Berkas verifikasi identitas dan formulir pendaftaran reseller Anda telah ditinjau dan *RESMI DISETUJUI / DI-ACC* oleh pihak manajemen AL HIJAZ GARMENT.`,
      ``,
      `🔑 *Kredensial Akses Portal Reseller:*`,
      `• Email Login: *${updated.email || updated.phone}*`,
      `• Password: *${passwordDisplayForWa}*`,
      `• Status Tier: *${finalTier} (Harga Modal Pabrik Terbuka)*`,
      `• Link Akses Portal: https://www.alhijaz-management-system.com/reseller`,
      interviewNotes ? `\n📌 *Catatan / Onboarding:* ${interviewNotes}` : '',
      ``,
      `*Langkah Selanjutnya:*`,
      `1. Kunjungi link portal: https://www.alhijaz-management-system.com/reseller`,
      `2. Masuk menggunakan Email & Password yang Anda daftarkan.`,
      `3. Akses katalog harga modal (HPP), simulasi keuntungan, dan ajukan pesanan SPK langsung ke antrean workshop produksi AL HIJAZ.`,
      ``,
      `Selamat bergabung menjadi mitra resmi AL HIJAZ GARMENT! Mari bertumbuh dan raih omset puluhan juta bersama kami! 🚀🔥`,
      ``,
      `Salam hangat,`,
      `*Divisi Kemitraan & Penjualan*`,
      `*AL HIJAZ GARMENT*`,
      `🌐 www.alhijaz-management-system.com/reseller | CS WA: 0821-2563-3154`
    ].filter(Boolean).join('\n');

    const cleanPhone = (updated.phone || '').replace(/\D/g, '');
    const waNotifUrl = cleanPhone ? createWhatsAppDirectUrl(cleanPhone, approvalMsg) : undefined;

    return {
      success: true,
      data: sanitizeResellerForClient(updated),
      waNotifUrl
    };
  } catch (error: any) {
    console.error('[Action approveResellerAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function rejectResellerAction(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.RESELLER_ADMIN);
    if (auth.error) return { success: false, error: auth.error };
    const updated = updateResellerApplication(id, {
      status: 'REJECTED'
    });
    if (!updated) {
      return { success: false, error: 'Aplikasi reseller tidak ditemukan' };
    }
    return { success: true };
  } catch (error: any) {
    console.error('[Action rejectResellerAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function submitResellerApplicationAction(
  data: Omit<ResellerApplicationData, 'id' | 'status' | 'appliedAt'>
): Promise<{ success: boolean; data?: ResellerApplicationData; waUrl?: string; error?: string }> {
  try {
    const apps = getResellerApplications();
    const partnerCode = `ARM-MITRA-${String(apps.length + 1).padStart(3, '0')}`;
    const newApp: ResellerApplicationData = {
      ...data,
      id: `res-app-${Date.now()}`,
      partnerCode,
      isOfficialPartner: true,
      coordinatesFormatted: data.latitude && data.longitude ? `${data.latitude}, ${data.longitude}` : undefined,
      status: 'PENDING',
      appliedAt: new Date().toISOString()
    };
    const saved = saveResellerApplication(newApp);

    const waMsg = buildResellerWhatsAppMessage(data);
    const waUrl = createWhatsAppDirectUrl(RESELLER_ADMIN_CLEAN_PHONE, waMsg);

    return {
      success: true,
      data: sanitizeResellerForClient(saved),
      waUrl
    };
  } catch (error: any) {
    console.error('[Action submitResellerApplicationAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function authenticateReseller(credentials: {
  username?: string;
  password?: string;
  phone?: string;
}): Promise<{ success: boolean; reseller?: ResellerApplicationData; error?: string }> {
  try {
    const rawUser = (credentials.username || '').trim().toLowerCase();
    const cleanPhone = (credentials.phone || credentials.username || '').replace(/\D/g, '');
    const cleanPass = (credentials.password || '').trim();

    // Akun Demo Bawaan untuk kemudahan pengujian instan
    if (rawUser === 'demo.reseller' || rawUser === 'mitra.armey' || cleanPhone === '081234567890') {
      if (cleanPass && cleanPass !== 'armey2026' && cleanPass !== '123456') {
        return { success: false, error: 'Password akun demo salah. Gunakan: armey2026' };
      }
      const demoReseller: ResellerApplicationData = {
        id: 'res-demo-001',
        fullName: 'Budi Santoso (Mitra Juara)',
        storeName: 'Juara Apparel Store',
        phone: '081234567890',
        instagram: '@juara.apparel',
        email: 'mitra.juara@gmail.com',
        address: 'Jl. Merdeka No. 45, Bandung',
        ktpNumber: '3273010101900001',
        salesExperience: '3 Tahun jualan kaos & jersey komunitas',
        reason: 'Ingin bermitra konveksi tangan pertama dengan sistem produksi estafet cepat',
        salesOption: 'KEDUANYA',
        status: 'APPROVED',
        username: 'mitra.armey',
        password: 'armey2026',
        tier: 'GOLD',
        latitude: -6.917464,
        longitude: 107.619123,
        coordinatesFormatted: '-6.917464, 107.619123',
        gpsAddress: 'Jl. Merdeka No. 45, Babakan Ciamis, Kec. Sumur Bandung, Kota Bandung, Jawa Barat',
        isOfficialPartner: true,
        partnerCode: 'ARM-MITRA-001',
        appliedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
        approvedAt: new Date(Date.now() - 28 * 86400000).toISOString(),
      };
      return { success: true, reseller: sanitizeResellerForClient(demoReseller) };
    }

    const apps = getResellerApplications();
    const found = apps.find(a => {
      const aUser = (a.username || '').trim().toLowerCase();
      const aEmail = (a.email || '').trim().toLowerCase();
      const aPhone = (a.phone || '').replace(/\D/g, '');
      return (rawUser && (aUser === rawUser || aEmail === rawUser || aPhone === rawUser)) ||
             (cleanPhone && (aPhone === cleanPhone || aUser === cleanPhone));
    });

    if (!found) {
      return { success: false, error: 'Akun reseller tidak ditemukan. Pastikan email atau nomor WhatsApp yang Anda masukkan benar.' };
    }

    if (found.status === 'PENDING') {
      return { 
        success: false, 
        error: 'Pendaftaran kemitraan Anda masih PENDING (sedang dalam proses verifikasi identitas oleh Tim AL HIJAZ maksimal 1x24 jam). Akun Anda akan otomatis aktif segera setelah disetujui!' 
      };
    }

    if (found.status === 'REJECTED') {
      return { 
        success: false, 
        error: 'Mohon maaf, permohonan kemitraan reseller belum dapat disetujui oleh tim manajemen AL HIJAZ GARMENT.' 
      };
    }

    const storedPass = (found.password || 'armey2026').trim();
    const { valid, needsRehash } = verifyPassword(cleanPass, storedPass);
    if (!cleanPass || !valid) {
      return { success: false, error: 'Password yang Anda masukkan salah.' };
    }

    if (needsRehash) {
      updateResellerApplication(found.id, { password: hashPassword(cleanPass) });
    }

    return { success: true, reseller: sanitizeResellerForClient(found) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getResellerOrdersAction(params: {
  resellerId?: string;
  resellerPhone?: string;
  resellerName?: string;
  storeName?: string;
}): Promise<MockOrder[]> {
  try {
    const orders = getOrders();
    const cleanPhone = (params.resellerPhone || '').replace(/\D/g, '');
    const cleanName = (params.resellerName || '').trim().toLowerCase();
    const cleanStore = (params.storeName || '').trim().toLowerCase();
    const rId = params.resellerId || '';

    return orders.filter(o => {
      if (rId && o.resellerId === rId) return true;
      if (cleanPhone && (
        (o.resellerPhone && o.resellerPhone.replace(/\D/g, '') === cleanPhone) ||
        (o.customerPhone && o.customerPhone.replace(/\D/g, '') === cleanPhone && o.isResellerOrder)
      )) return true;
      if (cleanName && o.resellerName?.trim().toLowerCase() === cleanName) return true;
      if (cleanStore && (
        (o.dropshipSenderName && o.dropshipSenderName.trim().toLowerCase() === cleanStore) ||
        (o.organization && o.organization.trim().toLowerCase() === cleanStore) ||
        (o.resellerStoreName && o.resellerStoreName.trim().toLowerCase() === cleanStore)
      )) return true;
      return false;
    });
  } catch (error) {
    console.error('[Action getResellerOrdersAction] Error:', error);
    return [];
  }
}

// ==========================================
// VIP MEMBER ACTIONS
// ==========================================

export async function getAllMemberApplications(): Promise<MemberApplicationData[]> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.RESELLER_ADMIN);
    if (auth.error) return [];
    return getMemberApplications().map(sanitizeMemberForClient);
  } catch (error) {
    console.error('[Action getAllMemberApplications] Error:', error);
    return [];
  }
}

export async function approveMemberAction(params: {
  applicationId: string;
  username?: string;
  password?: string;
  memberCardNumber?: string;
}): Promise<{ success: boolean; data?: MemberApplicationData; waNotifUrl?: string; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.ADMIN_OWNER);
    if (auth.error) return { success: false, error: auth.error };
    const { applicationId, username, password, memberCardNumber } = params;
    const apps = getMemberApplications();
    const existing = apps.find(a => a.id === applicationId);
    const trimmedNewPass = (password || '').trim();
    const hasCustomNewPass = Boolean(
      trimmedNewPass &&
      trimmedNewPass !== '••••••••' &&
      trimmedNewPass !== '********' &&
      !isPasswordHashed(trimmedNewPass)
    );

    const passwordToStore = hasCustomNewPass
      ? hashPassword(trimmedNewPass)
      : existing?.password
      ? hashPassword(existing.password)
      : hashPassword('vip2026');

    const passwordDisplayForWa = hasCustomNewPass
      ? trimmedNewPass
      : existing?.password
      ? 'Sesuai password yang Anda daftarkan'
      : 'vip2026';

    const updated = updateMemberApplication(applicationId, {
      status: 'APPROVED',
      username,
      password: passwordToStore,
      memberCardNumber,
      approvedAt: new Date().toISOString()
    });

    if (!updated) {
      return { success: false, error: 'Aplikasi member tidak ditemukan' };
    }

    const memberMsg = [
      `*SELAMAT! KARTU MEMBER VIP AL HIJAZ GARMENT RESMI AKTIF* 👑`,
      ``,
      `Halo Kak *${updated.fullName}*,`,
      `Pengajuan Member VIP resmi AL HIJAZ GARMENT Anda telah disetujui oleh Direksi.`,
      ``,
      `💳 *Kartu Member Digital:* ${memberCardNumber || 'AL HIJAZ-VIP-ONLINE'}`,
      `👤 *Username Akun VIP:* ${username || updated.phone}`,
      `🔑 *Password:* ${passwordDisplayForWa}`,
      ``,
      `*Keistimewaan Member VIP AL HIJAZ GARMENT:*`,
      `✓ Diskon khusus repeat order seragam & apparel`,
      `✓ Jalur cepat antrean sampling & approval desain prioritas`,
      `✓ Layanan konsultasi bahan kain langsung dengan Head Production`,
      ``,
      `Terima kasih telah mempercayakan produksi apparel Anda kepada AL HIJAZ GARMENT! ✨👕`,
      ``,
      `*Direksi AL HIJAZ GARMENT Estafet ERP*`
    ].join('\n');

    const cleanPhone = (updated.phone || '').replace(/\D/g, '');
    const waNotifUrl = cleanPhone ? createWhatsAppDirectUrl(cleanPhone, memberMsg) : undefined;

    return {
      success: true,
      data: sanitizeMemberForClient(updated),
      waNotifUrl
    };
  } catch (error: any) {
    console.error('[Action approveMemberAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function rejectMemberAction(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.ADMIN_OWNER);
    if (auth.error) return { success: false, error: auth.error };
    const updated = updateMemberApplication(id, {
      status: 'REJECTED'
    });
    if (!updated) {
      return { success: false, error: 'Aplikasi member tidak ditemukan' };
    }
    return { success: true };
  } catch (error: any) {
    console.error('[Action rejectMemberAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function submitMemberApplicationAction(
  data: Omit<MemberApplicationData, 'id' | 'status' | 'appliedAt'>
): Promise<{ success: boolean; data?: MemberApplicationData; waUrl?: string; error?: string }> {
  try {
    const newApp: MemberApplicationData = {
      ...data,
      id: `mem-app-${Date.now()}`,
      status: 'PENDING',
      appliedAt: new Date().toISOString()
    };
    const saved = saveMemberApplication(newApp);

    const waMsg = buildMemberWhatsAppMessage(data);
    const waUrl = createWhatsAppDirectUrl(MEMBER_ADMIN_CLEAN_PHONE, waMsg);

    return {
      success: true,
      data: sanitizeMemberForClient(saved),
      waUrl
    };
  } catch (error: any) {
    console.error('[Action submitMemberApplicationAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function authenticateMember(credentials: {
  username?: string;
  password?: string;
  phone?: string;
}): Promise<{ success: boolean; member?: MemberApplicationData; error?: string }> {
  try {
    const apps = getMemberApplications();
    const found = apps.find(a => 
      (credentials.username && a.username?.toLowerCase() === credentials.username.toLowerCase()) ||
      (credentials.phone && a.phone.replace(/\D/g, '') === credentials.phone.replace(/\D/g, ''))
    );

    if (!found) {
      return { success: false, error: 'Akun VIP Member tidak ditemukan.' };
    }

    if (found.password) {
      const cleanPass = (credentials.password || '').trim();
      const { valid, needsRehash } = verifyPassword(cleanPass, found.password);
      if (!cleanPass || !valid) {
        return { success: false, error: 'Password yang Anda masukkan salah.' };
      }
      if (needsRehash) {
        updateMemberApplication(found.id, { password: hashPassword(cleanPass) });
      }
    }

    return { success: true, member: sanitizeMemberForClient(found) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteResellerApplicationAction(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.ADMIN_OWNER);
    if (auth.error) return { success: false, error: auth.error };
    const { deleteResellerApplication } = await import('@/lib/dbClient');
    deleteResellerApplication(id);
    return { success: true };
  } catch (error: any) {
    console.error('[Action deleteResellerApplicationAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteMemberApplicationAction(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.ADMIN_OWNER);
    if (auth.error) return { success: false, error: auth.error };
    const { deleteMemberApplication } = await import('@/lib/dbClient');
    deleteMemberApplication(id);
    return { success: true };
  } catch (error: any) {
    console.error('[Action deleteMemberApplicationAction] Error:', error);
    return { success: false, error: error.message };
  }
}

// ==========================================
// RESELLER SPECIAL PRICE PROPOSALS / NEGO
// ==========================================

export async function getResellerPriceProposalsAction(resellerId?: string): Promise<ResellerPriceProposal[]> {
  try {
    return getResellerPriceProposals(resellerId);
  } catch (error) {
    console.error('[Action getResellerPriceProposalsAction] Error:', error);
    return [];
  }
}

export async function submitResellerPriceProposalAction(
  data: Omit<ResellerPriceProposal, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<{ success: boolean; data?: ResellerPriceProposal; waUrl?: string; error?: string }> {
  try {
    const proposals = getResellerPriceProposals();
    const dateCode = new Date().toISOString().slice(2, 7).replace('-', '');
    const proposalId = `PROP-${dateCode}-${String(proposals.length + 1).padStart(3, '0')}`;

    const newProposal: ResellerPriceProposal = {
      ...data,
      id: proposalId,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    saveResellerPriceProposal(newProposal);

    const waMsg = buildResellerNegotiationWhatsAppMessage({
      proposalId,
      resellerName: data.resellerName,
      storeName: data.resellerStoreName,
      resellerPhone: data.resellerPhone,
      productName: data.productName,
      fabricName: data.fabricName,
      sleeveType: data.sleeveType,
      applicationName: data.applicationName,
      qty: data.qty,
      clientTargetBudgetPerPcs: data.clientTargetBudgetPerPcs,
      currentResellerCostPerPcs: data.currentResellerCostPerPcs,
      projectCategory: data.projectCategory,
      clientName: data.clientName,
      photoUrl: data.photoUrl,
      notes: data.notes
    });

    const waUrl = createWhatsAppDirectUrl(RESELLER_ADMIN_CLEAN_PHONE, waMsg);

    return {
      success: true,
      data: newProposal,
      waUrl
    };
  } catch (error: any) {
    console.error('[Action submitResellerPriceProposalAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function reviewResellerPriceProposalAction(params: {
  id: string;
  status: 'APPROVED' | 'COUNTER_OFFER' | 'REJECTED';
  adminOfferPricePerPcs?: number;
  adminNotes?: string;
}): Promise<{ success: boolean; data?: ResellerPriceProposal; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.RESELLER_ADMIN);
    if (auth.error) return { success: false, error: auth.error };
    const updated = updateResellerPriceProposal(params.id, {
      status: params.status,
      adminOfferPricePerPcs: params.adminOfferPricePerPcs,
      adminNotes: params.adminNotes
    });
    if (!updated) {
      return { success: false, error: 'Pengajuan harga tidak ditemukan' };
    }
    return { success: true, data: updated };
  } catch (error: any) {
    console.error('[Action reviewResellerPriceProposalAction] Error:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteResellerPriceProposalAction(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.ADMIN_OWNER);
    if (auth.error) return { success: false, error: auth.error };
    const { deleteResellerPriceProposal } = await import('@/lib/dbClient');
    deleteResellerPriceProposal(id);
    return { success: true };
  } catch (error: any) {
    console.error('[Action deleteResellerPriceProposalAction] Error:', error);
    return { success: false, error: error.message };
  }
}
