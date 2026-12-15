'use client';

import React, { useState, useRef } from 'react';
import {
  X,
  Palette,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  Shirt,
  Sparkles,
  Layers,
  FileCheck,
  RefreshCw,
  Trash2,
  ArrowRight,
  Download,
  Info,
  Send
} from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { DesignPlacements, DesignPlacementItem, WorkflowStage, ProductionPhotoProof } from '@/lib/types';
import { updateFullOrder, recordSpkNotificationSent } from '@/actions/orders';
import { compressImageClient } from '@/lib/imageCompression';
import { uploadFileToServer, uploadDataUrlToServer } from '@/lib/uploadService';
import { broadcastRelaySync } from './DepartmentRelayPipeline';
import { SmartContrastImage } from '@/components/common/SmartContrastImage';

interface DesignSpkUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder;
  onSuccess?: () => void;
  onAdvanceRelay?: (
    orderId: string,
    nextStage: WorkflowStage,
    notice: string,
    photos?: ProductionPhotoProof[],
    additionalUpdates?: Partial<MockOrder>
  ) => void;
}

export const DesignSpkUpdateModal: React.FC<DesignSpkUpdateModalProps> = ({
  isOpen,
  onClose,
  order,
  onSuccess,
  onAdvanceRelay,
}) => {
  const mockupInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Sumber Mockup Awal (Versi Sebelumnya)
  const initialMockupUrl =
    order.mockupUrl ||
    order.mockupDesign ||
    (order.items && order.items[0]?.mockupUrl) ||
    '';

  // Sumber Penempatan Logo Awal (Versi Sebelumnya)
  const initialPlacements: DesignPlacements =
    order.designPlacements ||
    (order.items && order.items[0]?.designPlacements) || {
      chestLeft: { enabled: true, type: order.applicationType || 'Bordir Komputer', dimensions: '8x8 cm', description: 'Logo Dada Kiri' },
      chestRight: { enabled: false, type: order.applicationType || 'Bordir Komputer', dimensions: '8x8 cm', description: 'Logo Dada Kanan' },
      back: { enabled: true, type: order.applicationType || 'Sablon DTF', dimensions: 'A4 (21x29 cm)', description: 'Grafis Punggung Belakang' },
      sleeveLeft: { enabled: false, type: order.applicationType || 'Bordir Komputer', dimensions: '6x6 cm', description: 'Logo Lengan Kiri' },
      sleeveRight: { enabled: false, type: order.applicationType || 'Bordir Komputer', dimensions: '6x6 cm', description: 'Logo Lengan Kanan' },
    };

  const [selectedItemIdx, setSelectedItemIdx] = useState<number>(0);
  const [workingItems, setWorkingItems] = useState<any[]>([]);

  const [mockupUrl, setMockupUrl] = useState<string>(initialMockupUrl);
  const [isNewMockupSelected, setIsNewMockupSelected] = useState<boolean>(false);
  const [mockupFileName, setMockupFileName] = useState<string>('');

  const [applicationType, setApplicationType] = useState<string>(
    order.applicationType || 'Bordir Komputer'
  );
  const [placements, setPlacements] = useState<DesignPlacements>(initialPlacements);

  // Sinkronkan state setiap kali modal dibuka atau data order diperbarui
  React.useEffect(() => {
    if (isOpen && order) {
      setSelectedItemIdx(0);
      const itemsList = (order.items && order.items.length > 0)
        ? [...order.items]
        : [{
            id: 'item-1',
            productType: order.productType,
            fabricType: order.fabricType,
            totalQty: order.totalQty,
            mockupUrl: order.mockupUrl || order.mockupDesign,
            designPlacements: order.designPlacements,
            applicationType: order.applicationType,
          }];
      setWorkingItems(itemsList);

      const firstItem = itemsList[0];
      const currentMockup =
        firstItem?.mockupUrl ||
        order.mockupUrl ||
        order.mockupDesign ||
        '';
      setMockupUrl(currentMockup);
      setIsNewMockupSelected(false);
      setMockupFileName('');
      setApplicationType(firstItem?.applicationType || order.applicationType || 'Bordir Komputer');
      const currentPlacements: DesignPlacements =
        firstItem?.designPlacements ||
        order.designPlacements || {
          chestLeft: { enabled: true, type: order.applicationType || 'Bordir Komputer', dimensions: '8x8 cm', description: 'Logo Dada Kiri' },
          chestRight: { enabled: false, type: order.applicationType || 'Bordir Komputer', dimensions: '8x8 cm', description: 'Logo Dada Kanan' },
          back: { enabled: true, type: order.applicationType || 'Sablon DTF', dimensions: 'A4 (21x29 cm)', description: 'Grafis Punggung Belakang' },
          sleeveLeft: { enabled: false, type: order.applicationType || 'Bordir Komputer', dimensions: '6x6 cm', description: 'Logo Lengan Kiri' },
          sleeveRight: { enabled: false, type: order.applicationType || 'Bordir Komputer', dimensions: '6x6 cm', description: 'Logo Lengan Kanan' },
        };
      setPlacements(currentPlacements);
    }
  }, [isOpen, order]);

  // Handler: Berpindah Model SPK dalam 1 Order
  const handleSelectItem = (newIdx: number) => {
    if (newIdx === selectedItemIdx) return;
    // Simpan data item yang sedang aktif ke workingItems
    const updated = workingItems.map((it, idx) => {
      if (idx === selectedItemIdx) {
        return {
          ...it,
          mockupUrl: mockupUrl || it.mockupUrl,
          designPlacements: placements,
          applicationType: applicationType || it.applicationType,
        };
      }
      return it;
    });
    setWorkingItems(updated);
    setSelectedItemIdx(newIdx);

    const nextItem = updated[newIdx];
    const nextMockup = nextItem?.mockupUrl || (newIdx === 0 ? (order.mockupUrl || order.mockupDesign) : '') || '';
    setMockupUrl(nextMockup);
    setIsNewMockupSelected(false);
    setMockupFileName('');
    setApplicationType(nextItem?.applicationType || order.applicationType || 'Bordir Komputer');
    setPlacements(nextItem?.designPlacements || initialPlacements);
  };

  // Tab Navigasi Modal
  const [activeTab, setActiveTab] = useState<'MOCKUP' | 'LOGOS' | 'TECHNIQUE'>('MOCKUP');

  // Posisi Logo yang Sedang Diedit
  const [activePlacementKey, setActivePlacementKey] = useState<
    'chestLeft' | 'chestLeft2' | 'chestRight' | 'chestRight2' | 'back' | 'sleeveLeft' | 'sleeveRight' | 'other'
  >('chestLeft');

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isCompressingMockup, setIsCompressingMockup] = useState<boolean>(false);
  const [isCompressingLogo, setIsCompressingLogo] = useState<boolean>(false);

  if (!isOpen) return null;

  // Handler: Unggah & Kompres File Mockup Baru (Cepat & Instan)
  const handleMockupFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      alert('⚠️ Ukuran file mockup maksimal 25MB!');
      return;
    }

    try {
      setIsCompressingMockup(true);

      // 1. Kompresi resolusi HD client-side terlebih dahulu (<100ms) agar resolusi ideal 1200x1600 & file ~90KB
      const compressedDataUrl = await compressImageClient(file, 1200, 1600, 0.85);

      // Tampilkan pratinjau seketika agar UX responsif instan tanpa loading lama
      setMockupUrl(compressedDataUrl);
      setIsNewMockupSelected(true);
      setMockupFileName(file.name);
      setIsCompressingMockup(false);

      // 2. Unggah data hasil kompresi (~90KB) ke server storage di latar belakang
      uploadDataUrlToServer(compressedDataUrl, file.name || `mockup_${Date.now()}.png`, 'designs')
        .then((uploadRes) => {
          if (uploadRes && uploadRes.success && uploadRes.url) {
            setMockupUrl(uploadRes.url);
          }
        })
        .catch((err) => console.warn('Background upload mockup error:', err));
    } catch (err) {
      console.error('Gagal kompres mockup:', err);
      // Fallback FileReader
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setMockupUrl(ev.target.result as string);
          setIsNewMockupSelected(true);
          setMockupFileName(file.name);
        }
      };
      reader.readAsDataURL(file);
      setIsCompressingMockup(false);
    }
  };

  // Batalkan Mockup Baru & Kembalikan ke Versi Sebelumnya
  const handleRevertMockup = () => {
    const currentItemOriginal = workingItems[selectedItemIdx]?.mockupUrl || (selectedItemIdx === 0 ? (order.mockupUrl || order.mockupDesign) : '') || '';
    setMockupUrl(currentItemOriginal);
    setIsNewMockupSelected(false);
    setMockupFileName('');
    if (mockupInputRef.current) mockupInputRef.current.value = '';
  };

  // Handler: Unggah Logo / File Master Baru untuk Posisi Tertentu (Menjaga Transparansi PNG)
  const handlePlacementFileChange = async (
    key: 'chestLeft' | 'chestLeft2' | 'chestRight' | 'chestRight2' | 'back' | 'sleeveLeft' | 'sleeveRight' | 'other',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      alert('⚠️ Ukuran file logo / master maksimal 25MB!');
      return;
    }

    const isImageFile = /\.(png|jpe?g|webp|gif)$/i.test(file.name);

    try {
      setIsCompressingLogo(true);
      let dataUrlToSave = '';

      if (isImageFile) {
        // Kompresi client-side cepat untuk gambar/logo dengan transparansi PNG terjaga
        const compressed = await compressImageClient(file, 900, 900, 0.88);
        dataUrlToSave = compressed;

        // Pasang preview seketika
        setPlacements((prev) => ({
          ...prev,
          [key]: {
            ...prev[key],
            enabled: true,
            fileUrl: compressed,
            fileName: file.name,
            productionFileUrl: compressed,
            productionFileName: file.name,
            isNewFile: true,
          },
        }));
        setIsCompressingLogo(false);

        // Upload ke server storage di latar belakang
        uploadDataUrlToServer(compressed, file.name || `logo_${Date.now()}.png`, 'logos')
          .then((res) => {
            if (res && res.success && res.url) {
              setPlacements((prev) => ({
                ...prev,
                [key]: {
                  ...(prev[key] || { enabled: true }),
                  enabled: true,
                  fileUrl: res.url,
                  productionFileUrl: res.url,
                } as any,
              }));
            }
          })
          .catch((err) => console.warn('Background upload logo error:', err));
        return;
      } else {
        // File master non-image (CDR, PSD, AI, PDF) diunggah via form data
        const uploadRes = await uploadFileToServer(file, 'designs');
        if (uploadRes.success && uploadRes.url) {
          dataUrlToSave = uploadRes.url;
        } else {
          dataUrlToSave = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve((ev.target?.result as string) || '');
            reader.readAsDataURL(file);
          });
        }
      }

      setPlacements((prev) => ({
        ...prev,
        [key]: {
          ...prev[key],
          enabled: true,
          fileUrl: dataUrlToSave,
          fileName: file.name,
          productionFileUrl: dataUrlToSave,
          productionFileName: file.name,
          isNewFile: true,
        },
      }));
    } catch (err) {
      console.error('Gagal memproses file logo:', err);
    } finally {
      setIsCompressingLogo(false);
    }
  };

  // Hapus / Matikan Logo pada Posisi Tertentu
  const handleDisablePlacement = (
    key: 'chestLeft' | 'chestLeft2' | 'chestRight' | 'chestRight2' | 'back' | 'sleeveLeft' | 'sleeveRight' | 'other'
  ) => {
    setPlacements((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        enabled: false,
      },
    }));
  };

  // Perbarui Field Posisi Logo
  const updatePlacementField = (
    key: 'chestLeft' | 'chestLeft2' | 'chestRight' | 'chestRight2' | 'back' | 'sleeveLeft' | 'sleeveRight' | 'other',
    field: keyof DesignPlacementItem,
    value: any
  ) => {
    setPlacements((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || { enabled: true, type: 'Sablon DTF', description: '' }),
        [field]: value,
      },
    } as any));
  };

  // SIMPAN PERUBAHAN & PROPAGASI SINGLE SOURCE OF TRUTH KE SELURUH SISTEM
  const handleSave = async (autoSendToCustomer: boolean = false) => {
    setIsSaving(true);
    try {
      const now = new Date();
      const formattedTimestamp = `${now.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

      // 1. Siapkan struktur items yang disinkronkan
      const currentItemsBase = workingItems.length > 0 ? workingItems : (order.items && order.items.length > 0 ? order.items : [
        {
          id: 'item-1',
          productType: order.productType,
          fabricType: order.fabricType,
          totalQty: order.totalQty,
          mockupUrl: mockupUrl,
          designPlacements: placements,
          applicationType: applicationType,
        } as any,
      ]);

      const updatedItems = currentItemsBase.map((it, idx) => {
        if (idx === selectedItemIdx) {
          return {
            ...it,
            mockupUrl: mockupUrl || it.mockupUrl,
            designPlacements: placements,
            applicationType: applicationType || it.applicationType,
          };
        }
        return it;
      });

      const effectiveMockupUrl = updatedItems[0]?.mockupUrl || (selectedItemIdx === 0 ? mockupUrl : order.mockupUrl);
      const isRevision = order.spkApprovalStatus === 'REVISION_REQUESTED' || order.designStatus === 'REVISION';
      const isAlreadyAcc = Boolean(
        order.isCustomerAcc || 
        order.spkApprovalStatus === 'APPROVED' || 
        order.spkApprovedAt ||
        ['WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'].includes(order.productionStatus)
      );

      // 1. Simpan perubahan mockup & detail penempatan logo
      const updatedPayload: Partial<MockOrder> = {
        _savedAt: Date.now(),
        // Mockup global mengikuti item #0 atau yang sedang aktif jika single-item
        mockupUrl: effectiveMockupUrl,
        mockupDesign: effectiveMockupUrl,
        designPlacements: updatedItems[0]?.designPlacements || placements,
        applicationType: updatedItems[0]?.applicationType || applicationType,
        items: updatedItems,
        ...(autoSendToCustomer ? {
          productionStatus: (isAlreadyAcc && !isRevision) ? (order.productionStatus || 'WAITING_PURCHASING') : ('WAITING_APPROVAL' as WorkflowStage),
          designStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : ('WAITING_APPROVAL' as any),
          spkApprovalStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : ('WAITING_APPROVAL' as any),
          isCustomerAcc: (isAlreadyAcc && !isRevision) ? true : order.isCustomerAcc,
          spkApprovedAt: order.spkApprovedAt,
          spkApprovedBy: order.spkApprovedBy,
          spkApprovedPhone: order.spkApprovedPhone,
          spkNotifiedAt: formattedTimestamp,
          currentDepartmentNotice: (isAlreadyAcc && !isRevision)
            ? `🎨 Draf visual mockup & logo telah diperbarui Tim Desain pada ${formattedTimestamp}. Status pesanan tetap ACC resmi dan berada di antrean produksi.`
            : `📲 Tautan ACC Mockup & SPK ${isRevision ? 'Hasil Revisi ' : ''}telah otomatis dikirim via WhatsApp Gateway ke WhatsApp konsumen (${order.customerName}) pada ${formattedTimestamp}. Menunggu persetujuan konsumen sebelum masuk Purchasing.`,
          stageTimestamps: {
            ...(order.stageTimestamps || {}),
            ...((!isAlreadyAcc || isRevision) ? { WAITING_APPROVAL: formattedTimestamp } : {}),
          },
        } : {
          // Pertahankan status produksi saat ini jika simpan draf saja
          productionStatus: order.productionStatus || 'WAITING_DESIGN',
          designStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : 'DRAFT',
          currentDepartmentNotice: (isAlreadyAcc && !isRevision)
            ? `🎨 Draf visual mockup & logo telah diperbarui Tim Desain pada ${formattedTimestamp}. Status pesanan tetap ACC resmi dan berada di antrean produksi.`
            : `🎨 Draf visual mockup & logo telah diperbarui Tim Desain pada ${formattedTimestamp}. Siap dikirimkan ke konsumen untuk konfirmasi ACC.`,
        }),
      };

      // Jika diteruskan ke konsumen, kirim notifikasi via WhatsApp Gateway
      if (autoSendToCustomer) {
        const rawPhone = order.customerPhone || '';
        const cleanedPhone = rawPhone.replace(/\D/g, '');
        if (!cleanedPhone || cleanedPhone.length < 9) {
          alert(`⚠️ NOMOR WHATSAPP KONSUMEN TIDAK LENGKAP:\n\nNomor HP konsumen (${rawPhone || 'Kosong'}) tidak terdeteksi valid.\nDesain berhasil disimpan dan dialihkan ke Menunggu ACC, silakan kirim tautan tracking secara manual jika diperlukan.`);
        } else {
          const publicDomain = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://www.alhijaz-management-system.com';
          const trackingUrl = `${publicDomain}/track/${order.spkNumber || order.id}`;

          const currentHour = parseInt(
            new Intl.DateTimeFormat('id-ID', {
              timeZone: 'Asia/Jakarta',
              hour: 'numeric',
              hour12: false,
            }).format(new Date()),
            10
          );
          const greeting = currentHour >= 4 && currentHour < 11
            ? 'Halo selamat pagi'
            : currentHour >= 11 && currentHour < 15
            ? 'Halo selamat siang'
            : currentHour >= 15 && currentHour < 18
            ? 'Halo selamat sore'
            : 'Halo selamat malam';

          const message = isRevision
            ? `*AL HIJAZ GARMENT PRODUCTION*\n` +
              `*HASIL REVISI DESAIN & PERSETUJUAN (ACC) SPK*\n` +
              `━━━━━━━━━━━━━━━━━━━━\n\n` +
              `${greeting} Kak *${order.customerName}* 👋,\n\n` +
              `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah *SELESAI DIREVISI* oleh Tim Desainer AL HIJAZ GARMENT:\n\n` +
              `📦 *DATA PESANAN*\n` +
              `• *No. SPK*       : ${order.spkNumber || order.id}\n` +
              `• *Produk*        : ${order.productType || 'Pakaian Custom'}\n` +
              `• *Kuantitas*     : ${order.totalQty || 1} Pcs\n` +
              (order.spkRevisionNotes ? `• *Catatan Revisi*: "${order.spkRevisionNotes}"\n\n` : `\n`) +
              `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
              `Sesuai standar operasional (SOP) Workshop AL HIJAZ, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) hasil revisi lembar desain ini.\n\n` +
              `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
              `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC DESAIN:*\n` +
              `${trackingUrl}\n\n` +
              `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi hasil revisi, mengunduh SPK format PDF A4, dan menekan tombol ACC Resmi dengan verifikasi nomor WhatsApp Anda)._\n\n` +
              `━━━━━━━━━━━━━━━━━━━━\n` +
              `Mohon kesediaannya untuk segera melakukan konfirmasi agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
              `Salam hormat,\n` +
              `*AL HIJAZ GARMENT*`
            : `*AL HIJAZ GARMENT PRODUCTION*\n` +
              `*PERSETUJUAN (ACC) DESAIN & SPK*\n` +
              `━━━━━━━━━━━━━━━━━━━━\n\n` +
              `${greeting} Kak *${order.customerName}* 👋,\n\n` +
              `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah selesai dirancang oleh Tim Desainer AL HIJAZ GARMENT:\n\n` +
              `📦 *DATA PESANAN*\n` +
              `• *No. SPK*       : ${order.spkNumber || order.id}\n` +
              `• *Produk*        : ${order.productType || 'Pakaian Custom'}\n` +
              `• *Kuantitas*     : ${order.totalQty || 1} Pcs\n\n` +
              `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
              `Sesuai standar operasional (SOP) Workshop AL HIJAZ, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) lembar desain ini.\n\n` +
              `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
              `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC DESAIN:*\n` +
              `${trackingUrl}\n\n` +
              `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi, mengunduh SPK format PDF A4, dan menekan tombol ACC Resmi dengan verifikasi nomor WhatsApp Anda)._\n\n` +
              `━━━━━━━━━━━━━━━━━━━━\n` +
              `Mohon kesediaannya untuk segera melakukan konfirmasi agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
              `Salam hormat,\n` +
              `*AL HIJAZ GARMENT*`;

          let fullMockupUrl: string | undefined = undefined;
          if (effectiveMockupUrl && typeof effectiveMockupUrl === 'string') {
            if (effectiveMockupUrl.startsWith('http')) fullMockupUrl = effectiveMockupUrl;
            else if (effectiveMockupUrl.startsWith('/')) fullMockupUrl = `https://www.alhijaz-management-system.com${effectiveMockupUrl}`;
          }

          // Kirim WhatsApp secara non-blocking di latar belakang agar proses simpan instan
          fetch('/api/whatsapp/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              target: order.customerPhone,
              message,
              orderId: order.id,
              stageNotice: 'ACC_SPK_NOTIFICATION',
              customerName: order.customerName,
              mediaUrl: fullMockupUrl,
            }),
          }).catch((errGateway) => {
            console.warn('Gagal panggil WA gateway dari modal desain:', errGateway);
          });

          recordSpkNotificationSent(order.id).catch((err) => {
            console.warn('Gagal sync notif sent ke server:', err);
          });
        }
      }

      // 2. Simpan ke armey_orders_status_override (Key order.id dan order.spkNumber)
      try {
        const stored = localStorage.getItem('armey_orders_status_override');
        const map = stored ? JSON.parse(stored) : {};
        map[order.id] = {
          ...(map[order.id] || {}),
          ...updatedPayload,
        };
        if (order.spkNumber) {
          map[order.spkNumber] = map[order.id];
        }
        localStorage.setItem('armey_orders_status_override', JSON.stringify(map));
      } catch (errStorage) {
        console.warn('Gagal simpan ke status override:', errStorage);
      }

      // 3. Simpan ke armey_client_submitted_orders jika ada
      try {
        const clientOrdersRaw = localStorage.getItem('armey_client_submitted_orders');
        if (clientOrdersRaw) {
          const clientOrders: MockOrder[] = JSON.parse(clientOrdersRaw);
          const idx = clientOrders.findIndex(
            (o) => o.id === order.id || (order.spkNumber && o.spkNumber === order.spkNumber)
          );
          if (idx !== -1) {
            clientOrders[idx] = {
              ...clientOrders[idx],
              ...updatedPayload,
            };
            localStorage.setItem('armey_client_submitted_orders', JSON.stringify(clientOrders));
          }
        }
      } catch (errClient) {
        console.warn('Gagal simpan ke client submitted orders:', errClient);
      }

      // 4. Picu event reaktif antar-tab dan cross-window
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new Event('armey_order_updated'));
      }

      broadcastRelaySync({
        type: 'SPK_DESIGN_UPDATED',
        orderId: order.id,
        spkNumber: order.spkNumber,
        mockupUrl: effectiveMockupUrl,
        designPlacements: placements,
        items: updatedItems,
        timestamp: Date.now(),
      });

      // 5. Majukan estafet dan tutup modal seketika (Optimistic UI - Respon Instan 0ms)
      if (autoSendToCustomer && onAdvanceRelay) {
        onAdvanceRelay(
          order.id,
          'WAITING_APPROVAL',
          `ACC_ALREADY_SENT_DIRECTLY: Tautan ACC Mockup & SPK ${isRevision ? 'Hasil Revisi ' : ''}telah otomatis dikirim via WhatsApp Gateway ke WhatsApp konsumen (${order.customerName}). Menunggu persetujuan konsumen sebelum masuk Purchasing.`,
          undefined,
          updatedPayload
        );
      }

      onSuccess?.();
      onClose();

      // 6. Simpan ke Database Server Cloud di latar belakang (Non-blocking)
      updateFullOrder(order.id, updatedPayload).catch((errDb) => {
        console.warn('Gagal background sinkronisasi database server:', errDb);
      });
    } catch (error) {
      console.error('Gagal menyimpan pembaruan desain:', error);
      alert('Terjadi kendala saat menyimpan desain. Silakan coba kembali.');
    } finally {
      setIsSaving(false);
    }
  };

  const placementTabs: {
    key: 'chestLeft' | 'chestLeft2' | 'chestRight' | 'chestRight2' | 'back' | 'sleeveLeft' | 'sleeveRight' | 'other';
    label: string;
    subLabel: string;
  }[] = [
    { key: 'chestLeft', label: '1. Dada Kiri', subLabel: 'Logo Utama / Brand' },
    { key: 'chestRight', label: '2. Dada Kanan', subLabel: 'Nama / Sekunder' },
    { key: 'back', label: '3. Punggung Belakang', subLabel: 'Grafis Besar / Slogan' },
    { key: 'sleeveLeft', label: '4. Lengan Kiri', subLabel: 'Patch / Bendera' },
    { key: 'sleeveRight', label: '5. Lengan Kanan', subLabel: 'Nomor / Badge' },
    { key: 'other', label: '6. Kerah / Posisi Lain', subLabel: 'Leher / Tambahan' },
  ];

  const currentPlacement = placements[activePlacementKey] || { enabled: false };
  const initialPlacement = initialPlacements[activePlacementKey] || { enabled: false };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
        
        {/* ========================================================================= */}
        {/* HEADER MODAL                                                             */}
        {/* ========================================================================= */}
        <div className="bg-gradient-to-r from-slate-950 via-purple-950 to-indigo-950 p-4 sm:p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-lg">
              <Palette className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Update & Finalisasi Desain / Mockup SPK
                </h2>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Single Source of Truth
                </span>
              </div>
              <p className="text-xs text-purple-200 mt-0.5 font-medium">
                Setiap revisi mockup & logo otomatis mengubah berkas SPK, lembar cetak A4, dan halaman tracking konsumen.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ========================================================================= */}
        {/* BARIS INFO PESANAN & TAB NAVIGASI                                        */}
        {/* ========================================================================= */}
        <div className="bg-purple-50/80 border-b border-purple-100 px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-600">Pesanan SPK:</span>
            <span className="font-mono font-black text-purple-950 bg-white px-2.5 py-0.5 rounded-lg border border-purple-200">
              {order.spkNumber}
            </span>
            <span className="text-slate-700 font-bold">
              {order.customerName} &bull; {order.productType} ({order.totalQty} Pcs)
            </span>
          </div>

          {/* Tab Selector */}
          <div className="flex rounded-xl bg-purple-200/60 p-0.5 border border-purple-300/50">
            <button
              type="button"
              onClick={() => setActiveTab('MOCKUP')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'MOCKUP'
                  ? 'bg-purple-700 text-white shadow-xs font-black'
                  : 'text-purple-900 hover:bg-purple-100'
              }`}
            >
              <Shirt className="h-3.5 w-3.5" />
              <span>1. Mockup Pakaian</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('LOGOS')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'LOGOS'
                  ? 'bg-purple-700 text-white shadow-xs font-black'
                  : 'text-purple-900 hover:bg-purple-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>2. Titik Logo & Master</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('TECHNIQUE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'TECHNIQUE'
                  ? 'bg-purple-700 text-white shadow-xs font-black'
                  : 'text-purple-900 hover:bg-purple-100'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>3. Teknik Cetak</span>
            </button>
          </div>
        </div>

        {/* Model Tabs jika Order Memiliki Lebih Dari 1 Item / Model */}
        {workingItems.length > 1 && (
          <div className="bg-gradient-to-r from-purple-100/90 to-indigo-100/90 border-b border-purple-200 px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-black uppercase text-purple-900 tracking-wider shrink-0 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-purple-700" />
              Pilih Model SPK:
            </span>
            <div className="flex items-center gap-2 flex-nowrap">
              {workingItems.map((it, idx) => {
                const isSelected = idx === selectedItemIdx;
                const subLetter = String.fromCharCode(65 + idx);
                const currentItemMockup = idx === selectedItemIdx ? mockupUrl : it.mockupUrl;
                return (
                  <button
                    key={it.id || idx}
                    type="button"
                    onClick={() => handleSelectItem(idx)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                      isSelected
                        ? 'bg-purple-900 text-white border-purple-950 shadow-sm ring-2 ring-purple-500/50'
                        : 'bg-white text-slate-700 hover:bg-purple-50 border-purple-200 shadow-2xs'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center font-black ${
                      isSelected ? 'bg-amber-400 text-purple-950' : 'bg-purple-200 text-purple-900'
                    }`}>
                      {subLetter}
                    </span>
                    <span>{it.productType || `Item #${idx + 1}`}</span>
                    <span className="text-[10px] opacity-75 font-normal">({it.totalQty || 0} Pcs)</span>
                    <span 
                      className={`w-2 h-2 rounded-full shrink-0 ${currentItemMockup ? 'bg-emerald-400' : 'bg-amber-400'}`} 
                      title={currentItemMockup ? 'Mockup sudah ada' : 'Mockup belum diunggah'} 
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* KONTEN UTAMA MODAL                                                       */}
        {/* ========================================================================= */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-slate-700">
          
          {/* --------------------------------------------------------------------- */}
          {/* TAB 1: VISUAL MOCKUP PAKAIAN (BEFORE & AFTER COMPARISON)              */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === 'MOCKUP' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Shirt className="h-4 w-4 text-purple-600" />
                    <span>Visual Mockup Pakaian Utama (Acuan Seluruh Stasiun Workshop)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Bandingkan mockup versi sebelumnya dengan mockup revisi terbaru.
                  </p>
                </div>
              </div>

              {/* Grid 2 Kolom: Mockup Sebelumnya vs Mockup Terbaru */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* KOLOM KIRI: MOCKUP SAAT INI (SEBELUMNYA) */}
                {(() => {
                  const currentItemInitialMockup = workingItems[selectedItemIdx]?.mockupUrl || (selectedItemIdx === 0 ? (order.mockupUrl || order.mockupDesign) : '') || '';
                  return (
                    <div className="rounded-2xl border-2 border-slate-200 bg-slate-50/80 p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-slate-400" />
                            Mockup SPK Saat Ini (Versi Sebelumnya)
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                            {currentItemInitialMockup ? 'Tersedia' : 'Belum Ada'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mb-3">
                          Gambar ini yang saat ini tampil di lembar SPK A4 dan halaman tracking konsumen untuk model ini.
                        </p>
                      </div>

                      <div className="aspect-[9/16] max-h-[340px] w-full rounded-xl bg-white border border-slate-200 flex items-center justify-center p-2 overflow-hidden shadow-inner">
                        {currentItemInitialMockup ? (
                          <img
                            key={`prev-mockup-${selectedItemIdx}-${currentItemInitialMockup}`}
                            src={currentItemInitialMockup}
                            alt="Mockup Versi Sebelumnya"
                            loading="eager"
                            decoding="sync"
                            className="max-h-full max-w-full object-contain mx-auto"
                          />
                        ) : (
                          <div className="text-center p-4 text-slate-400 space-y-1">
                            <ImageIcon className="h-10 w-10 mx-auto text-slate-300" />
                            <span className="text-xs font-bold block">Belum ada mockup sebelumnya</span>
                            <span className="text-[10px]">Silakan unggah pada kolom sebelah kanan</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* KOLOM KANAN: UPLOAD MOCKUP TERBARU (PENGGANTI) */}
                <div className={`rounded-2xl border-2 p-4 flex flex-col justify-between transition-all ${
                  isNewMockupSelected
                    ? 'border-emerald-400 bg-emerald-50/40 shadow-md ring-2 ring-emerald-400/20'
                    : 'border-purple-300 bg-purple-50/30'
                }`}>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-black text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${isNewMockupSelected ? 'bg-emerald-500 animate-pulse' : 'bg-purple-600'}`} />
                        Mockup Terbaru (Versi Hasil Revisi)
                      </span>
                      {isNewMockupSelected && (
                        <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                          ✓ Siap Diterapkan
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 mb-3">
                      Pilih file mockup terbaru untuk otomatis menggantikan versi lama di seluruh dokumen SPK.
                    </p>
                  </div>

                  {/* Area Pratinjau / Dropzone */}
                  <div className="aspect-[9/16] max-h-[340px] w-full rounded-xl bg-white border-2 border-dashed border-purple-200 flex flex-col items-center justify-center p-2 overflow-hidden relative group">
                    {mockupUrl && isNewMockupSelected ? (
                      <div className="relative w-full h-full flex items-center justify-center">
                        <img
                          key={`new-mockup-${selectedItemIdx}-${mockupUrl}`}
                          src={mockupUrl}
                          alt="Mockup Baru"
                          loading="eager"
                          decoding="sync"
                          className="max-h-full max-w-full object-contain mx-auto"
                        />
                        <button
                          type="button"
                          onClick={handleRevertMockup}
                          className="absolute top-2 right-2 rounded-lg bg-rose-600/90 hover:bg-rose-700 text-white p-1.5 text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1"
                          title="Batalkan & Kembalikan ke Mockup Sebelumnya"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="text-[10px]">Batal</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => mockupInputRef.current?.click()}
                        className="text-center p-6 cursor-pointer space-y-2 hover:scale-[1.02] transition-transform"
                      >
                        <div className="h-12 w-12 rounded-2xl bg-purple-100 text-purple-700 mx-auto flex items-center justify-center shadow-xs">
                          <Upload className="h-6 w-6" />
                        </div>
                        <div>
                          <span className="text-xs font-black text-purple-900 block">
                            Klik untuk Pilih Mockup Terbaru
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            Format: PNG, JPG, WEBP (Otomatis Dioptimasi HD)
                          </span>
                        </div>
                        <span className="inline-block text-[10px] font-bold text-purple-700 bg-purple-100/70 px-3 py-1 rounded-full border border-purple-200">
                          Rasio 9:16 Portrait
                        </span>
                      </div>
                    )}

                    {isCompressingMockup && (
                      <div className="absolute inset-0 bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center gap-2">
                        <RefreshCw className="h-7 w-7 text-purple-600 animate-spin" />
                        <span className="text-xs font-black text-purple-900">Mengoptimasi resolusi mockup...</span>
                      </div>
                    )}
                  </div>

                  {/* Tombol Aksi Upload */}
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      ref={mockupInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleMockupFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => mockupInputRef.current?.click()}
                      className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs transition-all shadow-sm cursor-pointer active:scale-95"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isNewMockupSelected ? 'Ganti File Mockup Lain' : 'Unggah Mockup Baru'}</span>
                    </button>
                    {isNewMockupSelected && (
                      <button
                        type="button"
                        onClick={handleRevertMockup}
                        className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                        title="Gunakan kembali mockup sebelumnya"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 2: TITIK PENEMPATAN LOGO & FILE MASTER                            */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === 'LOGOS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Layers className="h-4 w-4 text-indigo-600" />
                    <span>Titik Penempatan Logo & File Master Mesin Workshop</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilih posisi baju, periksa logo saat ini, dan unggah revisi logo / file vektor terbaru.
                  </p>
                </div>
              </div>

              {/* Selector Posisi Logo (Chip Pills) */}
              <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                {placementTabs.map((tab) => {
                  const isAct = placements[tab.key]?.enabled;
                  const isCur = activePlacementKey === tab.key;
                  const hasFile = Boolean(placements[tab.key]?.fileUrl || placements[tab.key]?.fileName);

                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActivePlacementKey(tab.key)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        isCur
                          ? 'bg-purple-700 text-white shadow-md font-black'
                          : isAct
                          ? 'bg-white text-purple-900 border border-purple-200 hover:bg-purple-50'
                          : 'bg-white/60 text-slate-600 hover:bg-white border border-transparent'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {isAct && (
                        <span className={`h-2 w-2 rounded-full ${isCur ? 'bg-amber-300' : 'bg-emerald-500'}`} />
                      )}
                      {hasFile && (
                        <span className={`text-[9px] font-mono px-1 rounded ${isCur ? 'bg-purple-800 text-purple-200' : 'bg-slate-200 text-slate-700'}`}>
                          ✓ File
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Area Edit Posisi Terpilih (2 Kolom: Logo Sebelumnya vs Logo Baru) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="enable-placement-check"
                      checked={!!currentPlacement.enabled}
                      onChange={(e) => updatePlacementField(activePlacementKey, 'enabled', e.target.checked)}
                      className="h-4 w-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500 cursor-pointer"
                    />
                    <label htmlFor="enable-placement-check" className="font-black text-slate-900 text-sm cursor-pointer">
                      Aktifkan {placementTabs.find((t) => t.key === activePlacementKey)?.label}
                    </label>
                  </div>
                  <span className="text-xs text-slate-500 italic">
                    {placementTabs.find((t) => t.key === activePlacementKey)?.subLabel}
                  </span>
                </div>

                {currentPlacement.enabled ? (
                  <div className="space-y-4">
                    {/* Setting Dimensi & Teknik */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Teknik Cetak Posisi Ini:
                        </label>
                        <select
                          value={currentPlacement.type || applicationType}
                          onChange={(e) => updatePlacementField(activePlacementKey, 'type', e.target.value)}
                          className="w-full rounded-xl border border-slate-300 p-2 bg-white font-bold text-slate-900 text-xs"
                        >
                          <option value="Bordir Komputer">Bordir Komputer</option>
                          <option value="Sablon DTF">Sablon DTF</option>
                          <option value="Sablon Plastisol">Sablon Plastisol</option>
                          <option value="Sablon Discharge">Sablon Discharge</option>
                          <option value="Polyflex PU Korea">Polyflex PU Korea</option>
                          <option value="Woven Patch / Emblem">Woven Patch / Emblem</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Ukuran / Dimensi Presisi (Contoh: 8x8 cm atau A4):
                        </label>
                        <input
                          type="text"
                          value={currentPlacement.dimensions || currentPlacement.description || ''}
                          onChange={(e) => {
                            updatePlacementField(activePlacementKey, 'dimensions', e.target.value);
                            updatePlacementField(activePlacementKey, 'description', e.target.value);
                          }}
                          placeholder="Contoh: 8x8 cm (Presisi dada kiri)"
                          className="w-full rounded-xl border border-slate-300 p-2 bg-white text-xs font-medium"
                        />
                      </div>
                    </div>

                    {/* Grid 2 Kolom: Logo Saat Ini vs Upload Logo Baru */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      
                      {/* KOLOM KIRI: LOGO SAAT INI (SEBELUMNYA) */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <span className="text-xs font-bold text-slate-700 block">
                          Logo Saat Ini (Versi Sebelumnya):
                        </span>
                        
                        <div className="h-28 rounded-lg border border-slate-200 flex items-center justify-center p-0.5 overflow-hidden shadow-2xs">
                          {initialPlacement.fileUrl ? (
                            <SmartContrastImage
                              src={initialPlacement.fileUrl}
                              alt="Logo Sebelumnya"
                              className="max-h-full max-w-full object-contain mx-auto"
                              containerClassName="w-full h-full"
                              showToggleButtons={true}
                            />
                          ) : initialPlacement.fileName ? (
                            <div className="text-center p-2 text-slate-600">
                              <FileCheck className="h-6 w-6 text-purple-600 mx-auto mb-1" />
                              <span className="text-[11px] font-bold block truncate max-w-[180px]">{initialPlacement.fileName}</span>
                              <span className="text-[9px] text-slate-400">File Master Terdaftar</span>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Belum ada logo di posisi ini</span>
                          )}
                        </div>

                        {initialPlacement.fileName && (
                          <p className="text-[10px] text-slate-500 font-mono truncate">
                            File: {initialPlacement.fileName}
                          </p>
                        )}
                      </div>

                      {/* KOLOM KANAN: UPLOAD LOGO BARU (PENGGANTI) */}
                      <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-3 space-y-2">
                        <span className="text-xs font-bold text-purple-950 block">
                          Upload Logo / File Master Baru:
                        </span>

                        <div className="h-28 rounded-lg border-2 border-dashed border-purple-300 flex items-center justify-center p-0.5 overflow-hidden relative">
                          {currentPlacement.fileUrl && (currentPlacement as any).isNewFile ? (
                            <div className="text-center w-full h-full flex flex-col items-center justify-center">
                              <SmartContrastImage
                                src={currentPlacement.fileUrl}
                                alt="Logo Baru"
                                className="max-h-20 max-w-full object-contain mx-auto"
                                containerClassName="w-full h-full"
                                showToggleButtons={true}
                              />
                            </div>
                          ) : currentPlacement.fileName && (currentPlacement as any).isNewFile ? (
                            <div className="text-center p-2">
                              <FileCheck className="h-7 w-7 text-emerald-600 mx-auto mb-1" />
                              <span className="text-[11px] font-bold text-emerald-950 block truncate max-w-[180px]">
                                {currentPlacement.fileName}
                              </span>
                              <span className="text-[9px] text-emerald-700">File Master Baru Siap Disimpan</span>
                            </div>
                          ) : (
                            <div
                              onClick={() => logoInputRef.current?.click()}
                              className="text-center cursor-pointer p-2 hover:scale-[1.02] transition-transform"
                            >
                              <Upload className="h-6 w-6 text-purple-600 mx-auto mb-1" />
                              <span className="text-xs font-bold text-purple-900 block">Pilih File Logo Baru</span>
                              <span className="text-[9px] text-slate-400 block">PNG, JPG, CDR, PSD, AI, PDF</span>
                            </div>
                          )}

                          {isCompressingLogo && (
                            <div className="absolute inset-0 bg-white/90 flex items-center justify-center gap-1.5">
                              <RefreshCw className="h-5 w-5 text-purple-600 animate-spin" />
                              <span className="text-[11px] font-bold text-purple-900">Memproses...</span>
                            </div>
                          )}
                        </div>

                        <div>
                          <input
                            ref={logoInputRef}
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,.cdr,.psd,.ai,.pdf"
                            onChange={(e) => handlePlacementFileChange(activePlacementKey, e)}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors cursor-pointer"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>Unggah File Logo Baru</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl space-y-1">
                    <p className="text-xs font-bold text-slate-600">
                      Posisi {placementTabs.find((t) => t.key === activePlacementKey)?.label} Saat Ini Non-Aktif
                    </p>
                    <p className="text-[11px]">
                      Centang &quot;Aktifkan&quot; di atas jika pesanan ini memiliki logo pada posisi ini.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 3: TEKNIK APLIKASI KESELURUHAN                                   */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === 'TECHNIQUE' && (
            <div className="space-y-4">
              <div className="border-b border-slate-200 pb-2">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-600" />
                  <span>Kategori Teknik Utama Aplikasi SPK</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tentukan metode pengerjaan keseluruhan untuk lembar kerja stasiun sablon & bordir.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'Bordir Komputer', desc: 'Jarum multi-head presisi tinggi dengan benang polyester kuat dan rapi' },
                  { id: 'Sablon DTF', desc: 'Direct-to-Film transfer tinta elastis, full color gradasi & tahan cuci' },
                  { id: 'Sablon Plastisol', desc: 'Tinta pasta plastisol high-density standar clothing distro internasional' },
                  { id: 'Kombinasi Bordir & Sablon', desc: 'Paduan bordir komputer di dada dan sablon plastisol/DTF di punggung' },
                ].map((item) => {
                  const isSelected = applicationType === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setApplicationType(item.id)}
                      className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/60 shadow-md ring-2 ring-purple-400/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected ? 'border-purple-600 bg-purple-600 text-white' : 'border-slate-300'
                      }`}>
                        {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
                      </div>
                      <div>
                        <span className="font-black text-slate-900 text-xs block">{item.id}</span>
                        <span className="text-[11px] text-slate-500 block mt-0.5 leading-relaxed">{item.desc}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* ========================================================================= */}
        {/* FOOTER ACTIONS                                                           */}
        {/* ========================================================================= */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Info className="h-4 w-4 text-purple-600 shrink-0" />
            <span>
              Perubahan otomatis tersinkron ke <b>SPK Cetak A4</b>, <b>Tracking Order Konsumen</b>, dan <b>Pipeline Meja Kerja</b>.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-xl border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-900 font-bold text-xs transition-colors cursor-pointer"
              title="Simpan mockup & penempatan logo sebagai draf tanpa mengubah status antrean estafet"
            >
              Simpan Draf Saja
            </button>

            <button
              type="button"
              onClick={() => {
                const effectiveMock = mockupUrl || workingItems[0]?.mockupUrl || order.mockupUrl;
                if (!effectiveMock) {
                  alert(
                    `⚠️ MOCKUP VISUAL BELUM DIUNGGAH:\n\nHarap upload visual mockup 2D/3D pakaian terlebih dahulu sebelum mengoper pesanan ke konsumen untuk di-ACC.`
                  );
                  return;
                }
                const confirmed = window.confirm(
                  `Kirim Visual Mockup & Minta ACC ke Konsumen?\n\n` +
                  `Pesan resmi berserta tautan Live Tracking akan otomatis dikirimkan via WhatsApp Gateway ke ${order.customerPhone || 'Nomor Konsumen'} (${order.customerName}).\n\n` +
                  `Apakah desain sudah final dan siap disetujui konsumen?`
                );
                if (confirmed) {
                  handleSave(true);
                }
              }}
              disabled={isSaving}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 hover:from-purple-800 hover:to-indigo-900 text-white font-black text-xs shadow-lg shadow-purple-700/25 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              title="Simpan desain, majukan estafet ke Menunggu ACC, dan otomatis kirim draf ACC ke WhatsApp konsumen via Gateway"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Memproses & Mengirim WA...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 text-purple-200" />
                  <span>Selesai & Oper ke Konsumen (Kirim WA Otomatis)</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
