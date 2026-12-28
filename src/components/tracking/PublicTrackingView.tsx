'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Footer } from '@/components/layout/Footer';
import { 
  CheckCircle2, 
  Clock, 
  Scissors, 
  Paintbrush, 
  Shirt, 
  PackageCheck, 
  Truck, 
  Sparkles, 
  ThumbsUp, 
  MessageSquare, 
  ChevronRight, 
  ShieldCheck, 
  FileDown, 
  Camera, 
  Maximize2, 
  X, 
  Phone, 
  Globe, 
  MapPin, 
  Search, 
  Check, 
  AlertCircle,
  Navigation,
  ExternalLink,
  Rotate3d,
  FileText,
  Download,
  Printer,
  AlertTriangle,
  Send,
  Sun,
  Moon,
  Palette,
  Receipt,
  Copy,
  CreditCard,
  Upload,
  Calendar,
  Layers
} from 'lucide-react';
import { initialOrders, MockOrder } from '@/lib/mockData';
import { formatRupiah, formatDateIndo } from '@/lib/utils';
import { createWhatsAppDirectLink } from '@/lib/whatsapp';
import { WorkflowStage, ProductionPhotoProof } from '@/lib/types';
import { fetchOrderForTracking, updateSpkApproval } from '@/actions/orders';
import dynamic from 'next/dynamic';
import { 
  resolveAllOrderPhotos, 
  formatTrackingDisplayTimestamp, 
  resolveStageTimestampsWithPhotos,
  mergeOrderPhotoProofs
} from '@/lib/trackingPhotoUtils';
import { compressImageClient } from '@/lib/imageCompression';
import { playFinanceSuccessSound } from '@/lib/audioNotifications';

import { SpkPrintModal } from '@/components/orders/SpkPrintModal';
import { TrackingPhotoUploadModal } from './TrackingPhotoUploadModal';
import { QuotationPrintModal } from '@/components/orders/QuotationPrintModal';
import { ImageLightboxModal, LightboxPhoto } from '@/components/common/ImageLightboxModal';

interface PublicTrackingViewProps {
  targetOrderId?: string;
  initialOrder?: MockOrder | null;
  isEmbeddedModal?: boolean;
  onCloseModal?: () => void;
}

const RELAY_STAGE_ORDER_MAP: Record<string, number> = {
  WAITING_DP: 0,
  WAITING_DESIGN: 1,
  WAITING_APPROVAL: 1,
  WAITING_PURCHASING: 2,
  CUTTING: 3,
  APPLICATION: 4,
  SEWING: 5,
  QC_PACKING: 6,
  WAITING_FINAL_PAYMENT: 7,
  WAITING_SHIPPING: 8,
  COMPLETED: 9,
};

export const PublicTrackingView: React.FC<PublicTrackingViewProps> = ({
  targetOrderId,
  initialOrder,
  isEmbeddedModal,
  onCloseModal,
}) => {
  // Helper: Ambil local overrides (foto estafet realtime, kendala produksi, persetujuan desain, dll)
  const getLocalOverrides = (orderId?: string, spkNumber?: string): Partial<MockOrder> => {
    if (typeof window === 'undefined') return {};
    try {
      const overridesRaw = localStorage.getItem('armey_orders_status_override');
      const overrides: Record<string, Partial<MockOrder>> = overridesRaw ? JSON.parse(overridesRaw) : {};
      const byId = (orderId && overrides[orderId]) || {};
      const bySpk = (spkNumber && overrides[spkNumber]) || {};
      const combinedPhotos = mergeOrderPhotoProofs(
        byId.progressPhotos,
        byId.productionPhotos,
        bySpk.progressPhotos,
        bySpk.productionPhotos,
        byId.deletedPhotoUrls,
        bySpk.deletedPhotoUrls
      );
      return {
        ...bySpk,
        ...byId,
        ...(combinedPhotos.length > 0 ? { progressPhotos: combinedPhotos, productionPhotos: combinedPhotos } : {})
      };
    } catch {
      return {};
    }
  };

  // Helper: Cari pesanan di localStorage & initialOrders secara sinkron
  const findLocalOrder = (queryText?: string): MockOrder | null => {
    if (!queryText) return null;
    const clean = queryText.trim().toLowerCase();
    const cleanNorm = clean.replace(/[^a-z0-9]/g, '');
    const cleanDigits = clean.replace(/\D/g, '');

    // Jika order ada di daftar hitam terhapus, tolak pencarian
    if (typeof window !== 'undefined') {
      try {
        const deletedRaw = localStorage.getItem('armey_deleted_order_ids');
        if (deletedRaw) {
          const deletedList: string[] = JSON.parse(deletedRaw);
          const delSet = new Set(deletedList.map((s) => s.toLowerCase().trim()));
          if (delSet.has(clean) || delSet.has(cleanNorm)) {
            return null;
          }
        }
      } catch {}
    }

    const isMatch = (o: MockOrder) => {
      const spkNorm = (o.spkNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const quotNorm = (o.quotationNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const idNorm = (o.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');

      return (
        o.id.toLowerCase() === clean ||
        idNorm === cleanNorm ||
        o.spkNumber.toLowerCase() === clean ||
        spkNorm === cleanNorm ||
        (cleanNorm.length >= 2 && spkNorm.endsWith(cleanNorm)) ||
        o.quotationNumber?.toLowerCase() === clean ||
        quotNorm === cleanNorm ||
        (cleanNorm.length >= 2 && quotNorm.endsWith(cleanNorm)) ||
        o.customerName?.toLowerCase().includes(clean) ||
        (cleanDigits.length >= 4 && o.customerPhone?.replace(/\D/g, '').includes(cleanDigits))
      );
    };

    // 1. Cek armey_client_submitted_orders di localStorage
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_client_submitted_orders');
        if (stored) {
          const clientOrders: MockOrder[] = JSON.parse(stored);
          const match = clientOrders.find(isMatch);
          if (match) {
            const ov = getLocalOverrides(match.id, match.spkNumber);
            return {
              ...match,
              ...ov,
              stageTimestamps: ov.stageTimestamps || match.stageTimestamps || {},
            };
          }
        }
      } catch (err) {
        console.warn('Error reading armey_client_submitted_orders:', err);
      }
    }

    // 2. Cek initialOrders mockData
    const initialMatch = initialOrders.find(isMatch);
    if (initialMatch) {
      const ov = getLocalOverrides(initialMatch.id, initialMatch.spkNumber);
      return {
        ...initialMatch,
        ...ov,
        stageTimestamps: ov.stageTimestamps || initialMatch.stageTimestamps || {},
      };
    }

    return null;
  };

  const initialLocal = initialOrder || (targetOrderId ? findLocalOrder(targetOrderId) : null);
  const [order, setOrder] = useState<MockOrder | null>(initialLocal);
  const [isLoading, setIsLoading] = useState<boolean>(!initialLocal && !!targetOrderId);
  const [isNotFound, setIsNotFound] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isApproved, setIsApproved] = useState(order ? order.designStatus === 'APPROVED' : false);
  const [revisionFeedback, setRevisionFeedback] = useState('');
  const [showRevisionBox, setShowRevisionBox] = useState(false);
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');

  // Load preferensi tema (Default: Clean White Mode)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('armey_tracking_theme');
        if (saved === 'dark' || saved === 'light') {
          setThemeMode(saved);
        } else {
          setThemeMode('light'); // Clean White Fresh sebagai default bawaan!
        }
      } catch {}
    }
  }, []);

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('armey_tracking_theme', next);
        } catch {}
      }
      return next;
    });
  };

  const isDark = themeMode === 'dark';

  const [customerViewMode, setCustomerViewMode] = useState<'3D' | '2D'>('3D');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [activeSinglePhoto, setActiveSinglePhoto] = useState<LightboxPhoto | null>(null);
  const [activeTrackingItemIndex, setActiveTrackingItemIndex] = useState(0);

  // State untuk melacak foto yang gagal dimuat (404 / rusak) agar tidak merusak tampilan konsumen
  const [failedPhotoUrls, setFailedPhotoUrls] = useState<Set<string>>(new Set());

  const handlePhotoError = useCallback((url?: string) => {
    if (!url) return;
    const clean = url.trim().toLowerCase();
    setFailedPhotoUrls((prev) => {
      if (prev.has(clean)) return prev;
      const next = new Set(prev);
      next.add(clean);
      return next;
    });
  }, []);

  // Pembersihan otomatis sisa-sisa foto fake / 404 pada localStorage client
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const ovRaw = localStorage.getItem('armey_orders_status_override');
        if (ovRaw) {
          const ov = JSON.parse(ovRaw);
          let modified = false;
          const KNOWN_BROKEN = [
            '/uploads/proofs/proofs_1791619676501_1000166709_ihye93.jpg',
            '/uploads/proofs/proofs_1791898654928_img-20261013-wa0006_swv77a.jpg',
            '/uploads/proofs/proofs_1792571825338_image_fbkqrl.jpg',
            '/uploads/proofs/proofs_1791620401778_whatsapp_image_2026-10-10_at_1_ek7jmk.jpg',
            '/uploads/proofs/proofs_1792814109108_1000170343_39wn1w.jpg',
          ];
          Object.keys(ov).forEach((k) => {
            const entry = ov[k];
            const isNonJerseyOrExpand = k.includes('038') || k.toLowerCase().includes('expand') || k === 'ord-1793680422167' || k.includes('KZ44');
            const isAlfiOrder = k.includes('016') || k.toLowerCase().includes('alfi') || k === 'ord-1792115432345';
            ['progressPhotos', 'productionPhotos'].forEach((photoProp) => {
              if (entry && Array.isArray(entry[photoProp])) {
                const origLen = entry[photoProp].length;
                entry[photoProp] = entry[photoProp].filter((p: any) => {
                  const u = (p.photoUrl || p.url || '').toLowerCase();
                  const id = (p.id || '').toLowerCase();
                  if (id.startsWith('sop-') || id.startsWith('proof-auto-')) return false;
                  if (u.includes('images.unsplash.com')) return false;
                  if (KNOWN_BROKEN.includes(u)) return false;
                  if (isNonJerseyOrExpand && (
                    u.includes('1794562477173') || u.includes('n01izu') ||
                    u.includes('1794562520446') || u.includes('ql6r4h')
                  )) return false;
                  if (isAlfiOrder && (
                    u.includes('img_0978') || u.includes('img_0985') ||
                    u.includes('img_0955') || u.includes('img_0995')
                  )) return false;
                  return true;
                });
                if (entry[photoProp].length !== origLen) {
                  modified = true;
                }
              }
            });
          });
          if (modified) {
            localStorage.setItem('armey_orders_status_override', JSON.stringify(ov));
          }
        }
      } catch {}
    }
  }, []);

  // State Kontrol Modal Preview & ACC SPK Resmi
  const [isSpkModalOpen, setIsSpkModalOpen] = useState(false);
  const [autoTriggerSpkPrint, setAutoTriggerSpkPrint] = useState(false);
  const [isSpkRevisionOpen, setIsSpkRevisionOpen] = useState(false);
  const [spkRevisionText, setSpkRevisionText] = useState('');
  const [isSubmittingSpkAction, setIsSubmittingSpkAction] = useState(false);

  // State Verifikasi Nomor WhatsApp Konsumen untuk ACC Resmi
  const [isPhoneVerifyModalOpen, setIsPhoneVerifyModalOpen] = useState(false);
  const [verifyPhoneInput, setVerifyPhoneInput] = useState('');
  const [verifyPhoneError, setVerifyPhoneError] = useState('');
  const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);

  // State Pembayaran & Pelunasan Konsumen (AI OCR Auto-Detect Multi-Bank)
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [payProofImage, setPayProofImage] = useState('');
  const [payAmountInput, setPayAmountInput] = useState<number>(0);
  const [scannedProofAmount, setScannedProofAmount] = useState<number | null>(null);
  const [scannedBankName, setScannedBankName] = useState<string>('');
  const [isProofExactMatch, setIsProofExactMatch] = useState<boolean>(false);
  const [proofWarning, setProofWarning] = useState<string | null>(null);
  const [proofValidationError, setProofValidationError] = useState<string | null>(null);
  const [isScanningProof, setIsScanningProof] = useState(false);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [paymentSuccessFeedback, setPaymentSuccessFeedback] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);

  // State Modal Unggah Foto Dokumentasi Langsung (Staff & Admin)
  const [isPhotoUploadModalOpen, setIsPhotoUploadModalOpen] = useState(false);
  const [photoUploadModalStage, setPhotoUploadModalStage] = useState<WorkflowStage>('CUTTING');

  const handlePhotoUploaded = (newPhoto: ProductionPhotoProof) => {
    if (order) {
      const existing = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
      const updated = [...existing.filter(p => p.id !== newPhoto.id), newPhoto];
      const updatedOrder = {
        ...order,
        progressPhotos: updated,
        productionPhotos: updated,
      };
      setOrder(updatedOrder);

      try {
        const raw = localStorage.getItem('armey_orders_status_override') || '{}';
        const ov = JSON.parse(raw);
        const key = order.id || order.spkNumber;
        if (key) {
          if (!ov[key]) ov[key] = {};
          ov[key].progressPhotos = updated;
          ov[key].productionPhotos = updated;
          localStorage.setItem('armey_orders_status_override', JSON.stringify(ov));
        }
      } catch {}
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('action') === 'pay') {
          setTimeout(() => {
            const el = document.getElementById('payment-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 600);
        }
        if (urlParams.get('view') === 'invoice') {
          setIsInvoiceModalOpen(true);
        }
      } catch {}
    }
  }, []);

  // Handler: Pilih / Foto Struk Pembayaran Pelunasan & AI Scan
  const handleProofFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsScanningProof(true);
    setPaymentSuccessFeedback(null);
    setProofValidationError(null);
    setProofWarning(null);
    setScannedProofAmount(null);
    setScannedBankName('');
    setIsProofExactMatch(false);

    const remaining = order?.remainingAmount !== undefined
      ? order.remainingAmount
      : Math.max(0, (order?.totalPrice || 0) - (order?.dpAmount || 0));

    // Selalu inisialisasi input nominal ke sisa tagihan pesanan
    setPayAmountInput(remaining);

    try {
      const compressed = await compressImageClient(file, 1400, 1400, 0.85);
      setPayProofImage(compressed);

      // Panggil AI OCR /api/ai/scan-receipt dengan mode payment_proof & expectedAmount
      try {
        const res = await fetch('/api/ai/scan-receipt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            image: compressed, 
            mode: 'payment_proof',
            expectedAmount: remaining 
          }),
        });
        const json = await res.json().catch(() => ({}));

        const detectedAmount = Number(json?.data?.amount || json?.data?.totalAmount || 0);
        const detectedBank = json?.data?.bankName || '';
        if (detectedBank) setScannedBankName(detectedBank);

        if (res.ok && json?.success && detectedAmount > 0) {
          setScannedProofAmount(detectedAmount);

          if (detectedAmount === remaining) {
            setIsProofExactMatch(true);
            setPayAmountInput(detectedAmount);
            setProofWarning(null);
            setProofValidationError(null);
          } else {
            setIsProofExactMatch(false);
            setPayAmountInput(remaining);
            setProofWarning(
              `AI mendeteksi nominal struk Rp ${detectedAmount.toLocaleString('id-ID')}. Jika struk transfer Anda sudah sesuai dengan sisa tagihan (Rp ${remaining.toLocaleString('id-ID')}), Anda dapat langsung mengonfirmasi pembayaran di bawah ini.`
            );
            setProofValidationError(null);
          }
        } else {
          setScannedProofAmount(null);
          setIsProofExactMatch(false);
          setPayAmountInput(remaining);
          setProofWarning(
            'Sistem belum dapat membaca nominal secara otomatis karena format atau pencahayaan foto. Bukti struk Anda tetap valid dan Anda dapat langsung mengirim konfirmasi pelunasan.'
          );
          setProofValidationError(null);
        }
      } catch (aiErr: any) {
        setScannedProofAmount(null);
        setIsProofExactMatch(false);
        setPayAmountInput(remaining);
        setProofWarning(
          'Pemindaian otomatis sedang sibuk. Bukti pembayaran Anda tetap terlampir dan dapat langsung dikonfirmasi.'
        );
        setProofValidationError(null);
      }
    } catch (err) {
      console.error('[Tracking Payment] Gagal kompres bukti transfer:', err);
      setProofValidationError('Gagal memproses file gambar. Silakan gunakan format JPG, PNG, atau WEBP.');
    } finally {
      setIsScanningProof(false);
      e.target.value = '';
    }
  };

  // Handler: Kirim Bukti Pembayaran Pelunasan & Auto-Update ke WAITING_SHIPPING
  const handleSubmitPaymentProof = async () => {
    const remaining = order?.remainingAmount !== undefined
      ? order.remainingAmount
      : Math.max(0, (order?.totalPrice || 0) - (order?.dpAmount || 0));

    const finalAmount = payAmountInput > 0 ? payAmountInput : remaining;

    if (!order || !payProofImage || finalAmount <= 0) {
      return;
    }
    setIsSubmittingPayment(true);
    setPaymentSuccessFeedback(null);
    setProofValidationError(null);
    try {
      const isAutoVerified = isProofExactMatch && scannedProofAmount === remaining;
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentType: 'PELUNASAN',
          amount: finalAmount,
          method: scannedBankName || 'BCA',
          proofUrl: payProofImage,
          notes: isAutoVerified
            ? `Pelunasan via Live Tracking Konsumen (Auto-Verified OCR ${scannedBankName || 'Bank'})`
            : `Pelunasan via Live Tracking Konsumen (${scannedProofAmount ? `OCR terbaca Rp ${scannedProofAmount.toLocaleString('id-ID')}` : 'Manual Verification'})`,
          operatorName: `Konsumen (${order.customerName})`,
          userRole: 'customer',
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        playFinanceSuccessSound('INCOME');
        setPaymentSuccessFeedback(
          `Pembayaran pelunasan sebesar ${formatRupiah(finalAmount)} berhasil dikonfirmasi dan bukti transfer tersimpan. Pesanan Anda kini otomatis diteruskan ke antrean Tim Shipping untuk pengemasan dan penyerahan ke ekspedisi.`
        );

        const updatedOrder: MockOrder = {
          ...order,
          paymentStatus: 'PAID',
          remainingAmount: 0,
          productionStatus: 'WAITING_SHIPPING',
          paymentProofUrl: payProofImage,
        };
        setOrder(updatedOrder);

        // Simpan ke local overrides
        if (typeof window !== 'undefined') {
          try {
            const overridesRaw = localStorage.getItem('armey_orders_status_override') || '{}';
            const overrides = JSON.parse(overridesRaw);
            overrides[order.id] = {
              ...(overrides[order.id] || {}),
              paymentStatus: 'PAID',
              remainingAmount: 0,
              productionStatus: 'WAITING_SHIPPING',
              paymentProofUrl: payProofImage,
            };
            if (order.spkNumber) overrides[order.spkNumber] = overrides[order.id];
            localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));
            window.dispatchEvent(new Event('storage'));
            window.dispatchEvent(new Event('armey_order_updated'));
          } catch {}
        }
      } else {
        setProofValidationError(json?.message || 'Gagal menyimpan konfirmasi pembayaran pelunasan.');
      }
    } catch (err: any) {
      console.error('Error submitting payment proof:', err);
      setProofValidationError('Terjadi kesalahan jaringan saat mengirim konfirmasi pembayaran.');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // Helper fungsi untuk memuat data pesanan (DB + Local)
  const loadOrder = async (queryText: string, updateUrl = false): Promise<MockOrder | null> => {
    const trimmed = (queryText || '').trim();
    if (!trimmed) return null;

    // Fast check: Cek di local / override terlebih dahulu
    const local = findLocalOrder(trimmed);
    if (local) {
      setOrder(local);
      setIsApproved(local.designStatus === 'APPROVED');
      setIsNotFound(false);
      setIsLoading(false);
      if (updateUrl && typeof window !== 'undefined' && !isEmbeddedModal) {
        window.history.replaceState(null, '', `/track/${encodeURIComponent(local.spkNumber || local.id)}`);
      }
    }

    // 1. Prioritaskan pencarian di database server via Fast REST API /api/orders/[id]
    try {
      let dbOrd: MockOrder | null = null;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);
        const resp = await fetch(`/api/orders/${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
          cache: 'no-store'
        });
        clearTimeout(timeoutId);
        if (resp.ok) {
          const json = await resp.json();
          if (json?.success && json?.data) {
            dbOrd = json.data;
          }
        }
      } catch {
        // Fallback ke Server Action jika REST call gagal atau offline
      }

      if (!dbOrd) {
        dbOrd = await Promise.race([
          fetchOrderForTracking(trimmed),
          new Promise<null>((r) => setTimeout(() => r(null), 3500))
        ]);
      }

      if (dbOrd) {
        const ov = getLocalOverrides(dbOrd.id, dbOrd.spkNumber);
        const resolvedPhotos = mergeOrderPhotoProofs(
          dbOrd.progressPhotos,
          dbOrd.productionPhotos,
          ov.progressPhotos,
          ov.productionPhotos,
          dbOrd.deletedPhotoUrls,
          ov.deletedPhotoUrls
        );

        const serverStageIdx = RELAY_STAGE_ORDER_MAP[dbOrd.productionStatus] ?? 0;
        const ovStageIdx = ov.productionStatus ? (RELAY_STAGE_ORDER_MAP[ov.productionStatus] ?? -1) : -1;

        // Jika status server sudah sama atau lebih maju dari override lokal, prioritaskan data server
        const effectiveStatus = (serverStageIdx >= ovStageIdx || !ov.productionStatus)
          ? dbOrd.productionStatus
          : ov.productionStatus;

        const effectiveNotice = (serverStageIdx >= ovStageIdx || !ov.currentDepartmentNotice)
          ? (dbOrd.currentDepartmentNotice || ov.currentDepartmentNotice)
          : ov.currentDepartmentNotice;

        // Bersihkan override status lokal kadaluwarsa dari localStorage saat server sudah sinkron
        if (serverStageIdx >= ovStageIdx && typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem('armey_orders_status_override');
            if (raw) {
              const parsed = JSON.parse(raw);
              let hasChanged = false;
              if (parsed[dbOrd.id]) { delete parsed[dbOrd.id]; hasChanged = true; }
              if (dbOrd.spkNumber && parsed[dbOrd.spkNumber]) { delete parsed[dbOrd.spkNumber]; hasChanged = true; }
              if (hasChanged) localStorage.setItem('armey_orders_status_override', JSON.stringify(parsed));
            }
          } catch {}
        }

        const merged: MockOrder = {
          ...(dbOrd as any),
          ...ov,
          productionStatus: effectiveStatus,
          currentDepartmentNotice: effectiveNotice,
          mockupUrl: ov.mockupUrl || (dbOrd as any).mockupUrl,
          designPlacements: ov.designPlacements || (dbOrd as any).designPlacements,
          items: ((dbOrd as any).items || []).map((it: any, itIdx: number) => {
            const itSpecificMockup = it.mockupUrl 
              || (it as any).mockupDesign
              || (Array.isArray(resolvedPhotos) ? (
                  resolvedPhotos.find((p: any) => p.stage === 'WAITING_DESIGN' && (p.caption?.includes(`Item #${itIdx + 1}`) || p.caption?.toLowerCase().includes((it.productType || '').toLowerCase())))?.photoUrl
                  || resolvedPhotos.filter((p: any) => p.stage === 'WAITING_DESIGN')[itIdx]?.photoUrl
                ) : undefined)
              || (itIdx === 0 ? (ov.mockupUrl || (dbOrd as any).mockupUrl) : undefined);

            const itSpecificPlacements = it.designPlacements 
              || (itIdx === 0 ? (ov.designPlacements || (dbOrd as any).designPlacements) : undefined);

            return {
              ...it,
              mockupUrl: itSpecificMockup,
              designPlacements: itSpecificPlacements,
            };
          }),
          progressPhotos: resolvedPhotos,
          productionPhotos: resolvedPhotos,
          productionDelay: ov.productionDelay || (dbOrd as any).productionDelay,
          stageTimestamps: {
            ...((dbOrd as any).stageTimestamps || {}),
            ...(ov.stageTimestamps || {}),
          },
          spkApprovalStatus: (dbOrd as any).spkApprovalStatus || ov.spkApprovalStatus || 'PENDING',
          spkApprovedAt: (dbOrd as any).spkApprovedAt || ov.spkApprovedAt,
          spkApprovedBy: (dbOrd as any).spkApprovedBy || ov.spkApprovedBy,
          spkRevisionNotes: ov.spkRevisionNotes || (dbOrd as any).spkRevisionNotes,
          spkNotifiedAt: (dbOrd as any).spkNotifiedAt || ov.spkNotifiedAt,
        };
        setOrder(merged);
        setIsApproved(merged.designStatus === 'APPROVED' || merged.spkApprovalStatus === 'APPROVED');
        setIsNotFound(false);
        setIsLoading(false);
        if (updateUrl && typeof window !== 'undefined' && !isEmbeddedModal) {
          window.history.replaceState(null, '', `/track/${encodeURIComponent(merged.spkNumber || merged.id)}`);
        }
        return merged;
      }
    } catch (err) {
      console.warn('Gagal fetch order dari database:', err);
    }

    if (local) return local;

    return null;
  };

  useEffect(() => {
    let isCancelled = false;
    const initialQuery = targetOrderId ? decodeURIComponent(targetOrderId).trim() : '';

    const init = async () => {
      if (initialOrder) {
        setIsLoading(false);
        setIsNotFound(false);
        // Background sync non-blocking data terbaru tanpa mengganggu tampilan
        if (initialQuery) {
          loadOrder(initialQuery, false);
        }
        return;
      }

      // Selalu fetch background data live terbaru dari server untuk menghindari stale cache
      if (initialQuery) {
        loadOrder(initialQuery, false);
      }

      if (initialQuery) {
        const local = findLocalOrder(initialQuery);
        if (local) {
          setOrder(local);
          setIsApproved(local.designStatus === 'APPROVED');
          setIsLoading(false);
          setIsNotFound(false);
          // Background sync
          loadOrder(initialQuery, false);
          return;
        }

        setIsLoading(true);
        const found = await loadOrder(initialQuery, false);
        if (isCancelled) return;
        if (!found) {
          setIsNotFound(true);
          setOrder(null);
        }
        setIsLoading(false);
      } else if (!order) {
        if (!isCancelled) {
          setIsNotFound(false);
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    };

    init();

    // Event listener sinkronisasi perubahan foto bukti & status secara realtime (0ms delay)
    const handleStorageChange = () => {
      setOrder((prev) => {
        if (!prev) return prev;
        const freshLocal = findLocalOrder(prev.spkNumber || prev.id);
        const ov = getLocalOverrides(prev.id, prev.spkNumber);
        const base = freshLocal || prev;

        return {
          ...base,
          ...ov,
          progressPhotos: mergeOrderPhotoProofs(ov.progressPhotos, base.progressPhotos, prev.progressPhotos),
          productionPhotos: mergeOrderPhotoProofs(ov.productionPhotos, base.productionPhotos, prev.productionPhotos),
          productionDelay: ov.productionDelay !== undefined ? ov.productionDelay : (base.productionDelay || prev.productionDelay),
          designStatus: ov.designStatus || base.designStatus || prev.designStatus,
          productionStatus: ov.productionStatus || base.productionStatus || prev.productionStatus,
          stageTimestamps: ov.stageTimestamps || base.stageTimestamps || prev.stageTimestamps || {},
          spkApprovalStatus: ov.spkApprovalStatus || base.spkApprovalStatus || prev.spkApprovalStatus || 'PENDING',
          spkApprovedAt: ov.spkApprovedAt || base.spkApprovedAt || prev.spkApprovedAt,
          spkApprovedBy: ov.spkApprovedBy || base.spkApprovedBy || prev.spkApprovedBy,
          spkRevisionNotes: ov.spkRevisionNotes || base.spkRevisionNotes || prev.spkRevisionNotes,
          spkNotifiedAt: ov.spkNotifiedAt || base.spkNotifiedAt || prev.spkNotifiedAt,
          mockupUrl: ov.mockupUrl || base.mockupUrl || prev.mockupUrl,
          designPlacements: ov.designPlacements || base.designPlacements || prev.designPlacements,
          items: (base.items || prev.items || []).map((it, itIdx) => {
            const itSpecificMockup = it.mockupUrl 
              || (it as any).mockupDesign
              || (itIdx === 0 ? (ov.mockupUrl || base.mockupUrl || prev.mockupUrl) : undefined);

            const itSpecificPlacements = it.designPlacements 
              || (itIdx === 0 ? (ov.designPlacements || base.designPlacements || prev.designPlacements) : undefined);

            return {
              ...it,
              mockupUrl: itSpecificMockup,
              designPlacements: itSpecificPlacements,
            };
          }),
          applicationType: ov.applicationType || base.applicationType || prev.applicationType,
          trackingNumber: ov.trackingNumber || base.trackingNumber || prev.trackingNumber,
          courier: ov.courier || base.courier || prev.courier,
          currentDepartmentNotice: ov.currentDepartmentNotice || base.currentDepartmentNotice || prev.currentDepartmentNotice,
        };
      });
    };

    // 1. Storage & Custom Event Listener
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('armey_order_updated', handleStorageChange);

    // 2. BroadcastChannel: Instant Cross-tab / Window Relay Sync (0ms latency)
    let broadcastChannel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        broadcastChannel = new BroadcastChannel('armey_relay_sync');
        broadcastChannel.onmessage = () => {
          handleStorageChange();
          silentRefresh();
        };
      } catch {
        // fallback
      }
    }

    // 3. Background Polling Ramah Bandwidth HP: Sinkronkan status & foto setiap 15 detik (atau instan saat layar dibuka/fokus)
    const silentRefresh = () => {
      setOrder((current) => {
        if (!current) return current;
        const q = current.spkNumber || current.id;
        fetch(`/api/orders/${encodeURIComponent(q)}`, { cache: 'no-store' })
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            const dbOrd = json?.data;
            if (dbOrd && !isCancelled) {
              const ov = getLocalOverrides(dbOrd.id, dbOrd.spkNumber);
              setOrder((p) => {
                if (!p) return dbOrd;
                const hasDiff =
                  dbOrd.productionStatus !== p.productionStatus ||
                  dbOrd.designStatus !== p.designStatus ||
                  JSON.stringify(dbOrd.progressPhotos || []) !== JSON.stringify(p.progressPhotos || []) ||
                  JSON.stringify(dbOrd.productionPhotos || []) !== JSON.stringify(p.productionPhotos || []) ||
                  dbOrd.mockupUrl !== p.mockupUrl ||
                  dbOrd.trackingNumber !== p.trackingNumber ||
                  JSON.stringify(dbOrd.stageTimestamps || {}) !== JSON.stringify(p.stageTimestamps || {});

                if (hasDiff) {
                  const resolvedPhotos = (dbOrd.progressPhotos && dbOrd.progressPhotos.length > 0)
                    ? dbOrd.progressPhotos
                    : (ov.progressPhotos || (dbOrd as any).progressPhotos || []);

                  return {
                    ...(dbOrd as any),
                    ...ov,
                    progressPhotos: resolvedPhotos,
                    productionPhotos: resolvedPhotos,
                    stageTimestamps: ov.stageTimestamps || (dbOrd as any).stageTimestamps || {},
                  };
                }
                return p;
              });
            }
          })
          .catch(() => {});
        return current;
      });
    };

    const intervalId = setInterval(silentRefresh, 15000);

    // 4. Sinkronisasi instan saat tab dibuka kembali (Visibility Change & Focus)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleStorageChange();
        silentRefresh();
      }
    };
    window.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onVisibilityChange);

    return () => {
      isCancelled = true;
      clearInterval(intervalId);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('armey_order_updated', handleStorageChange);
      window.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onVisibilityChange);
      if (broadcastChannel) {
        broadcastChannel.close();
      }
    };
  }, [targetOrderId]);

  // 10 Tahapan Estafet Workshop AL HIJAZ GARMENT
  const stages: { key: WorkflowStage; label: string; desc: string; icon: any }[] = [
    { key: 'WAITING_DP', label: 'Verifikasi DP 50%', desc: 'Penerbitan penawaran & pembayaran uang muka', icon: Clock },
    { key: 'WAITING_DESIGN', label: 'Proses Desain Mockup', desc: 'Pembuatan pola visual grafis oleh tim desainer', icon: Sparkles },
    { key: 'WAITING_PURCHASING', label: 'Pengadaan Bahan Baku', desc: 'Belanja kain premium, benang & aksesoris', icon: PackageCheck },
    { key: 'CUTTING', label: 'Pemotongan Bahan (Cutting)', desc: 'Penumpukan & pemotongan kain presisi pola', icon: Scissors },
    { key: 'APPLICATION', label: 'Sablon / Bordir Grafis', desc: 'Pencetakan grafis sablon DTF/plastisol atau bordir', icon: Paintbrush },
    { key: 'SEWING', label: 'Penjahitan (Sewing)', desc: 'Perakitan komponen pakaian oleh penjahit senior', icon: Shirt },
    { key: 'QC_PACKING', label: 'Quality Control & Packing', desc: 'Pembersihan sisa benang, steam uap & polybag', icon: PackageCheck },
    { key: 'WAITING_FINAL_PAYMENT', label: 'Pelunasan Akhir (50%)', desc: 'Foto hasil jadi dikirimkan & pembayaran sisa', icon: Clock },
    { key: 'WAITING_SHIPPING', label: 'Pengiriman & Resi', desc: 'Penyerahan paket ke armada ekspedisi/kargo', icon: Truck },
    { key: 'COMPLETED', label: 'Pesanan Selesai', desc: 'Pakaian telah sampai dengan aman di tangan customer', icon: CheckCircle2 },
  ];

  // Keterangan resmi saat tahapan telah selesai dengan waktu bukti pengerjaan
  const STAGE_COMPLETION_LABELS: Record<string, string> = {
    WAITING_DP: 'Selesai Verifikasi DP',
    WAITING_DESIGN: 'Selesai Desain Mockup',
    WAITING_APPROVAL: 'Selesai ACC SPK & Desain',
    WAITING_PURCHASING: 'Selesai Belanja Bahan',
    CUTTING: 'Selesai Pemotongan Bahan',
    APPLICATION: 'Selesai Sablon / Bordir',
    SEWING: 'Selesai Penjahitan',
    QC_PACKING: 'Selesai QC & Packing',
    WAITING_FINAL_PAYMENT: 'Selesai Pelunasan',
    WAITING_SHIPPING: 'Selesai Pengiriman',
    COMPLETED: 'Pesanan Selesai',
  };

  const currentStageIndex = useMemo(() => {
    if (!order) return -1;
    const status = order.productionStatus;
    // WAITING_APPROVAL (Menunggu ACC Desain/SPK dari Konsumen) berada di Tahap 2: Proses Desain Mockup (index 1)
    if (status === 'WAITING_APPROVAL') {
      const designIdx = stages.findIndex((s) => s.key === 'WAITING_DESIGN');
      return designIdx !== -1 ? designIdx : 1;
    }
    const idx = stages.findIndex((s) => s.key === status);
    if (idx !== -1) return idx;
    return RELAY_STAGE_ORDER_MAP[status] ?? 0;
  }, [order?.productionStatus]);

  // Kumpulkan semua foto bukti pengerjaan workshop (DB, mock, dan local overrides) secara realtime
  // Filter foto yang gagal dimuat (404 / broken) secara real-time agar tidak pernah menampilkan kotak rusak
  const allOrderPhotos: ProductionPhotoProof[] = useMemo(() => {
    const resolved = resolveAllOrderPhotos(order);
    if (failedPhotoUrls.size === 0) return resolved;
    return resolved.filter((p) => {
      const u = (p.photoUrl || (p as any).url || '').trim().toLowerCase();
      return !failedPhotoUrls.has(u);
    });
  }, [order, failedPhotoUrls]);

  // Data foto yang disiapkan untuk interactive lightbox (Pan & Zoom)
  const lightboxPhotos: LightboxPhoto[] = useMemo(() => {
    return allOrderPhotos
      .filter((p) => {
        const u = (p.photoUrl || (p as any).url || '').trim().toLowerCase();
        return !failedPhotoUrls.has(u);
      })
      .map((p) => ({
        id: p.id,
        url: p.photoUrl || (p as any).url,
        stageLabel: p.stageLabel,
        caption: p.caption,
        operatorName: p.operatorName,
        timestamp: formatTrackingDisplayTimestamp(p.timestamp),
      }));
  }, [allOrderPhotos, failedPhotoUrls]);

  const openLightboxAtPhoto = (target?: ProductionPhotoProof | LightboxPhoto | string) => {
    if (!target) {
      setLightboxIndex(0);
      setActiveSinglePhoto(lightboxPhotos[0] || null);
      setLightboxOpen(true);
      return;
    }

    const targetUrl = typeof target === 'string' ? target : ((target as any).photoUrl || (target as any).url);
    const targetId = typeof target === 'object' ? target.id : undefined;

    const fallback: LightboxPhoto = typeof target === 'object' ? {
      id: target.id,
      url: targetUrl || '',
      stageLabel: target.stageLabel || 'Bukti Pengerjaan Workshop',
      caption: target.caption || 'Dokumentasi bukti fisik pengerjaan pesanan.',
      operatorName: target.operatorName,
      timestamp: formatTrackingDisplayTimestamp(target.timestamp),
    } : {
      url: targetUrl || '',
      stageLabel: 'Bukti Pengerjaan Workshop',
      caption: 'Dokumentasi bukti fisik pengerjaan pesanan.',
    };

    setActiveSinglePhoto(fallback);

    if (lightboxPhotos.length === 0) {
      setLightboxIndex(0);
    } else {
      const idx = lightboxPhotos.findIndex((lp) => {
        if (targetId && lp.id && lp.id === targetId) return true;
        if (!targetUrl || !lp.url) return false;
        if (lp.url === targetUrl) return true;
        const cleanLp = lp.url.replace(/https?:\/\/[^\/]+/, '').split('?')[0].trim();
        const cleanTarget = targetUrl.replace(/https?:\/\/[^\/]+/, '').split('?')[0].trim();
        return cleanLp === cleanTarget;
      });

      if (idx !== -1) {
        setLightboxIndex(idx);
        setActiveSinglePhoto(lightboxPhotos[idx]);
      } else {
        setLightboxIndex(0);
      }
    }
    setLightboxOpen(true);
  };

  // Waktu dan Jam Pembaruan Terkini Pelacakan Pesanan (Diperbarui Setiap Transisi / Update)
  const latestTrackingTimestamp = useMemo(() => {
    if (!order) return '-';
    // Prioritas 1: Jika ada foto bukti fisik terbaru yang diunggah, gunakan jam foto tersebut
    if (allOrderPhotos && allOrderPhotos.length > 0 && allOrderPhotos[0].timestamp) {
      return formatTrackingDisplayTimestamp(allOrderPhotos[0].timestamp);
    }
    if (order.stageTimestamps && order.stageTimestamps[order.productionStatus]) {
      return formatTrackingDisplayTimestamp(order.stageTimestamps[order.productionStatus]);
    }
    if (order.lastUpdatedAt) return formatTrackingDisplayTimestamp(order.lastUpdatedAt);
    if (order.stageTimestamps) {
      const vals = Object.values(order.stageTimestamps).filter(Boolean);
      if (vals.length > 0) return formatTrackingDisplayTimestamp(vals[vals.length - 1]);
    }
    const d = order.orderDate ? new Date(order.orderDate) : new Date();
    return `${d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
  }, [order, allOrderPhotos]);

  // Format status estafet agar berbahasa Indonesia profesional dan ramah konsumen (tidak menampilkan raw enum)
  const getStageDisplay = (status?: string) => {
    switch (status) {
      case 'WAITING_DP':
        return {
          label: 'Verifikasi DP 50%',
          badgeClass: isDark ? 'text-indigo-300 bg-indigo-950/80 border-indigo-500/40' : 'text-indigo-800 bg-indigo-50 border-indigo-200',
          dotClass: 'bg-indigo-600',
        };
      case 'WAITING_DESIGN':
        return {
          label: 'Proses Desain Mockup',
          badgeClass: isDark ? 'text-indigo-300 bg-indigo-950/80 border-indigo-500/40' : 'text-indigo-800 bg-indigo-50 border-indigo-200',
          dotClass: 'bg-indigo-600',
        };
      case 'WAITING_APPROVAL':
        return {
          label: 'Menunggu ACC Desain & SPK',
          badgeClass: isDark ? 'text-amber-300 bg-amber-950/80 border-amber-500/40' : 'text-amber-800 bg-amber-50 border-amber-300',
          dotClass: 'bg-amber-500',
        };
      case 'WAITING_PURCHASING':
        return {
          label: 'Pengadaan Bahan Baku',
          badgeClass: isDark ? 'text-indigo-300 bg-indigo-950/80 border-indigo-500/40' : 'text-indigo-800 bg-indigo-50 border-indigo-200',
          dotClass: 'bg-indigo-600',
        };
      case 'CUTTING':
        return {
          label: 'Pemotongan Bahan (Cutting)',
          badgeClass: isDark ? 'text-indigo-300 bg-indigo-950/80 border-indigo-500/40' : 'text-indigo-800 bg-indigo-50 border-indigo-200',
          dotClass: 'bg-indigo-600',
        };
      case 'APPLICATION':
        return {
          label: 'Sablon / Bordir Grafis',
          badgeClass: isDark ? 'text-indigo-300 bg-indigo-950/80 border-indigo-500/40' : 'text-indigo-800 bg-indigo-50 border-indigo-200',
          dotClass: 'bg-indigo-600',
        };
      case 'SEWING':
        return {
          label: 'Penjahitan (Sewing)',
          badgeClass: isDark ? 'text-indigo-300 bg-indigo-950/80 border-indigo-500/40' : 'text-indigo-800 bg-indigo-50 border-indigo-200',
          dotClass: 'bg-indigo-600',
        };
      case 'QC_PACKING':
        return {
          label: 'Quality Control & Packing',
          badgeClass: isDark ? 'text-indigo-300 bg-indigo-950/80 border-indigo-500/40' : 'text-indigo-800 bg-indigo-50 border-indigo-200',
          dotClass: 'bg-indigo-600',
        };
      case 'WAITING_FINAL_PAYMENT':
        return {
          label: 'Pelunasan Akhir (50%)',
          badgeClass: isDark ? 'text-amber-300 bg-amber-950/80 border-amber-500/40' : 'text-amber-800 bg-amber-50 border-amber-300',
          dotClass: 'bg-amber-500',
        };
      case 'WAITING_SHIPPING':
        return {
          label: 'Pengiriman & Resi',
          badgeClass: isDark ? 'text-emerald-300 bg-emerald-950/80 border-emerald-500/40' : 'text-emerald-800 bg-emerald-50 border-emerald-200',
          dotClass: 'bg-emerald-500',
        };
      case 'COMPLETED':
        return {
          label: 'Pesanan Selesai',
          badgeClass: isDark ? 'text-emerald-300 bg-emerald-950/80 border-emerald-500/40' : 'text-emerald-800 bg-emerald-50 border-emerald-200',
          dotClass: 'bg-emerald-500',
        };
      default:
        return {
          label: (status || 'Sedang Diproses').replace(/_/g, ' '),
          badgeClass: isDark ? 'text-slate-300 bg-slate-800 border-slate-700' : 'text-slate-800 bg-slate-100 border-slate-200',
          dotClass: 'bg-slate-500',
        };
    }
  };

  // Buka Modal Verifikasi Nomor WhatsApp untuk ACC SPK & Desain
  const handleOpenAccModal = () => {
    setVerifyPhoneInput('');
    setVerifyPhoneError('');
    setIsPhoneVerifyModalOpen(true);
  };

  // Eksekusi Verifikasi & ACC Resmi oleh Konsumen
  const handleConfirmCustomerAcc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    const normalizePhone = (p: string) => {
      const digits = String(p || '').replace(/\D/g, '');
      if (!digits) return '';
      if (digits.startsWith('62')) return '0' + digits.slice(2);
      if (!digits.startsWith('0')) return '0' + digits;
      return digits;
    };

    const normInput = normalizePhone(verifyPhoneInput);
    const normTarget = normalizePhone(order.customerPhone || '');

    if (!normInput) {
      setVerifyPhoneError('Silakan masukkan nomor WhatsApp Anda.');
      return;
    }

    const isPhoneMatch = normInput === normTarget || 
      (normInput.length >= 8 && normTarget.length >= 8 && (normInput.endsWith(normTarget.slice(-8)) || normTarget.endsWith(normInput.slice(-8))));

    if (!isPhoneMatch) {
      setVerifyPhoneError('Nomor WhatsApp tidak cocok dengan nomor pemesan terdaftar pada SPK ini. Pastikan Anda memasukkan nomor WhatsApp yang sesuai dengan pesanan.');
      return;
    }

    setIsVerifyingPhone(true);
    setVerifyPhoneError('');

    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
    const approver = order.customerName || 'Konsumen';
    const updatedNotice = `✅ SPK & Desain telah di-ACC resmi oleh konsumen (${approver}) pada ${formattedTimestamp}. Antrean otomatis diteruskan ke Divisi Purchasing.`;

    const updatedOrder: MockOrder = {
      ...order,
      designStatus: 'APPROVED',
      spkApprovalStatus: 'APPROVED',
      isCustomerAcc: true,
      spkApprovedAt: formattedTimestamp,
      spkApprovedBy: approver,
      spkApprovedPhone: verifyPhoneInput,
      productionStatus: 'WAITING_PURCHASING',
      currentDepartmentNotice: updatedNotice,
    };

    setOrder(updatedOrder);
    setIsApproved(true);

    // 1. Simpan ke local overrides browser
    if (typeof window !== 'undefined') {
      try {
        const overridesRaw = localStorage.getItem('armey_orders_status_override');
        const overrides = overridesRaw ? JSON.parse(overridesRaw) : {};
        const approvalData: Partial<MockOrder> = {
          designStatus: 'APPROVED',
          spkApprovalStatus: 'APPROVED',
          isCustomerAcc: true,
          spkApprovedAt: formattedTimestamp,
          spkApprovedBy: approver,
          spkApprovedPhone: verifyPhoneInput,
          productionStatus: 'WAITING_PURCHASING',
          currentDepartmentNotice: updatedNotice,
        };
        overrides[order.id] = { ...(overrides[order.id] || {}), ...approvalData };
        if (order.spkNumber) {
          overrides[order.spkNumber] = { ...(overrides[order.spkNumber] || {}), ...approvalData };
        }
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
        if (clientOrdersRaw) {
          const clientOrders: MockOrder[] = JSON.parse(clientOrdersRaw);
          const idx = clientOrders.findIndex((o) => o.id === order.id || (order.spkNumber && o.spkNumber === order.spkNumber));
          if (idx !== -1) {
            clientOrders[idx] = { ...clientOrders[idx], ...approvalData };
            localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
          }
        }

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
      } catch (err) {
        console.warn('LocalStorage save error:', err);
      }
    }

    // 2. Simpan permanen ke database server (Prioritas REST API PATCH)
    let isServerSaved = false;
    const targetIds = [order.id, order.spkNumber].filter(Boolean);

    for (const targetId of targetIds) {
      if (isServerSaved) break;
      try {
        const resp = await fetch(`/api/orders/${encodeURIComponent(targetId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'APPROVE_SPK',
            verificationPhone: verifyPhoneInput,
            isOwnerBypass: false,
            approverName: approver,
          }),
        });
        const resJson = await resp.json();
        if (resJson && resJson.success) {
          isServerSaved = true;
        }
      } catch (apiErr) {
        console.warn(`[PublicTrackingView] Gagal PATCH ke /api/orders/${targetId}:`, apiErr);
      }
    }

    // Fallback: Panggil Server Action jika REST belum berhasil
    if (!isServerSaved) {
      try {
        const actionResult = await updateSpkApproval(order.id, true, approver, formattedTimestamp, verifyPhoneInput, false);
        if (actionResult && actionResult.success) {
          isServerSaved = true;
        }
      } catch (actErr) {
        console.warn('[PublicTrackingView] Gagal updateSpkApproval action:', actErr);
      }
    }

    setIsVerifyingPhone(false);
    setIsPhoneVerifyModalOpen(false);

    alert(`🎉 Terima Kasih Kak ${approver}!\n\nLembar SPK & Desain untuk pesanan ${order.spkNumber} telah sah Anda setujui (ACC Resmi).\n\nSistem secara otomatis telah meneruskan pesanan Anda ke Tim Purchasing (Pengadaan Bahan Baku Kain & Aksesoris)!`);
  };

  // Pengajuan Revisi Desain oleh Konsumen
  const handleSendRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !revisionFeedback.trim()) return;

    const notes = revisionFeedback.trim();
    const updatedNotice = `⚠️ Konsumen mengajukan catatan revisi desain: "${notes}". Tim Desain wajib merevisi pola visual & kirim ulang link approval.`;
    const updatedOrder: MockOrder = {
      ...order,
      _savedAt: Date.now(),
      designStatus: 'REVISION',
      spkApprovalStatus: 'REVISION_REQUESTED',
      isCustomerAcc: false,
      productionStatus: 'WAITING_DESIGN',
      revisionNotes: notes,
      spkRevisionNotes: notes,
      currentDepartmentNotice: updatedNotice,
    };

    setOrder(updatedOrder);

    if (typeof window !== 'undefined') {
      try {
        const overridesRaw = localStorage.getItem('armey_orders_status_override');
        const overrides = overridesRaw ? JSON.parse(overridesRaw) : {};
        const revData: Partial<MockOrder> = {
          _savedAt: Date.now(),
          designStatus: 'REVISION',
          spkApprovalStatus: 'REVISION_REQUESTED',
          isCustomerAcc: false,
          productionStatus: 'WAITING_DESIGN',
          revisionNotes: notes,
          spkRevisionNotes: notes,
          currentDepartmentNotice: updatedNotice,
        };
        overrides[order.id] = {
          ...(overrides[order.id] || {}),
          ...revData,
        };
        if (order.spkNumber) {
          overrides[order.spkNumber] = overrides[order.id];
        }
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
        if (clientOrdersRaw) {
          const clientOrders: MockOrder[] = JSON.parse(clientOrdersRaw);
          const idx = clientOrders.findIndex((o) => o.id === order.id);
          if (idx !== -1) {
            clientOrders[idx] = { ...clientOrders[idx], ...revData };
            localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
          }
        }

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
      } catch (err) {
        console.warn('LocalStorage save error:', err);
      }
    }

    // Sync ke Server Database via updateSpkApproval
    try {
      updateSpkApproval(order.id, false, notes).catch(() => {});
    } catch {}

    const msg = `Halo Tim Desain AL HIJAZ GARMENT, saya mengajukan catatan revisi untuk pesanan *${order.spkNumber}*:\n\n"${revisionFeedback.trim()}"\n\nLink Pelacakan: ${window.location.href}`;
    const waUrl = createWhatsAppDirectLink('082125633154', msg);
    window.open(waUrl, '_blank');

    setShowRevisionBox(false);
    alert('✅ Catatan revisi berhasil disimpan & dikirimkan ke Tim Desain AL HIJAZ GARMENT!');
  };

  // Setujui & ACC Lembar SPK Resmi oleh Konsumen (Membuka Kunci Estafet Meja Potong & Jahit)
  const handleApproveSpk = () => {
    handleOpenAccModal();
  };

  // Ajukan Catatan Revisi Lembar SPK oleh Konsumen
  const handleSendSpkRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !spkRevisionText.trim()) return;
    setIsSubmittingSpkAction(true);

    const notes = spkRevisionText.trim();
    const updatedOrder: MockOrder = {
      ...order,
      spkApprovalStatus: 'REVISION_REQUESTED',
      spkRevisionNotes: notes,
      designStatus: 'REVISION',
      productionStatus: 'WAITING_DESIGN',
      currentDepartmentNotice: `⚠️ Konsumen mengajukan catatan revisi: "${notes}". Tim Desain segera lakukan revisi mockup & SPK!`,
    };
    setOrder(updatedOrder);

    // 1. Simpan di localStorage overrides
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('armey_orders_status_override');
        const overrides = stored ? JSON.parse(stored) : {};
        overrides[order.id] = {
          ...(overrides[order.id] || {}),
          _savedAt: Date.now(),
          spkApprovalStatus: 'REVISION_REQUESTED',
          isCustomerAcc: false,
          spkRevisionNotes: notes,
          revisionNotes: notes,
          designStatus: 'REVISION',
          productionStatus: 'WAITING_DESIGN',
          currentDepartmentNotice: `⚠️ Konsumen mengajukan catatan revisi: "${notes}". Tim Desain segera lakukan revisi mockup & SPK!`,
        };
        if (order.spkNumber) {
          overrides[order.spkNumber] = overrides[order.id];
        }
        localStorage.setItem('armey_orders_status_override', JSON.stringify(overrides));

        const clientRaw = localStorage.getItem('armey_client_submitted_orders');
        if (clientRaw) {
          const clientOrders: MockOrder[] = JSON.parse(clientRaw);
          const idx = clientOrders.findIndex((o) => o.id === order.id);
          if (idx !== -1) {
            clientOrders[idx] = { ...clientOrders[idx], ...overrides[order.id] };
            localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
          }
        }

        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
      } catch (err) {
        console.warn('Gagal simpan revisi SPK ke storage:', err);
      }
    }

    // 2. Simpan ke database server via Server Action
    try {
      await updateSpkApproval(order.id, false, notes);
    } catch (err) {
      console.warn('Gagal sync revisi SPK ke server:', err);
    } finally {
      setIsSubmittingSpkAction(false);
      setIsSpkRevisionOpen(false);
    }

    // 3. Buka WhatsApp ke Admin
    const trackingUrl = typeof window !== 'undefined' ? window.location.href : `https://www.alhijaz-management-system.com/track/${order.id}`;
    const msg = `Halo Admin AL HIJAZ GARMENT, saya mengajukan catatan revisi untuk Lembar SPK *${order.spkNumber}* (${order.customerName}):\n\n"${notes}"\n\nLink Pelacakan SPK: ${trackingUrl}\n\nMohon periksa dan bantu sesuaikan SPK kami. Terima kasih! 🙏`;
    const waUrl = createWhatsAppDirectLink('082125633154', msg);
    window.open(waUrl, '_blank');

    alert('✅ Catatan revisi SPK berhasil disimpan dan dikirimkan ke Admin Workshop AL HIJAZ GARMENT!');
  };

  const handleSearchOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setIsSearching(true);
    try {
      const found = await loadOrder(query, true);
      if (!found) {
        setIsNotFound(true);
        setOrder(null);
        alert(
          `🔍 Pesanan atau SPK "${query}" tidak ditemukan.\n\nTips Pencarian:\n• Masukkan nomor SPK lengkap (contoh: SPK-202609-001)\n• Atau nomor Quotation/Invoice (contoh: QTO-202609-001)\n• Atau nama konsumen / nomor WhatsApp.`
        );
      } else {
        setSearchQuery('');
      }
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div
      className={`relative min-h-screen flex flex-col items-center pt-8 sm:pt-12 px-4 sm:px-6 md:px-10 pb-16 font-sans selection:bg-indigo-500 selection:text-white w-full transition-colors duration-300 ${
        isDark
          ? 'bg-slate-950 text-slate-100'
          : 'bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9] to-[#eef2f6] text-slate-800'
      }`}
    >
      {/* Ambient Gradient Glows in Background */}
      {isDark ? (
        <>
          <div className="fixed top-0 inset-x-0 h-96 bg-gradient-to-b from-indigo-950/20 via-slate-950/40 to-transparent blur-3xl pointer-events-none -z-10" />
          <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-indigo-900/10 rounded-full blur-3xl pointer-events-none -z-10" />
        </>
      ) : (
        <>
          <div className="fixed top-0 inset-x-0 h-96 bg-gradient-to-b from-slate-100/80 via-slate-50/50 to-transparent blur-3xl pointer-events-none -z-10" />
          <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-indigo-50/60 rounded-full blur-3xl pointer-events-none -z-10" />
        </>
      )}

      {/* Top Bar: Portal Badge + Theme Switcher Pill */}
      <div className="w-full max-w-3xl flex items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border transition-all ${
              isDark
                ? 'bg-slate-900/90 text-indigo-400 border-indigo-500/30 shadow-xs'
                : 'bg-white/95 text-indigo-700 border-indigo-200 shadow-xs'
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600"></span>
            </span>
            <span>Live Tracking Portal</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border shadow-xs ${
              isDark
                ? 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-xs'
            }`}
            title={isDark ? 'Beralih ke Tampilan Bersih & Terang (Clean White)' : 'Beralih ke Tampilan Gelap (Dark Mode)'}
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span>Mode Terang</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-600" />
                <span>Mode Gelap</span>
              </>
            )}
          </button>

          {isEmbeddedModal && onCloseModal && (
            <button
              type="button"
              onClick={onCloseModal}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer border ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200 shadow-xs'
              }`}
            >
              <X className="h-4 w-4" />
              <span>Tutup</span>
            </button>
          )}
        </div>
      </div>

      <div className="w-full max-w-3xl space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            AL <span className="text-indigo-600 dark:text-indigo-400">HIJAZ</span>
          </h1>
          <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            AL HIJAZ GARMENT &bull; Portal Live Tracking & Bukti Dokumentasi Produksi
          </p>

          {/* Kolom Pencarian Pesanan / SPK */}
          <form onSubmit={handleSearchOrder} className="max-w-md mx-auto pt-2 flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari No. SPK (contoh: SPK-202609-001) / No. WA..."
                disabled={isSearching}
                className={`w-full rounded-2xl px-4 py-2.5 text-xs transition-all focus:outline-none shadow-sm disabled:opacity-50 border ${
                  isDark
                    ? 'bg-slate-900/90 border-slate-700/80 text-white placeholder-slate-500 focus:border-indigo-500'
                    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100'
                }`}
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-xs font-black text-white shadow-md shadow-indigo-600/25 flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isSearching ? (
                <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent animate-spin rounded-full" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>{isSearching ? 'Mencari...' : 'Lacak'}</span>
            </button>
          </form>
        </div>

        {/* Loading Spinner */}
        {isLoading ? (
          <div
            className={`rounded-3xl border p-12 text-center space-y-4 backdrop-blur-md shadow-2xl animate-in fade-in ${
              isDark ? 'border-slate-800/80 bg-slate-900/90' : 'border-slate-200/90 bg-white/95'
            }`}
          >
            <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
            <p className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Menghubungkan ke Portal Tracking AL HIJAZ GARMENT...
            </p>
          </div>
        ) : isNotFound || !order ? (
          <div
            className={`rounded-3xl border p-8 text-center space-y-4 backdrop-blur-md shadow-2xl animate-in fade-in ${
              isDark ? 'border-rose-500/40 bg-rose-950/20' : 'border-rose-200 bg-rose-50/70'
            }`}
          >
            <div
              className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl border ${
                isDark ? 'bg-rose-900/40 text-rose-400 border-rose-500/30' : 'bg-rose-100 text-rose-600 border-rose-200'
              }`}
            >
              <AlertCircle className="h-7 w-7" />
            </div>
            <div>
              <h2 className={`text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                SPK Tidak Ditemukan
              </h2>
              <p className={`text-xs max-w-md mx-auto mt-1 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Nomor SPK atau kode <span className="font-mono text-rose-500 font-bold">&ldquo;{targetOrderId || searchQuery}&rdquo;</span> tidak valid atau belum terdaftar dalam sistem AL HIJAZ GARMENT.
              </p>
            </div>
            <div
              className={`p-4 rounded-2xl border max-w-md mx-auto text-left text-xs space-y-1.5 ${
                isDark ? 'bg-slate-950/60 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-600 shadow-xs'
              }`}
            >
              <p className={`font-bold ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>Tips Pencarian:</p>
              <ul className="list-disc list-inside space-y-1 text-[11px]">
                <li>Masukkan nomor SPK lengkap (contoh: <span className="font-mono text-indigo-600 font-bold">SPK-202609-001</span> atau <span className="font-mono text-indigo-600 font-bold">SPK-202609-012</span>)</li>
                <li>Atau gunakan nomor Quotation / Invoice (contoh: <span className="font-mono text-indigo-600 font-bold">QTO-202609-001</span>)</li>
                <li>Atau ketikkan nomor WhatsApp yang terdaftar pada pesanan</li>
              </ul>
            </div>
          </div>
        ) : (
          <>
            {/* Order Card Summary */}
            <div
              className={`relative overflow-hidden rounded-3xl border p-6 sm:p-7 backdrop-blur-md shadow-xl space-y-5 transition-all ${
                isDark
                  ? 'border-slate-800/80 bg-slate-900/90 shadow-2xl'
                  : 'border-slate-200/90 bg-white/95 shadow-[0_12px_40px_rgba(0,0,0,0.04)] ring-1 ring-slate-100'
              }`}
            >
              <div className="absolute top-0 inset-x-0 h-1 bg-indigo-600" />

              {/* Header: SPK Tags, Qty, Title, Customer, Target */}
              <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`font-mono text-xs font-black px-3 py-1 rounded-xl border shadow-xs tracking-tight ${
                        isDark
                          ? 'text-indigo-300 bg-indigo-950/90 border-indigo-500/40'
                          : 'text-indigo-700 bg-indigo-50/90 border-indigo-200'
                      }`}
                    >
                      {order.spkNumber}
                    </span>
                    {order.quotationNumber && (
                      <span
                        className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-lg border ${
                          isDark
                            ? 'text-slate-400 bg-slate-800/60 border-slate-700'
                            : 'text-slate-600 bg-slate-100 border-slate-200'
                        }`}
                      >
                        {order.quotationNumber}
                      </span>
                    )}
                    <span
                      className={`flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-lg border shadow-xs ${
                        isDark
                          ? 'text-emerald-300 bg-emerald-950/80 border-emerald-500/30'
                          : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span>Live Sync Workshop Aktif</span>
                    </span>
                  </div>

                  <h2 className={`text-xl sm:text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {order.productType}
                  </h2>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Customer: <b className={isDark ? 'text-slate-200' : 'text-slate-800 font-bold'}>{order.customerName}</b> {order.organization ? `(${order.organization})` : ''}
                  </p>
                </div>

                <div className="sm:text-right flex flex-col items-start sm:items-end gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-xl border shadow-xs ${
                      isDark
                        ? 'text-slate-300 bg-slate-800/80 border-slate-700'
                        : 'text-slate-700 bg-slate-100 border-slate-200'
                    }`}
                  >
                    <span className="text-slate-400">Total:</span>
                    <span className="font-extrabold text-sm text-indigo-600 dark:text-indigo-400">{order.totalQty}</span>
                    <span className="text-slate-400">Pcs</span>
                  </span>

                  <div className="space-y-0.5">
                    {order.productionDelay?.hasDelay ? (
                      <div
                        className={`rounded-xl p-2 sm:text-right text-left border ${
                          isDark
                            ? 'bg-rose-950/70 border-rose-500/50'
                            : 'bg-rose-50 border-rose-200'
                        }`}
                      >
                        <span className={`text-[10px] line-through block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Target Awal: {formatDateIndo(order.productionDelay.originalDeadline || order.deadline || '')}
                        </span>
                        <span className="text-xs font-black text-amber-600 block">
                          Target Baru: {formatDateIndo(order.productionDelay.revisedDeadline || '')}
                        </span>
                      </div>
                    ) : (
                      <p className={`text-[11px] flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>Target Selesai:</span>
                        <b className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{formatDateIndo(order.deadline)}</b>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* BANNER JAM DAN TANGGAL SETIAP KALI UPDATE TRACKING ORDER */}
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl text-xs transition-all ${
                  isDark
                    ? 'bg-slate-900/80 border border-slate-800 shadow-inner'
                    : 'bg-slate-50/90 border border-slate-200 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border ${
                      isDark
                        ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/30'
                        : 'bg-indigo-100 text-indigo-700 border-indigo-200'
                    }`}
                  >
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <span className={`text-[10px] block font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Waktu Pembaruan Terakhir:
                    </span>
                    <span className={`font-semibold text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {latestTrackingTimestamp}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Status Estafet:
                  </span>
                  {(() => {
                    const stgDisplay = getStageDisplay(order.productionStatus);
                    return (
                      <span
                        className={`text-xs font-black px-3 py-1 rounded-xl border shadow-xs flex items-center gap-1.5 ${stgDisplay.badgeClass}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${stgDisplay.dotClass} animate-pulse`}></span>
                        <span>{stgDisplay.label}</span>
                      </span>
                    );
                  })()}
                </div>
              </div>

              {/* Banner Pemberitahuan Penyesuaian Jadwal Produksi jika ada kendala */}
              {order.productionDelay?.hasDelay && (
                <div
                  className={`rounded-2xl border-2 p-4 flex items-start gap-3.5 text-xs shadow-xl ring-1 ${
                    isDark
                      ? 'border-amber-500/60 bg-gradient-to-r from-amber-950/60 via-slate-950/90 to-rose-950/40 ring-amber-500/30'
                      : 'border-amber-300 bg-gradient-to-r from-amber-50 via-white to-rose-50 ring-amber-200'
                  }`}
                >
                  <div
                    className={`p-2.5 rounded-xl shrink-0 border animate-pulse ${
                      isDark
                        ? 'bg-amber-500/25 text-amber-400 border-amber-500/40'
                        : 'bg-amber-100 text-amber-700 border-amber-300'
                    }`}
                  >
                    <AlertCircle className="h-5 w-5" />
                  </div>
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2 flex-wrap justify-between">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-black text-sm ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                          Pemberitahuan Kendala Produksi & Revisi Deadline:
                        </span>
                        <span
                          className={`text-[10px] font-bold border px-2.5 py-0.5 rounded-full ${
                            isDark
                              ? 'bg-amber-500/25 text-amber-300 border-amber-500/40'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          Divisi {order.productionDelay.department} &bull; {order.productionDelay.reasonCategory}
                        </span>
                      </div>
                      <span className={`font-mono text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Dilaporkan: {order.productionDelay.reportedAt?.split('T')[0] || 'Hari ini'}
                      </span>
                    </div>
                    <p
                      className={`leading-relaxed text-xs font-medium p-2.5 rounded-xl border ${
                        isDark
                          ? 'text-slate-200 bg-slate-950/60 border-slate-800'
                          : 'text-slate-700 bg-white border-slate-200 shadow-2xs'
                      }`}
                    >
                      &ldquo;{order.productionDelay.description}&rdquo;
                    </p>
                    <div className="flex items-center justify-between flex-wrap gap-2 pt-1 font-mono text-xs">
                      <span className={`line-through ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Deadline Awal: {formatDateIndo(order.productionDelay.originalDeadline || order.deadline)}
                      </span>
                      <span
                        className={`font-black px-3 py-1 rounded-xl border ${
                          isDark
                            ? 'text-emerald-400 bg-emerald-950/80 border-emerald-500/50'
                            : 'text-emerald-700 bg-emerald-50 border-emerald-300 shadow-2xs'
                        }`}
                      >
                        Estimasi Selesai Baru: {formatDateIndo(order.productionDelay.revisedDeadline || '')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* KARTU RESMI SPK WORKSHOP & PERSETUJUAN (ACC) KONSUMEN                      */}
              {/* Wajib di-ACC konsumen sebelum pesanan diproses ke meja potong & jahit      */}
              {/* ========================================================================= */}
              <div
                className={`rounded-3xl border-2 p-5 sm:p-6 shadow-xl space-y-4 ring-1 transition-all ${
                  isDark
                    ? 'border-indigo-500/40 bg-gradient-to-b from-slate-900/95 via-indigo-950/30 to-slate-900/95 ring-indigo-500/20 shadow-2xl'
                    : 'border-indigo-200/90 bg-gradient-to-b from-white via-indigo-50/25 to-white ring-indigo-100 shadow-[0_10px_35px_rgba(0,0,0,0.04)]'
                }`}
              >
                {/* Header Kartu: Judul Dokumen & Status Badge Sah */}
                <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2.5 rounded-2xl border shrink-0 ${
                        isDark
                          ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-400'
                          : 'bg-indigo-50 border-indigo-200 text-indigo-600 shadow-xs'
                      }`}
                    >
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className={`text-sm sm:text-base font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          Lembar SPK Resmi Workshop ({order.spkNumber})
                        </h3>
                        <span
                          className={`rounded-full text-[10px] font-mono px-2.5 py-0.5 font-bold border ${
                            isDark
                              ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          Standar Industri A4
                        </span>
                      </div>
                      <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Surat Perintah Kerja resmi yang menjadi acuan potong, jahit, sablon/bordir, dan QC di pabrik.
                      </p>
                    </div>
                  </div>

                  {/* Status Badge SPK */}
                  <div className="flex items-center gap-2">
                    {(order.spkApprovalStatus === 'APPROVED' || order.designStatus === 'APPROVED' || isApproved) ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black border shadow-xs ${
                          isDark
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-emerald-500/20'
                            : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span>SPK Disetujui Konsumen</span>
                      </span>
                    ) : order.spkApprovalStatus === 'REVISION_REQUESTED' ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black border shadow-xs ${
                          isDark
                            ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                            : 'bg-rose-50 border-rose-300 text-rose-700'
                        }`}
                      >
                        <AlertTriangle className="h-4 w-4 text-rose-500" />
                        <span>REVISI SPK DIAJUKAN</span>
                      </span>
                    ) : (order.productionStatus === 'WAITING_APPROVAL' || order.designStatus === 'WAITING_APPROVAL' || Boolean(order.spkNotifiedAt)) ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black border shadow-xs animate-pulse ${
                          isDark
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                            : 'bg-amber-50 border-amber-300 text-amber-800'
                        }`}
                      >
                        <Clock className="h-4 w-4 text-amber-500" />
                        <span>MENUNGGU ACC KONSUMEN</span>
                      </span>
                    ) : order.productionStatus === 'WAITING_DESIGN' ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black border shadow-xs ${
                          isDark
                            ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                            : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                        }`}
                      >
                        <Palette className="h-4 w-4 text-indigo-600" />
                        <span>SEDANG DIRANCANG TIM DESAIN</span>
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black border shadow-xs ${
                          isDark
                            ? 'bg-slate-800 border-slate-700 text-slate-300'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <Clock className="h-4 w-4 text-slate-500" />
                        <span>MENUNGGU VERIFIKASI DP 50%</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Banner Penjelasan Sesuai Status ACC */}
                {(order.spkApprovalStatus === 'APPROVED' || order.designStatus === 'APPROVED' || isApproved) ? (
                  <div
                    className={`rounded-2xl border p-3.5 text-xs space-y-1 ${
                      isDark
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                        : 'bg-emerald-50/90 border-emerald-200 text-emerald-900 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      <span className={`font-black ${isDark ? 'text-white' : 'text-emerald-900'}`}>
                        Persetujuan SPK & Desain Terverifikasi Resmi
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${isDark ? 'text-emerald-300/80' : 'text-emerald-700'}`}>
                      Lembar SPK dan desain telah disetujui sah oleh <b>{order.spkApprovedBy || order.customerName}</b> pada <b>{order.spkApprovedAt || 'hari ini'}</b>. Workshop AL HIJAZ GARMENT telah meneruskan pesanan ini ke antrean produksi (Cutting & Produksi).
                    </p>
                  </div>
                ) : order.spkApprovalStatus === 'REVISION_REQUESTED' ? (
                  <div
                    className={`rounded-2xl border p-3.5 text-xs space-y-1 ${
                      isDark
                        ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                        : 'bg-rose-50/90 border-rose-200 text-rose-900 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
                      <span className={`font-black ${isDark ? 'text-white' : 'text-rose-900'}`}>
                        Catatan Revisi SPK Sedang Ditindaklanjuti
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${isDark ? 'text-rose-300/80' : 'text-rose-700'}`}>
                      Catatan revisi Anda: <i>&ldquo;{order.spkRevisionNotes || '-'}&rdquo;</i>. Tim Admin & Desain sedang menyesuaikan spesifikasi SPK. Kami akan segera memperbarui dokumen untuk Anda periksa kembali.
                    </p>
                  </div>
                ) : (order.productionStatus === 'WAITING_APPROVAL' || order.designStatus === 'WAITING_APPROVAL' || Boolean(order.spkNotifiedAt)) ? (
                  <div
                    className={`rounded-2xl border p-3.5 text-xs space-y-1 ${
                      isDark
                        ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                        : 'bg-amber-50/90 border-amber-200 text-amber-900 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                      <span className={`font-black ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                        Wajib ACC Sebelum Produksi Dimulai:
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-300' : 'text-amber-950/80'}`}>
                      SOP Workshop AL HIJAZ GARMENT mewajibkan konsumen memeriksa lembar rincian SPK (spesifikasi kain, ukuran, dan posisi bordir/sablon). Jika rincian sudah sesuai, silakan klik tombol <b>&quot;Setujui & ACC SPK (Verifikasi WA)&quot;</b> di bawah.
                    </p>
                  </div>
                ) : order.productionStatus === 'WAITING_DESIGN' ? (
                  <div
                    className={`rounded-2xl border p-3.5 text-xs space-y-1 ${
                      isDark
                        ? 'bg-indigo-950/30 border-indigo-500/40 text-indigo-200'
                        : 'bg-indigo-50/90 border-indigo-200 text-indigo-900 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Palette className="h-4 w-4 text-indigo-600 shrink-0" />
                      <span className={`font-black ${isDark ? 'text-indigo-300' : 'text-indigo-800'}`}>
                        Desain Mockup Sedang Dikerjakan:
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-300' : 'text-indigo-950/80'}`}>
                      Tim Desainer AL HIJAZ sedang merancang visual mockup 2D/3D & lembar spesifikasi pesanan Anda. Tombol persetujuan (ACC) akan aktif otomatis segera setelah tim desain selesai merancang.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`rounded-2xl border p-3.5 text-xs space-y-1 ${
                      isDark
                        ? 'bg-slate-900/50 border-slate-800 text-slate-200'
                        : 'bg-slate-50 border-slate-200 text-slate-800 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-500 shrink-0" />
                      <span className={`font-black ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
                        Menunggu Verifikasi Pembayaran DP:
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      Pesanan telah dicatat dalam antrean workshop AL HIJAZ. Pengerjaan desain visual akan langsung dimulai setelah verifikasi pembayaran DP minimal 50%.
                    </p>
                  </div>
                )}

                {/* AREA TINDAKAN / AKSI DOKUMEN & ACC (Struktur Bersih 2 Level) */}
                <div className="space-y-3 pt-1">
                  {/* LEVEL 1: AKSI UTAMA PERSETUJUAN (ACC / REVISI) */}
                  {!(order.spkApprovalStatus === 'APPROVED' || order.designStatus === 'APPROVED' || isApproved) && (order.productionStatus === 'WAITING_APPROVAL' || order.designStatus === 'WAITING_APPROVAL' || Boolean(order.spkNotifiedAt)) ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleOpenAccModal}
                        className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
                        title="Setujui lembar SPK dan izinkan workshop memulai proses produksi"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Setujui & ACC SPK (Verifikasi WA)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsSpkRevisionOpen(!isSpkRevisionOpen)}
                        className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs border transition-all cursor-pointer active:scale-95 shadow-xs ${
                          isDark
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                        }`}
                        title="Ajukan catatan perbaikan atau koreksi sebelum SPK diproduksi"
                      >
                        <MessageSquare className="h-4 w-4 text-slate-400" />
                        <span>Ajukan Catatan Revisi</span>
                      </button>
                    </div>
                  ) : null}

                  {/* LEVEL 2: DOKUMEN VIEWER & CETAK TOOLBAR (Rapi & Sejajar) */}
                  <div className={`flex flex-wrap items-center gap-2 pt-1 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className={`text-[11px] font-bold mr-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Dokumen Resmi:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoTriggerSpkPrint(false);
                        setIsSpkModalOpen(true);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs border transition-all cursor-pointer shadow-xs active:scale-95 ${
                        isDark
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 shadow-2xs'
                      }`}
                      title="Buka dokumen SPK resmi di layar untuk memeriksa rincian lengkap"
                    >
                      <FileText className="h-3.5 w-3.5 text-indigo-500" />
                      <span>Buka Lembar SPK</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAutoTriggerSpkPrint(true);
                        setIsSpkModalOpen(true);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs border transition-all cursor-pointer shadow-xs active:scale-95 ${
                        isDark
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 shadow-2xs'
                      }`}
                      title="Download dan cetak lembar SPK format A4 PDF"
                    >
                      <Printer className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Cetak SPK A4</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsInvoiceModalOpen(true)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-xs active:scale-95 ${
                        isDark
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs'
                      }`}
                      title="Buka Lembar Faktur Invoice PDF A4 Resmi"
                    >
                      <Receipt className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Lihat Faktur Invoice</span>
                    </button>
                  </div>
                </div>

                {/* Form Catatan Revisi SPK (Collapsible) */}
                {isSpkRevisionOpen && order.spkApprovalStatus !== 'APPROVED' && (
                  <form
                    onSubmit={handleSendSpkRevision}
                    className={`rounded-2xl p-4 border space-y-3 animate-in fade-in ${
                      isDark ? 'bg-slate-950 border-amber-500/40' : 'bg-white border-amber-300 shadow-sm'
                    }`}
                  >
                    <label className={`block text-xs font-bold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                      Tuliskan Rincian SPK yang Ingin Direvisi / Disesuaikan:
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={spkRevisionText}
                      onChange={(e) => setSpkRevisionText(e.target.value)}
                      placeholder="Contoh: Mohon jumlah size XL ditambah 2 pcs kurangi size M 2 pcs, warna kain diganti Navy Blue, dan posisi bordir dada kiri digeser 1 cm..."
                      className={`w-full rounded-xl border p-3 text-xs focus:outline-none transition-all ${
                        isDark
                          ? 'border-slate-700 bg-slate-900 text-white placeholder-slate-500 focus:border-amber-500'
                          : 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-100'
                      }`}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsSpkRevisionOpen(false)}
                        className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                          isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmittingSpkAction}
                        className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-5 py-2 shadow-md shadow-amber-500/20 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{isSubmittingSpkAction ? 'Mengirim...' : 'Kirim Catatan Revisi SPK'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Product Specifications */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {/* Bahan Baku */}
                <div
                  className={`rounded-2xl p-3 border transition-all ${
                    isDark
                      ? 'bg-slate-950/70 border-slate-800/80'
                      : 'bg-slate-50/90 border-slate-200/90 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-slate-400 dark:text-slate-500">
                    <Layers className="h-3.5 w-3.5 text-indigo-500" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Bahan Baku</span>
                  </div>
                  <span className={`font-black text-xs block truncate ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>
                    {order.fabricType}
                  </span>
                </div>

                {/* Warna Kain */}
                <div
                  className={`rounded-2xl p-3 border transition-all ${
                    isDark
                      ? 'bg-slate-950/70 border-slate-800/80'
                      : 'bg-slate-50/90 border-slate-200/90 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-slate-400 dark:text-slate-500">
                    <Palette className="h-3.5 w-3.5 text-indigo-500" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Warna Kain</span>
                  </div>
                  <span className={`font-black text-xs block truncate ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>
                    {order.fabricColor}
                  </span>
                </div>

                {/* Model Lengan */}
                <div
                  className={`rounded-2xl p-3 border transition-all ${
                    isDark
                      ? 'bg-slate-950/70 border-slate-800/80'
                      : 'bg-slate-50/90 border-slate-200/90 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-slate-400 dark:text-slate-500">
                    <Shirt className="h-3.5 w-3.5 text-indigo-500" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Model Lengan</span>
                  </div>
                  <span className={`font-black text-xs block truncate ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>
                    {order.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'}
                  </span>
                </div>

                {/* Aplikasi Grafis */}
                <div
                  className={`rounded-2xl p-3 border transition-all ${
                    isDark
                      ? 'bg-slate-950/70 border-slate-800/80'
                      : 'bg-slate-50/90 border-slate-200/90 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-slate-400 dark:text-slate-500">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Aplikasi Grafis</span>
                  </div>
                  <span className={`font-black text-xs block truncate ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>
                    {order.applicationType}
                  </span>
                </div>
              </div>

              {/* Size Matrix */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className={`text-[11px] font-bold mr-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Rincian Ukuran:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {order.sizes.map((s) => (
                    <span
                      key={s.size}
                      className={`rounded-xl border px-2.5 py-1 text-xs font-mono shadow-2xs flex items-center gap-1 transition-all ${
                        isDark
                          ? 'bg-slate-800/80 border-slate-700/60 text-slate-300'
                          : 'bg-white border-slate-200 text-slate-800 shadow-xs'
                      }`}
                    >
                      <span className="font-bold text-slate-400 dark:text-slate-500">{s.size}:</span>
                      <span className={`font-black ${isDark ? 'text-white' : 'text-indigo-600'}`}>{s.qty}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Pengiriman & Ongkir */}
              <div
                className={`rounded-2xl border p-4 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all ${
                  isDark
                    ? 'border-slate-800 bg-slate-950/60'
                    : 'border-slate-200/90 bg-slate-50/80 shadow-2xs'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 shrink-0">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div>
                    <span className={`font-black text-xs block ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      Kurir Ekspedisi: {order.shippingCourier || 'Ambil ke Kantor / Ekspedisi'}
                    </span>
                    <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Wilayah: {order.destinationRegion?.replace(/_/g, ' ') || 'Bandung'} &bull; Est. Berat: {order.estimatedWeightKg || 1} Kg
                    </span>
                  </div>
                </div>
                <div className="sm:text-right">
                  <span className={`text-[10px] block font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Metode Ongkir:
                  </span>
                  <span className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    {(order.shippingPaymentMethod as string) === 'COD' || (order.shippingPaymentMethod as string) === 'COD_ONGKIR' ? 'Ongkir Bayar di Tempat (COD)' : 'Ongkir Dibayar di Awal'}
                  </span>
                </div>
              </div>

          {/* Kartu Status Resi Ekspedisi & Pengiriman */}
          {Boolean(order.trackingNumber || (order as any).shippingTrackingNumber || (order as any).resiNumber) && (
            <div
              className={`rounded-2xl border p-4 text-xs space-y-2.5 transition-all ${
                isDark
                  ? 'border-emerald-500/30 bg-emerald-950/20'
                  : 'border-emerald-200 bg-emerald-50/70 shadow-xs'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 block">
                      Paket Telah Diserahkan ke Ekspedisi
                    </span>
                    <span className={`text-sm font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {order.shippingCourier || order.courier || 'Ekspedisi Pengiriman'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className={`px-3 py-1.5 rounded-xl border font-mono font-bold text-xs select-all ${
                    isDark ? 'bg-slate-900 border-slate-700 text-emerald-400' : 'bg-white border-slate-300 text-emerald-700'
                  }`}>
                    {order.trackingNumber || (order as any).shippingTrackingNumber || (order as any).resiNumber}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const resi = order.trackingNumber || (order as any).shippingTrackingNumber || (order as any).resiNumber;
                      if (resi) {
                        navigator.clipboard.writeText(resi);
                        alert(`Nomor Resi (${resi}) berhasil disalin ke clipboard!`);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
                    title="Salin Nomor Resi"
                  >
                    <span>Salin</span>
                  </button>
                  <a
                    href={`https://cekresi.com/?noresi=${encodeURIComponent(
                      order.trackingNumber || (order as any).shippingTrackingNumber || (order as any).resiNumber || ''
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                    title="Cek di Website Ekspedisi"
                  >
                    <span>Lacak Web</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

          {/* ========================================================================= */}
          {/* KARTU TAGIHAN INVOICE & PELUNASAN KONSUMEN (AI OCR AUTO-VERIFICATION)      */}
          {/* HANYA MUNCUL SETELAH BERES QC & FINISHING (Tahap WAITING_FINAL_PAYMENT / WAITING_SHIPPING / COMPLETED) */}
          {/* Selama proses Desain s/d QC tidak dimunculkan tagihan pelunasan           */}
          {/* ========================================================================= */}
          {order && ['WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'].includes(order.productionStatus) && (
            <div
              id="payment-section"
              className={`rounded-3xl border-2 p-5 sm:p-6 shadow-xl space-y-5 ring-1 transition-all ${
                isDark
                  ? 'border-emerald-500/40 bg-gradient-to-b from-slate-900/95 via-emerald-950/20 to-slate-900/95 ring-emerald-500/20 shadow-2xl'
                  : 'border-emerald-200/90 bg-gradient-to-b from-white via-emerald-50/30 to-white ring-emerald-100 shadow-[0_10px_35px_rgba(0,0,0,0.04)]'
              }`}
            >
              {/* Header Kartu */}
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2.5 rounded-2xl border shrink-0 ${
                      isDark
                        ? 'bg-emerald-600/20 border-emerald-500/30 text-emerald-400'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-600 shadow-xs'
                    }`}
                  >
                    <Receipt className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className={`text-sm sm:text-base font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Tagihan Invoice & Pelunasan Pesanan
                      </h3>
                      <span
                        className={`rounded-full text-[10px] font-bold px-2.5 py-0.5 border ${
                          order.paymentStatus === 'PAID' || (order.remainingAmount ?? 0) <= 0
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                        }`}
                      >
                        {order.paymentStatus === 'PAID' || (order.remainingAmount ?? 0) <= 0
                          ? 'STATUS: LUNAS'
                          : 'MENUNGGU PELUNASAN'}
                      </span>
                    </div>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {order.paymentStatus === 'PAID' || (order.remainingAmount ?? 0) <= 0
                        ? 'Pembayaran pelunasan telah lunas. Pesanan Anda siap dikirim oleh Tim Ekspedisi.'
                        : 'Pakaian telah lolos uji QC & packing. Selesaikan pelunasan agar paket langsung diserahkan ke kurir pengiriman.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsInvoiceModalOpen(true)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-xs active:scale-95 ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                  title="Buka Lembar Faktur Invoice PDF A4 Resmi"
                >
                  <FileText className="h-4 w-4 text-indigo-600" />
                  <span>Lihat / Cetak Invoice (A4)</span>
                </button>
              </div>

              {/* Rincian Finansial & Rekening BCA Resmi (Hanya BCA sesuai permintaan) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Kolom Kiri: Rincian Angka Faktur */}
                <div
                  className={`rounded-2xl p-4 border space-y-2.5 text-xs ${
                    isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Total Nilai SPK:</span>
                    <span className={`font-mono font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      {formatRupiah(order.totalPrice || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                      {order.payments && order.payments.length > 1 ? 'Total Uang Muka (DP Masuk):' : 'Uang Muka (DP):'}
                    </span>
                    <span className="font-mono font-bold text-emerald-600">
                      {formatRupiah(order.dpAmount || 0)} (Terbayar)
                    </span>
                  </div>
                  {order.payments && order.payments.length > 1 && (
                    <div className="pl-2 border-l-2 border-emerald-400 space-y-0.5 text-[10px]">
                      {order.payments.map((p, idx) => (
                        <div key={p.id || idx} className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                          <span>{p.title || `DP Termin ${idx + 1}`}:</span>
                          <span className="font-mono font-bold text-emerald-600">{formatRupiah(p.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className={`pt-2 border-t flex items-center justify-between ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <span className={`font-black text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      Sisa Tagihan Pelunasan:
                    </span>
                    <span className="font-mono font-black text-base text-rose-600 dark:text-rose-400">
                      {formatRupiah(order.remainingAmount ?? Math.max(0, (order.totalPrice || 0) - (order.dpAmount || 0)))}
                    </span>
                  </div>
                </div>

                {/* Kolom Kanan: Rekening Resmi Pembayaran (HANYA BCA!) */}
                <div
                  className={`rounded-2xl p-4 border space-y-2 text-xs ${
                    isDark ? 'bg-indigo-950/30 border-indigo-500/30' : 'bg-blue-50/80 border-blue-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-blue-700 dark:text-blue-300 text-[11px] uppercase tracking-wider">
                      Rekening Resmi Pembayaran (BCA)
                    </span>
                    <span className="text-[10px] font-bold text-blue-600 bg-blue-100 dark:bg-blue-950/80 dark:text-blue-300 px-2 py-0.5 rounded-md">
                      BCA Verified
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="font-mono font-black text-base sm:text-lg text-slate-900 dark:text-white tracking-wider">
                        2833-303-856
                      </p>
                      <p className="text-[10px] font-bold text-slate-600 dark:text-slate-400 mt-0.5">
                        a.n AL HIJAZ GARMENT
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText('2833303856');
                        setCopyFeedback(true);
                        setTimeout(() => setCopyFeedback(false), 2500);
                      }}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-xs active:scale-95 ${
                        copyFeedback
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      {copyFeedback ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copyFeedback ? 'Tersalin' : 'Salin Rekening'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Formulir Upload Bukti Transfer & Auto-Verifikasi AI OCR */}
              {!(order.paymentStatus === 'PAID' || (order.remainingAmount ?? 0) <= 0) && (
                <div
                  className={`rounded-2xl p-4 sm:p-5 border space-y-3 ${
                    isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className={`text-xs sm:text-sm font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Unggah Bukti Transfer Pelunasan
                      </h4>
                      <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Lampirkan tangkapan layar (screenshot) m-Banking BCA atau foto struk transfer ATM.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/80 dark:text-indigo-300 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      <span>AI Auto-Detect</span>
                    </span>
                  </div>

                  {/* Input File & Preview dengan AI OCR & Validasi Fleksibel */}
                  {payProofImage ? (
                    <div className="space-y-3">
                      <div className={`flex flex-col sm:flex-row items-center gap-3 p-3 rounded-xl border transition-all ${
                        isScanningProof 
                          ? 'border-indigo-200 bg-indigo-50/60 dark:bg-indigo-950/30' 
                          : isProofExactMatch
                          ? 'border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/30'
                          : 'border-amber-200 bg-amber-50/60 dark:bg-amber-950/30'
                      }`}>
                        <img
                          src={payProofImage}
                          alt="Bukti Transfer"
                          className="w-20 h-20 object-cover rounded-lg border border-slate-200 bg-white shrink-0 shadow-sm"
                        />
                        <div className="flex-1 min-w-0 text-xs">
                          {isScanningProof ? (
                            <div className="space-y-1">
                              <p className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5 animate-pulse">
                                <Sparkles className="h-3.5 w-3.5 text-indigo-600 animate-spin" />
                                <span>Sedang Memindai Struk Transfer (AI Multi-Bank OCR)...</span>
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Sistem mengenali struk semua bank & e-wallet Indonesia serta mencocokkan nominal.
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2">
                                <p className={`font-black text-xs ${
                                  isProofExactMatch 
                                    ? 'text-emerald-900 dark:text-emerald-200' 
                                    : 'text-amber-900 dark:text-amber-200'
                                }`}>
                                  {isProofExactMatch 
                                    ? 'Hasil Scan: Bukti Transfer Terverifikasi Valid' 
                                    : 'Hasil Scan: Bukti Struk Terlampir'}
                                </p>
                                {scannedBankName && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                    {scannedBankName}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] text-slate-500">Nominal Terbaca:</span>
                                <span className={`font-mono font-black text-xs px-2.5 py-1 rounded-lg border ${
                                  isProofExactMatch
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900 dark:text-emerald-200 dark:border-emerald-700'
                                    : scannedProofAmount
                                    ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900 dark:text-amber-200 dark:border-amber-700'
                                    : 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                }`}>
                                  {scannedProofAmount ? formatRupiah(scannedProofAmount) : 'Verifikasi Manual'}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPayProofImage('');
                            setPayAmountInput(0);
                            setScannedProofAmount(null);
                            setScannedBankName('');
                            setIsProofExactMatch(false);
                            setProofWarning(null);
                            setProofValidationError(null);
                          }}
                          className="text-xs text-rose-600 hover:text-rose-700 hover:underline font-bold cursor-pointer shrink-0 py-1 px-2"
                        >
                          Ganti Foto
                        </button>
                      </div>

                      {/* Banner Notifikasi Terverifikasi Otomatis */}
                      {isProofExactMatch && scannedProofAmount !== null && (
                        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 animate-in fade-in">
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                          <div className="text-xs flex-1">
                            <p className="font-bold text-emerald-900 dark:text-emerald-100">
                              Nominal Transfer Terverifikasi Valid 100%
                            </p>
                            <p className="text-[11px] mt-0.5">
                              Nominal struk ({formatRupiah(scannedProofAmount)}) cocok persis dengan sisa tagihan pesanan. Silakan klik tombol konfirmasi untuk meneruskan ke divisi pengiriman.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Banner Peringatan / Penjelasan Ramah (Bukan Hard-Block) */}
                      {proofWarning && !isProofExactMatch && (
                        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-300 dark:bg-amber-950/40 dark:border-amber-700 text-amber-900 dark:text-amber-200 animate-in fade-in">
                          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                          <div className="text-xs flex-1 space-y-1">
                            <p className="font-bold text-amber-900 dark:text-amber-100">
                              Konfirmasi Nominal Pelunasan
                            </p>
                            <p className="text-[11px] leading-relaxed">
                              {proofWarning}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Banner Error Teknis (Jika file corrupt atau jaringan bermasalah) */}
                      {proofValidationError && (
                        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-300 dark:bg-rose-950/40 dark:border-rose-700 text-rose-800 dark:text-rose-200 animate-in fade-in">
                          <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                          <div className="text-xs flex-1">
                            <p className="font-bold text-rose-900 dark:text-rose-100">Pemberitahuan</p>
                            <p className="text-[11px] mt-0.5">{proofValidationError}</p>
                          </div>
                        </div>
                      )}

                      {/* Input Konfirmasi Nominal Transfer */}
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                          <span>Nominal Transfer yang Dikonfirmasi:</span>
                          <span className="text-[10px] text-slate-500 font-normal">Sisa tagihan: {formatRupiah(order.remainingAmount ?? 0)}</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-slate-500">Rp</span>
                          <input
                            type="number"
                            value={payAmountInput || ''}
                            onChange={(e) => setPayAmountInput(Number(e.target.value) || 0)}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            placeholder="Masukkan nominal transfer"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className={`flex flex-col items-center justify-center p-5 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                      isDark
                        ? 'border-slate-700 bg-slate-900/60 hover:bg-slate-900 hover:border-emerald-500'
                        : 'border-slate-300 bg-slate-50/60 hover:bg-emerald-50/40 hover:border-emerald-400'
                    }`}>
                      <Camera className="h-6 w-6 text-slate-400 mb-1" />
                      <span className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                        Pilih / Ambil Foto Struk Transfer
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">Mendukung semua bank (BCA, Mandiri, BRI, BNI, dsb), QRIS & e-Wallet</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleProofFileSelected}
                      />
                    </label>
                  )}

                  {/* Tombol Konfirmasi Tanpa Pemblokiran Kaku */}
                  {payProofImage && (
                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={handleSubmitPaymentProof}
                        disabled={
                          isSubmittingPayment || 
                          isScanningProof || 
                          !payProofImage || 
                          payAmountInput <= 0
                        }
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md shadow-emerald-600/25 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-400 active:scale-95"
                      >
                        {isSubmittingPayment ? (
                          <>
                            <Sparkles className="h-4 w-4 animate-spin" />
                            <span>Memproses Pelunasan...</span>
                          </>
                        ) : isScanningProof ? (
                          <>
                            <Sparkles className="h-4 w-4 animate-spin" />
                            <span>Sedang Memindai Struk...</span>
                          </>
                        ) : isProofExactMatch ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Kirim & Konfirmasi Pelunasan (Auto-Verified)</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Kirim & Konfirmasi Pelunasan</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Notifikasi Pembayaran Berhasil */}
              {paymentSuccessFeedback && (
                <div className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-start gap-2.5 animate-in fade-in">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-black text-xs">Pelunasan Berhasil Dikonfirmasi!</p>
                    <p className="text-[11px] font-medium mt-0.5 leading-relaxed">
                      {paymentSuccessFeedback}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

        {/* 10-Stage Progress Timeline */}
        <div
          className={`rounded-3xl border p-6 backdrop-blur-md shadow-xl space-y-6 transition-all ${
            isDark
              ? 'border-slate-800/80 bg-slate-900/90 shadow-2xl'
              : 'border-slate-200/90 bg-white/95 shadow-[0_10px_35px_rgba(0,0,0,0.04)] ring-1 ring-slate-100'
          }`}
        >
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 gap-2 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <div>
              <h3 className={`text-base font-black flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <Clock className="h-4 w-4 text-indigo-500" />
                <span>Tahapan Estafet Produksi Workshop (10 Tahap)</span>
              </h3>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Progres saat ini: <b className="text-indigo-600">{order.productionStatus === 'WAITING_APPROVAL' ? 'Menunggu ACC Desain & SPK' : (stages[currentStageIndex]?.label || 'Proses Pengerjaan')}</b>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full text-xs font-bold px-3 py-1 border shadow-xs ${
                  isDark
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}
              >
                Tahap {Math.max(1, currentStageIndex + 1)} dari 10
              </span>
            </div>
          </div>

          <div className={`relative pl-6 sm:pl-8 space-y-7 border-l-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
            {stages.map((stg, idx) => {
              // Jika pesanan sudah melakukan verifikasi DP (DP_PAID / PAID / dpAmount > 0 atau tahap > 0),
              // maka tahap WAITING_DP (idx 0) PASTI berstatus SELESAI (isPast), bukan antrean yang belum dikerjakan!
              const isDpDone = stg.key === 'WAITING_DP' && (
                order.paymentStatus === 'DP_PAID' || 
                order.paymentStatus === 'PAID' || 
                (order.dpAmount || 0) > 0 ||
                currentStageIndex > 0
              );

              const isPast = (idx < currentStageIndex) || isDpDone;
              const isCurrent = (idx === currentStageIndex) && !isDpDone;
              const isFuture = (idx > currentStageIndex) && !isDpDone;
              const IconComp = stg.icon;

              // Tanggal dan jam update estafet per divisi
              const stagePhotos = allOrderPhotos.filter((p) => {
                if (p.stage !== stg.key) return false;
                // Proteksi privasi sekunder: filter ketat nota belanja & kuitansi modal workshop agar tidak bocor ke konsumen
                const cap = (p.caption || '').toLowerCase();
                const url = (p.photoUrl || (p as any).url || '').toLowerCase();
                const id = (p.id || '').toLowerCase();
                const isNotaOrReceipt = (
                  id.includes('proof-nota-') ||
                  id.includes('receipt') ||
                  url.includes('nota') ||
                  url.includes('/receipts/') ||
                  url.includes('receipt_') ||
                  url.includes('0e4fd6a3a462') ||
                  /bukti nota|nota belanja|nota pembelian|struk belanja|bon belanja|faktur pembelian|kuitansi belanja/i.test(cap) ||
                  (stg.key === 'WAITING_PURCHASING' && /nota|receipt|struk|kuitansi|kwitansi|bon|faktur/i.test(cap))
                );
                return !isNotaOrReceipt;
              });
              
              // KUNCI SINKRONISASI 100%:
              // Prioritaskan foto bukti fisik aktual terbaru yang memiliki timestamp valid
              const latestPhotoWithTs = [...stagePhotos].reverse().find((p) => {
                const ts = p.timestamp ? formatTrackingDisplayTimestamp(p.timestamp) : '';
                return Boolean(ts);
              });
              const photoTimestamp = latestPhotoWithTs ? formatTrackingDisplayTimestamp(latestPhotoWithTs.timestamp) : undefined;

              const stageTimestamp =
                photoTimestamp ||
                (order.stageTimestamps?.[stg.key] ? formatTrackingDisplayTimestamp(order.stageTimestamps[stg.key]) : undefined) ||
                (isCurrent ? formatTrackingDisplayTimestamp(latestTrackingTimestamp) : undefined) ||
                (stg.key === 'WAITING_DP' && order.orderDate ? formatTrackingDisplayTimestamp(`${order.orderDate}, 09:00 WIB`) : undefined);

              return (
                <div key={stg.key} className="relative group">
                  {/* Bullet Marker */}
                  <div
                    className={`absolute -left-[31px] sm:-left-[39px] top-0 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border-2 transition-all ${
                      isPast
                        ? 'bg-emerald-500 border-emerald-400 text-white shadow-md shadow-emerald-500/30'
                        : isCurrent
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-500/40 ring-4 ring-indigo-500/20 animate-pulse'
                        : isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-500'
                        : 'bg-slate-100 border-slate-300 text-slate-400'
                    }`}
                  >
                    {isPast ? <Check className="h-4 w-4 stroke-[3]" /> : <IconComp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                  </div>

                  <div className="space-y-1.5 pb-2">
                    {/* Header bar: Nama Tahap, Status, dan Waktu Update Estafet */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4
                          className={`text-sm font-bold ${
                            isPast
                              ? isDark ? 'text-slate-200' : 'text-slate-800'
                              : isCurrent
                              ? 'text-indigo-600 text-base font-black'
                              : isDark ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {stg.label}
                        </h4>
                        {isCurrent && (
                          <span
                            className={`rounded-full text-[10px] font-bold px-2 py-0.5 border animate-pulse shadow-xs ${
                              isDark
                                ? 'bg-indigo-500/30 text-indigo-300 border-indigo-500/40'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            Sedang Berjalan
                          </span>
                        )}
                        {isPast && (
                          <span
                            className={`text-[10px] font-semibold flex items-center gap-0.5 px-2 py-0.5 rounded-full border shadow-2xs ${
                              isDark
                                ? 'text-emerald-400 bg-emerald-950/40 border-emerald-500/30'
                                : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                            }`}
                          >
                            ✓ Selesai
                          </span>
                        )}
                        {isFuture && (
                          <span className={`text-[10px] font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                            Antrean Estafet
                          </span>
                        )}
                      </div>

                      {/* Penayangan Tanggal & Jam Update Estafet Sesuai Bukti Selesai */}
                      {isPast ? (
                        stageTimestamp ? (
                          <div className="flex items-center gap-1">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                                isDark
                                  ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/30 shadow-sm'
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 shadow-2xs'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                              <span className="font-bold">
                                {STAGE_COMPLETION_LABELS[stg.key] || `Selesai ${stg.label}`} pada <span className="font-mono">{stageTimestamp}</span>
                              </span>
                            </span>
                          </div>
                        ) : (
                          <span className={`text-[10px] font-mono ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
                            ✓ Selesai
                          </span>
                        )
                      ) : isCurrent ? (
                        <div className="flex items-center gap-1">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                              isDark
                                ? 'bg-indigo-950/90 text-indigo-300 border-indigo-500/40 shadow-sm ring-1 ring-indigo-500/30'
                                : 'bg-indigo-50 text-indigo-800 border-indigo-200 shadow-2xs ring-1 ring-indigo-200'
                            }`}
                          >
                            <Clock className="h-3.5 w-3.5 text-indigo-500 animate-pulse shrink-0" />
                            <span className="font-bold">
                              Sedang Dikerjakan{stageTimestamp ? ` sejak ` : ''}
                              {stageTimestamp && <span className="font-mono">{stageTimestamp}</span>}
                            </span>
                          </span>
                        </div>
                      ) : (
                        <span className={`text-[10px] font-mono ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
                          Menunggu Giliran Antrean
                        </span>
                      )}
                    </div>

                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{stg.desc}</p>

                    {/* Foto Bukti Pengerjaan Per Tahap atau Status/Placeholder Netral */}
                    {stagePhotos.length > 0 ? (
                      <div
                        className={`mt-3 p-3 rounded-2xl border space-y-2.5 transition-all ${
                          isDark
                            ? 'bg-slate-950/80 border-slate-800/90'
                            : 'bg-slate-50/90 border-slate-200 shadow-2xs'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs flex-wrap gap-1.5">
                          <span
                            className={`font-bold flex items-center gap-1.5 ${
                              isPast
                                ? 'text-emerald-600'
                                : isCurrent
                                ? 'text-indigo-600'
                                : isDark ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            <Camera className={`h-3.5 w-3.5 ${isPast ? 'text-emerald-500' : isCurrent ? 'text-indigo-500' : 'text-slate-400'}`} />
                            <span>{stagePhotos.length} Foto Bukti Fisik {isPast ? 'Terverifikasi' : isCurrent ? '(Proses Berjalan)' : 'Standar SOP'}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-mono hidden sm:inline ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              Klik foto untuk Pan & Zoom
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setPhotoUploadModalStage(stg.key as WorkflowStage);
                                setIsPhotoUploadModalOpen(true);
                              }}
                              className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                                isDark
                                  ? 'bg-slate-900 hover:bg-slate-800 text-indigo-300 border-slate-700'
                                  : 'bg-white hover:bg-indigo-50 text-indigo-700 border-slate-200'
                              }`}
                              title="Unggah / Tambah Foto Bukti Fisik Tambahan"
                            >
                              <Camera className="h-3 w-3 text-indigo-500" />
                              <span>+ Foto</span>
                            </button>
                          </div>
                        </div>

                        {/* Thumbnail Ringkas (Ukuran 80px - 110px, Terjaga Proporsi & Object-Cover) */}
                        <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                          {stagePhotos.map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => openLightboxAtPhoto(sp)}
                              className={`group/photo relative w-20 h-28 sm:w-24 sm:h-32 rounded-xl overflow-hidden border transition-all shadow-md hover:scale-[1.03] active:scale-95 text-left cursor-pointer shrink-0 ${
                                isDark
                                  ? 'border-slate-700/80 bg-slate-900 hover:border-indigo-400 hover:ring-2 hover:ring-indigo-500/40'
                                  : 'border-slate-200 bg-white hover:border-indigo-500 hover:ring-2 hover:ring-indigo-200'
                              }`}
                              title={`${sp.caption} - Klik perbesar (Pan & Zoom)`}
                            >
                              <img
                                src={sp.photoUrl}
                                alt={sp.caption}
                                onError={() => handlePhotoError(sp.photoUrl)}
                                className="w-full h-full object-cover group-hover/photo:scale-105 transition-transform duration-200"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/20 group-hover/photo:opacity-80 transition-opacity" />
                              <div className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/80 text-white opacity-0 group-hover/photo:opacity-100 transition-opacity shadow-xs">
                                <Maximize2 className="h-3 w-3" />
                              </div>
                              <div className="absolute bottom-1.5 left-1.5 right-1.5">
                                <p className="text-[9px] text-white font-medium line-clamp-1 leading-tight">{sp.caption}</p>
                                <div className="flex items-center justify-between text-[8px] text-slate-300 font-mono mt-0.5">
                                  <span className="truncate">{sp.operatorName?.split(' ')[0] || 'Operator'}</span>
                                  {sp.timestamp && (
                                    <span className="text-emerald-300 font-bold shrink-0 ml-1">
                                      {isPast ? 'Selesai: ' : ''}{formatTrackingDisplayTimestamp(sp.timestamp)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : isPast || isCurrent ? (
                      <div
                        className={`mt-2.5 px-3 py-2.5 rounded-xl border flex items-center justify-between text-xs flex-wrap gap-2 ${
                          isDark
                            ? 'bg-slate-950/40 border-slate-800/60 text-slate-400'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-[11px]">
                          <div
                            className={`h-6 w-6 rounded-lg flex items-center justify-center shrink-0 border ${
                              isDark ? 'bg-slate-900 border-slate-800 text-slate-500' : 'bg-white border-slate-200 text-slate-400'
                            }`}
                          >
                            <Camera className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <span className={`font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                              {isPast ? 'Selesai - Dokumentasi terarsip' : 'Menunggu proses pengerjaan divisi workshop'}
                            </span>
                            <span className={`text-[10px] ml-1.5 hidden sm:inline ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                              ({isPast ? 'Selesai serah terima divisi' : 'Sedang diproses oleh divisi workshop'})
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPhotoUploadModalStage(stg.key as WorkflowStage);
                              setIsPhotoUploadModalOpen(true);
                            }}
                            className={`text-[10px] px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                              isDark
                                ? 'bg-indigo-950/60 hover:bg-indigo-900/80 text-indigo-300 border-indigo-500/40'
                                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                            }`}
                            title="Unggah Bukti Fisik Foto untuk Tahapan Ini"
                          >
                            <Camera className="h-3.5 w-3.5" />
                            <span>+ Unggah Foto</span>
                          </button>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md border font-mono ${
                              isCurrent 
                                ? isDark
                                  ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/30'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : isDark
                                ? 'bg-slate-900 text-slate-400 border-slate-800'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {isCurrent ? 'Proses Berjalan' : 'Selesai'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`mt-2 p-2 rounded-xl border flex items-center gap-2 text-[11px] ${
                          isDark
                            ? 'bg-slate-950/20 border-slate-900 text-slate-600'
                            : 'bg-slate-50/50 border-slate-100 text-slate-400'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />
                        <span>Menunggu giliran antrean estafet workshop</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* FOTO DOKUMENTASI BUKTI PRODUKSI DARI WORKSHOP */}
        <div
          className={`rounded-3xl border p-6 backdrop-blur-md shadow-xl space-y-4 transition-all ${
            isDark
              ? 'border-slate-800/80 bg-slate-900/90 shadow-2xl'
              : 'border-slate-200/90 bg-white/95 shadow-[0_10px_35px_rgba(0,0,0,0.04)] ring-1 ring-slate-100'
          }`}
        >
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 gap-2.5 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <div>
              <h3 className={`text-base font-black flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <Camera className="h-4 w-4 text-emerald-500" />
                <span>Dokumentasi Foto Bukti Pengerjaan Workshop ({allOrderPhotos.length} Foto)</span>
              </h3>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Foto dokumentasi aktual langsung dari meja potong, sablon, jahit, hingga QC (SOP 1-3 foto per divisi).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full text-xs font-bold px-2.5 py-1 border shadow-xs ${
                  isDark
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                Transparan 100%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {allOrderPhotos.length === 0 ? (
              <div
                className={`col-span-2 sm:col-span-3 py-6 px-4 text-center text-xs rounded-2xl border space-y-2.5 transition-all ${
                  isDark
                    ? 'text-slate-400 bg-slate-950/70 border-slate-800/80'
                    : 'text-slate-500 bg-slate-50 border-slate-200 shadow-2xs'
                }`}
              >
                <div
                  className={`h-12 w-12 rounded-2xl flex items-center justify-center mx-auto border ${
                    isDark
                      ? 'bg-indigo-950/60 border-indigo-500/30 text-indigo-400'
                      : 'bg-indigo-50 border-indigo-200 text-indigo-600 shadow-xs'
                  }`}
                >
                  <Camera className="h-6 w-6" />
                </div>
                <div>
                  <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Dokumentasi Foto Belum Diunggah
                  </p>
                  <p className={`text-xs max-w-md mx-auto mt-1 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Tahapan pengerjaan saat ini: <b className="text-indigo-600">{stages[currentStageIndex]?.label || order.productionStatus}</b>.
                  </p>
                  <p className={`text-[11px] max-w-md mx-auto mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    SOP Workshop: Setiap divisi (Meja Potong, Sablon/Bordir, Line Jahit, & QC) wajib mengunggah 1-3 foto fisik pakaian saat serah terima estafet. Foto akan langsung tampil di sini secara real-time.
                  </p>
                </div>
                <div className="pt-1 flex items-center justify-center gap-2">
                  <span
                    className={`text-[10px] font-mono px-3 py-1 rounded-xl flex items-center gap-1.5 border shadow-2xs ${
                      isDark
                        ? 'text-emerald-400 bg-emerald-950/80 border-emerald-500/40'
                        : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    <span>Pembaruan Sistem: {latestTrackingTimestamp}</span>
                  </span>
                </div>
              </div>
            ) : (
              allOrderPhotos.map((photo: ProductionPhotoProof) => (
                <div
                  key={photo.id}
                  onClick={() => openLightboxAtPhoto(photo)}
                  className={`group relative overflow-hidden rounded-2xl border aspect-4/3 cursor-pointer transition-all shadow-md ${
                    isDark
                      ? 'border-slate-800 bg-slate-950 hover:border-indigo-500/60'
                      : 'border-slate-200 bg-slate-100 hover:border-indigo-400 hover:shadow-lg'
                  }`}
                >
                  <img
                    src={photo.photoUrl || (photo as any).url}
                    alt={photo.caption}
                    onError={() => handlePhotoError(photo.photoUrl || (photo as any).url)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-transparent p-2.5 flex flex-col justify-end">
                    <span className="rounded bg-indigo-600/90 text-white text-[9px] font-bold px-1.5 py-0.5 w-max mb-1">
                      {photo.stageLabel}
                    </span>
                    <p className="text-[11px] text-white font-medium line-clamp-1">{photo.caption}</p>
                    <div className="flex items-center justify-between text-[9px] text-slate-300 font-mono mt-1 pt-1 border-t border-slate-700/60">
                      <span className="text-amber-300 truncate max-w-[110px]">{photo.operatorName || 'Operator'}</span>
                      <span className="text-emerald-300 font-bold flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{photo.timestamp}</span>
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* APPROVAL & PREVIEW VISUAL MOCKUP RESMI TIM DESAIN                        */}
        {/* ========================================================================= */}
        <div
          className={`rounded-3xl border p-6 backdrop-blur-md shadow-xl space-y-5 transition-all ${
            isDark
              ? 'border-slate-800/80 bg-slate-900/90 shadow-2xl'
              : 'border-slate-200/90 bg-white/95 shadow-[0_10px_35px_rgba(0,0,0,0.04)] ring-1 ring-slate-100'
          }`}
        >
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <div>
              <h3 className={`text-base font-black flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <Shirt className="h-5 w-5 text-indigo-500" />
                <span>Pratinjau Desain & Mockup Resmi</span>
              </h3>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Mockup asli yang diunggah oleh Tim Desainer AL HIJAZ GARMENT untuk acuan potong & jahit.
              </p>
            </div>

            {/* Spesifikasi Tekstur Kain Otomatis dari Model yang Dipilih */}
            {(() => {
              const trackingItems = (order.items && order.items.length > 0) ? order.items : [];
              const currentTrackingItem = (trackingItems.length > 0 && trackingItems[activeTrackingItemIndex]) ? trackingItems[activeTrackingItemIndex] : (trackingItems[0] || order);
              return (
                <div
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border shadow-xs self-start sm:self-auto ${
                    isDark
                      ? 'bg-slate-950 border-indigo-500/30'
                      : 'bg-indigo-50 border-indigo-200'
                  }`}
                >
                  <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Tekstur Kain:</span>
                  <span className={`text-xs font-black ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                    {currentTrackingItem?.fabricType || order.fabricType || 'Standar Sesuai SPK'}
                  </span>
                </div>
              );
            })()}
          </div>

          {/* Tab Selector Model Pakaian jika Order memiliki lebih dari 1 model */}
          {(() => {
            const trackingItems = (order.items && order.items.length > 0) ? order.items : [];
            if (trackingItems.length <= 1) return null;
            return (
              <div className={`flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b pb-3 ${isDark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                <span className={`text-xs font-bold shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Pilih Model:</span>
                {trackingItems.map((it: any, idx: number) => {
                  const isSelected = activeTrackingItemIndex === idx;
                  const subLetter = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={it.id || idx}
                      type="button"
                      onClick={() => setActiveTrackingItemIndex(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                        isSelected
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md ring-2 ring-amber-400/40'
                          : isDark
                          ? 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      <Shirt className="h-3.5 w-3.5" />
                      <span>Model #{idx + 1} ({subLetter}): {it.productType} ({it.totalQty || it.quantity || 1} pcs)</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* Area Visual: Mockup Asli Diperbesar & Sangat Jelas Sesuai Model Aktif */}
          {(() => {
            const trackingItems = (order.items && order.items.length > 0) ? order.items : [];
            const currentTrackingItem = (trackingItems.length > 0 && trackingItems[activeTrackingItemIndex]) ? trackingItems[activeTrackingItemIndex] : (trackingItems[0] || order);
            const rawTrackingMockup = currentTrackingItem?.mockupUrl 
              || (currentTrackingItem as any)?.mockupDesign 
              || (order.progressPhotos?.find(p => p.stage === 'WAITING_DESIGN' && (p.caption?.includes(`Item #${activeTrackingItemIndex + 1}`) || p.caption?.toLowerCase().includes((currentTrackingItem?.productType || '').toLowerCase())))?.photoUrl)
              || (activeTrackingItemIndex === 0 || trackingItems.length <= 1 ? (order.mockupUrl || order.mockupDesign) : undefined);
            const currentTrackingMockup = (rawTrackingMockup && !failedPhotoUrls.has(rawTrackingMockup.trim().toLowerCase()) && !rawTrackingMockup.includes('images.unsplash.com')) ? rawTrackingMockup : null;
            const currentTrackingPlacements = currentTrackingItem?.designPlacements || order.designPlacements;

            return (
              <div className="space-y-4">
                <div
                  className={`relative w-full max-w-2xl mx-auto rounded-3xl overflow-hidden border-2 flex items-center justify-center p-4 sm:p-6 shadow-xl min-h-[380px] max-h-[640px] transition-all ${
                    isDark
                      ? 'border-slate-700/80 bg-slate-950 shadow-2xl'
                      : 'border-slate-200 bg-gradient-to-b from-slate-50 to-white shadow-inner'
                  }`}
                >
                  {currentTrackingMockup ? (
                    <img
                      key={`tracking-mockup-${activeTrackingItemIndex}-${currentTrackingItem?.id || currentTrackingItem?.productType}-${currentTrackingMockup}`}
                      src={currentTrackingMockup}
                      alt={`Mockup ${currentTrackingItem?.productType || order.productType}`}
                      loading="eager"
                      decoding="sync"
                      onError={() => handlePhotoError(currentTrackingMockup)}
                      className="w-full h-full max-h-[580px] object-contain rounded-xl transition-all duration-200 hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="text-center p-8 text-slate-500">
                      <Shirt className="h-16 w-16 mx-auto mb-3 opacity-30 text-indigo-500 animate-pulse" />
                      <p className={`text-sm font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Mockup visual {currentTrackingItem?.productType ? `(${currentTrackingItem.productType})` : ''} sedang diproses oleh Tim Desainer</p>
                      <p className={`text-xs mt-1 ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>Desain akan tampil di sini segera setelah difinalisasi.</p>
                    </div>
                  )}
                  {currentTrackingMockup && (
                    <div
                      className={`absolute bottom-3 left-3 backdrop-blur-sm rounded-lg px-2.5 py-1 text-[10px] font-bold border flex items-center gap-1.5 shadow-md ${
                        isDark
                          ? 'bg-slate-900/90 text-emerald-400 border-slate-700'
                          : 'bg-white/95 text-emerald-700 border-slate-200'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                      Mockup Model #{activeTrackingItemIndex + 1}: {currentTrackingItem?.productType || 'Produk'} (HD)
                    </div>
                  )}
                </div>

                {/* Info Tekstur Kain & Detail Warna Otomatis */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div
                    className={`rounded-xl p-3 border transition-all ${
                      isDark ? 'bg-slate-950/80 border-slate-800/80' : 'bg-slate-50 border-slate-200 shadow-2xs'
                    }`}
                  >
                    <span className={`text-[10px] block font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Tekstur / Bahan Kain</span>
                    <span className={`text-xs font-black mt-0.5 block ${isDark ? 'text-white' : 'text-slate-900'}`}>{currentTrackingItem?.fabricType || order.fabricType || 'Standar Sesuai SPK'}</span>
                  </div>
                  <div
                    className={`rounded-xl p-3 border transition-all ${
                      isDark ? 'bg-slate-950/80 border-slate-800/80' : 'bg-slate-50 border-slate-200 shadow-2xs'
                    }`}
                  >
                    <span className={`text-[10px] block font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Warna Bahan Utama</span>
                    <span className="text-xs font-black text-indigo-600 mt-0.5 block">{currentTrackingItem?.fabricColor || order.fabricColor || 'Sesuai Arahan SPK'}</span>
                  </div>
                  <div
                    className={`rounded-xl p-3 border transition-all ${
                      isDark ? 'bg-slate-950/80 border-slate-800/80' : 'bg-slate-50 border-slate-200 shadow-2xs'
                    }`}
                  >
                    <span className={`text-[10px] block font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Model / Pola Jahitan</span>
                    <span className="text-xs font-black text-amber-600 mt-0.5 block">
                      {currentTrackingItem?.cuttingType || (currentTrackingItem?.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek') || order.cuttingType || order.sleeveType || 'Standard Comfort Cut'}
                    </span>
                  </div>
                </div>

                {/* Detail Penempatan 5 Posisi Logo */}
                {currentTrackingPlacements && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-xs">
                    {Object.entries(currentTrackingPlacements).map(([key, val]) => {
                      const item = val as any;
                      if (!item?.enabled) return null;
                      const posLabel = key === 'chestLeft' ? 'Dada Kiri' : key === 'chestRight' ? 'Dada Kanan' : key === 'sleeveLeft' ? 'Lengan Kiri' : key === 'sleeveRight' ? 'Lengan Kanan' : 'Punggung';
                      return (
                        <div
                          key={key}
                          className={`rounded-xl p-2.5 border text-center transition-all ${
                            isDark
                              ? 'bg-slate-950 border-slate-800'
                              : 'bg-white border-slate-200 shadow-2xs'
                          }`}
                        >
                          <span className="text-[10px] text-indigo-600 font-bold block">{posLabel}</span>
                          <span className={`font-bold text-[11px] mt-0.5 block truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.type || 'Sablon/Bordir'}</span>
                          <span className={`text-[9px] block mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.dimensions || 'Standar'}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Status ACC Banner */}
          <div className="pt-2">
            {order.designStatus === 'APPROVED' || order.spkApprovalStatus === 'APPROVED' || isApproved ? (
              <div
                className={`w-full rounded-2xl border p-4 text-center text-xs font-bold space-y-1 ${
                  isDark
                    ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>Telah Disetujui oleh Konsumen {order.spkApprovedAt ? `(${order.spkApprovedAt})` : ''}</span>
                </div>
                <p className={`text-[11px] font-normal ${isDark ? 'text-emerald-400/80' : 'text-emerald-700'}`}>
                  Workshop AL HIJAZ GARMENT telah memverifikasi persetujuan resmi dan memproses pengadaan bahan kain & antrean potong pola (Cutting).
                </p>
              </div>
            ) : order.designStatus === 'REVISION' ? (
              <div
                className={`w-full rounded-2xl border p-4 text-center text-xs font-bold space-y-1 ${
                  isDark
                    ? 'bg-amber-950/40 border-amber-500/50 text-amber-300'
                    : 'bg-amber-50 border-amber-300 text-amber-800 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-sm">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  <span>STATUS: CATATAN REVISI SEDANG DIKERJAKAN DESAINER</span>
                </div>
                <p className={`text-[11px] font-normal ${isDark ? 'text-amber-300/80' : 'text-amber-700'}`}>
                  Catatan revisi Anda: <i>"{order.revisionNotes || revisionFeedback}"</i>. Desainer kami sedang memperbarui pola visual dan akan mengunggah versi terbarunya di sini.
                </p>
              </div>
            ) : (order.productionStatus === 'WAITING_APPROVAL' || order.designStatus === 'WAITING_APPROVAL' || Boolean(order.spkNotifiedAt)) ? (
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenAccModal}
                  className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-3 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span>Setujui Desain & SPK (ACC Resmi)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowRevisionBox(!showRevisionBox)}
                  className={`w-full sm:w-auto flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold border transition-all cursor-pointer shadow-xs ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <MessageSquare className="h-4 w-4 text-slate-400" />
                  <span>Ajukan Catatan Revisi</span>
                </button>
              </div>
            ) : order.productionStatus === 'WAITING_DESIGN' ? (
              <div
                className={`w-full rounded-2xl border p-4 text-center text-xs font-semibold space-y-1 ${
                  isDark
                    ? 'bg-indigo-950/40 border-indigo-500/50 text-indigo-300'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-900 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-sm font-bold">
                  <Palette className="h-4 w-4 text-indigo-600" />
                  <span>DESAIN MOCKUP SEDANG DIKERJAKAN</span>
                </div>
                <p className={`text-[11px] font-normal ${isDark ? 'text-indigo-300/80' : 'text-indigo-800'}`}>
                  Tim Desainer AL HIJAZ sedang merancang visual mockup pesanan Anda. Tombol persetujuan (ACC) akan aktif otomatis segera setelah tim desain selesai merancang dan mengoper lembar desain ke Anda.
                </p>
              </div>
            ) : (
              <div
                className={`w-full rounded-2xl border p-4 text-center text-xs font-semibold space-y-1 ${
                  isDark
                    ? 'bg-slate-900/50 border-slate-800 text-slate-200'
                    : 'bg-slate-50 border-slate-200 text-slate-800 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-sm font-bold">
                  <Clock className="h-4 w-4 text-slate-500" />
                  <span>MENUNGGU VERIFIKASI PEMBAYARAN DP</span>
                </div>
                <p className={`text-[11px] font-normal ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Pesanan telah tercatat dalam antrean workshop AL HIJAZ. Pengerjaan desain visual akan langsung dimulai setelah verifikasi pembayaran DP minimal 50%.
                </p>
              </div>
            )}
          </div>

          {/* Form Pengajuan Revisi Desain */}
          {showRevisionBox && !isApproved && order.designStatus !== 'APPROVED' && (
            <form
              onSubmit={handleSendRevision}
              className={`rounded-2xl p-4 border space-y-3 animate-in fade-in ${
                isDark ? 'bg-slate-950 border-amber-500/40' : 'bg-white border-amber-300 shadow-sm'
              }`}
            >
              <label className={`block text-xs font-bold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                Tuliskan Bagian Desain yang Ingin Diubah / Direvisi:
              </label>
              <textarea
                required
                rows={3}
                value={revisionFeedback}
                onChange={(e) => setRevisionFeedback(e.target.value)}
                placeholder="Contoh: Tolong geser logo dada kiri 2 cm ke tengah, font tulisan punggung diganti warna putih solid, dan perbesar patch lengan..."
                className={`w-full rounded-xl border p-3 text-xs focus:outline-none transition-all ${
                  isDark
                    ? 'border-slate-700 bg-slate-900 text-white placeholder-slate-500 focus:border-amber-500'
                    : 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-100'
                }`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRevisionBox(false)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                    isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-5 py-2 shadow-md shadow-amber-500/20 cursor-pointer"
                >
                  Kirim Revisi ke Tim Desainer
                </button>
              </div>
            </form>
          )}
        </div>

        {/* BANTUAN ADMIN WORKSHOP & LOKASI */}
        <div className="pt-2 text-center space-y-3">
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Ada pertanyaan seputar pesanan {order.spkNumber}? Hubungi Admin Workshop kami langsung:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={createWhatsAppDirectLink('083173103143', `Halo Admin 1 AL HIJAZ GARMENT, saya ingin menanyakan progres pesanan *${order.spkNumber}* atas nama ${order.customerName}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shadow-xs active:scale-95 border ${
                isDark
                  ? 'bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-500/40 text-emerald-300'
                  : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800 shadow-2xs'
              }`}
            >
              <Phone className="h-4 w-4 text-emerald-500" />
              <span>Chat Admin 1 (0831-7310-3143)</span>
            </a>

            <a
              href={createWhatsAppDirectLink('082125633154', `Halo Admin 2 AL HIJAZ GARMENT, saya ingin menanyakan progres pesanan *${order.spkNumber}* atas nama ${order.customerName}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shadow-xs active:scale-95 border ${
                isDark
                  ? 'bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-500/40 text-emerald-300'
                  : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800 shadow-2xs'
              }`}
            >
              <Phone className="h-4 w-4 text-emerald-500" />
              <span>Chat Admin 2 (0821-2563-3154)</span>
            </a>

            <a
              href="https://share.google/3giGVARu8pyWHDpUC"
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shadow-xs active:scale-95 border ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800 shadow-2xs'
              }`}
              title="Lihat Alamat Workshop AL HIJAZ GARMENT di Google Maps"
            >
              <MapPin className="h-4 w-4 text-emerald-500" />
              <span>Lokasi Workshop (Google Maps)</span>
              <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
          </div>

          <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            <b>Workshop AL HIJAZ GARMENT:</b> Jl. Kp. Baru No. 38, RT 003/005, Kel. Cigending, Kec. Ujungberung, Kota Bandung &bull; Jam Operasional: 08.30 - 17.00 WIB
          </p>
        </div>
      </>
    )}
  </div>

      {/* Modal Lightbox Foto Bukti Interaktif (Pan & Zoom) */}
      <ImageLightboxModal
        isOpen={lightboxOpen}
        onClose={() => {
          setLightboxOpen(false);
          setActiveSinglePhoto(null);
        }}
        photo={lightboxPhotos[lightboxIndex] || activeSinglePhoto}
        photos={lightboxPhotos.length > 0 ? lightboxPhotos : (activeSinglePhoto ? [activeSinglePhoto] : [])}
        currentIndex={lightboxIndex}
        onNavigate={(idx) => {
          setLightboxIndex(idx);
          if (lightboxPhotos[idx]) {
            setActiveSinglePhoto(lightboxPhotos[idx]);
          }
        }}
      />

      {/* Modal Cetak & Lihat SPK Resmi A4 */}
      {order && (
        <SpkPrintModal
          isOpen={isSpkModalOpen}
          onClose={() => setIsSpkModalOpen(false)}
          order={order}
          autoTriggerPrint={autoTriggerSpkPrint}
        />
      )}

      {/* Modal Verifikasi Keamanan Nomor WhatsApp Konsumen untuk ACC Resmi */}
      {isPhoneVerifyModalOpen && order && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in transition-all ${
            isDark ? 'bg-slate-950/80' : 'bg-slate-900/40'
          }`}
        >
          <div
            className={`relative w-full max-w-md rounded-3xl border-2 p-6 shadow-2xl space-y-5 transition-all ${
              isDark
                ? 'bg-slate-900 border-indigo-500/50 text-white'
                : 'bg-white border-indigo-300 text-slate-900'
            }`}
          >
            <button
              type="button"
              onClick={() => setIsPhoneVerifyModalOpen(false)}
              className={`absolute top-4 right-4 p-2 rounded-xl transition-colors cursor-pointer ${
                isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3">
              <div
                className={`p-3 rounded-2xl border ${
                  isDark
                    ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-400'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-600'
                }`}
              >
                <ShieldCheck className="h-7 w-7 text-indigo-500" />
              </div>
              <div>
                <h3 className={`text-base font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Verifikasi Hak Akses Konsumen
                </h3>
                <p className="text-[11px] text-indigo-600 font-bold tracking-wide">
                  AL HIJAZ GARMENT
                </p>
              </div>
            </div>

            <div
              className={`rounded-2xl border p-3.5 space-y-1.5 text-xs font-mono ${
                isDark
                  ? 'bg-slate-950/70 border-slate-800 text-slate-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <div className="flex justify-between">
                <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>No. SPK:</span>
                <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{order.spkNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Nama Pemesan:</span>
                <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Pesanan:</span>
                <span className="font-bold text-emerald-600">{order.productType || 'Pakaian Custom'} ({order.totalQty || order.quantity || 1} Pcs)</span>
              </div>
            </div>

            <form onSubmit={handleConfirmCustomerAcc} className="space-y-4">
              <div className="space-y-1.5">
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  Masukkan Nomor WhatsApp Pemesan:
                </label>
                <div className="relative">
                  <Phone className={`absolute left-3.5 top-3.5 h-4 w-4 ${isDark ? 'text-slate-400' : 'text-slate-400'}`} />
                  <input
                    type="tel"
                    required
                    value={verifyPhoneInput}
                    onChange={(e) => {
                      setVerifyPhoneInput(e.target.value);
                      if (verifyPhoneError) setVerifyPhoneError('');
                    }}
                    placeholder="Contoh: 081234567890"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border font-mono text-sm focus:outline-none transition-all ${
                      isDark
                        ? 'border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30'
                        : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100'
                    }`}
                  />
                </div>
                <p className={`text-[10px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Sesuai SOP keamanan produksi, hanya nomor WhatsApp yang terdaftar pada pesanan ini yang berhak mengesahkan (ACC) SPK & Desain.
                </p>
              </div>

              {verifyPhoneError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-500 text-xs">
                  <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{verifyPhoneError}</span>
                </div>
              )}

              <div className="pt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPhoneVerifyModalOpen(false)}
                  className={`w-1/3 py-3 rounded-xl font-bold text-xs transition-colors cursor-pointer border ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                  }`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingPhone}
                  className="w-2/3 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isVerifyingPhone ? 'Memverifikasi...' : 'Verifikasi & ACC Resmi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Faktur Invoice PDF Resmi A4 */}
      {order && (
        <QuotationPrintModal
          isOpen={isInvoiceModalOpen}
          onClose={() => setIsInvoiceModalOpen(false)}
          order={order}
          currentRole="shipping"
        />
      )}

      {/* Modal Unggah Foto Dokumentasi Langsung (Staff / Admin) */}
      {order && (
        <TrackingPhotoUploadModal
          isOpen={isPhotoUploadModalOpen}
          onClose={() => setIsPhotoUploadModalOpen(false)}
          order={order}
          initialStage={photoUploadModalStage}
          onPhotoUploaded={handlePhotoUploaded}
        />
      )}

      <Footer variant="dark" className="mt-10" />
    </div>
  );
};
