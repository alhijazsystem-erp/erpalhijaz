'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  User,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  Smartphone,
  X,
  Fingerprint,
  Camera,
  Scan,
  RefreshCw,
  Layers,
  Building2,
} from 'lucide-react';
import {
  ArmeyOfficialEmployee,
  getOfficialEmployees,
  setCurrentLoggedInEmployee,
  INITIAL_OFFICIAL_EMPLOYEES,
  syncOfficialEmployeesFromServer,
  safeSaveToLocalStorage,
  updateEmployeeFingerprint,
} from '@/lib/officialEmployeesData';
import { DEFAULT_SYSTEM_SETTINGS, getSystemSettingsClient, SystemSettingsConfig } from '@/lib/systemSettings';
import { IosInstallBanner } from '@/components/common/IosInstallBanner';

interface MandatoryLoginGateProps {
  onLoginSuccess: (employee: ArmeyOfficialEmployee) => void;
  onOpenPwaModal?: () => void;
}

// Helper ekstraksi vektor biometrik wajah (32x32 Normalized Grayscale Vector)
async function extractFaceFingerprint(imgSrc: string): Promise<Float32Array | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 32;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, size, size);
        const imgData = ctx.getImageData(0, 0, size, size);
        const data = imgData.data;
        const vec = new Float32Array(size * size);
        let sum = 0;
        for (let i = 0; i < size * size; i++) {
          const lum = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
          vec[i] = lum;
          sum += lum;
        }
        const mean = sum / (size * size);
        let variance = 0;
        for (let i = 0; i < size * size; i++) {
          vec[i] -= mean;
          variance += vec[i] * vec[i];
        }
        const stdDev = Math.sqrt(variance / (size * size)) || 1;
        for (let i = 0; i < size * size; i++) {
          vec[i] /= stdDev;
        }
        resolve(vec);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imgSrc;
  });
}

function computeSimilarityScore(v1: Float32Array, v2: Float32Array): number {
  if (v1.length !== v2.length) return 0;
  let dot = 0;
  let n1 = 0;
  let n2 = 0;
  for (let i = 0; i < v1.length; i++) {
    dot += v1[i] * v2[i];
    n1 += v1[i] * v1[i];
    n2 += v2[i] * v2[i];
  }
  const denom = Math.sqrt(n1) * Math.sqrt(n2);
  if (denom === 0) return 0;
  return dot / denom;
}

// Monogram resmi ALHIJAZ
const AlHijazBrandMark: React.FC<{ logoUrl?: string; size?: 'sm' | 'md' }> = ({
  logoUrl,
  size = 'md',
}) => {
  const boxSize = size === 'sm' ? 'h-10 w-10 rounded-xl' : 'h-12 w-12 rounded-2xl';
  const resolvedSrc = logoUrl && logoUrl.trim() ? logoUrl : '/images/alhijaz-mark.png';
  return (
    <div
      className={`${boxSize} bg-orange-50 border border-orange-200 flex items-center justify-center overflow-hidden p-1.5 shrink-0 shadow-xs`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt="Logo Resmi ALHIJAZ"
        className="w-full h-full object-contain"
      />
    </div>
  );
};

export const MandatoryLoginGate: React.FC<MandatoryLoginGateProps> = ({
  onLoginSuccess,
  onOpenPwaModal,
}) => {
  const [employees, setEmployees] = React.useState<ArmeyOfficialEmployee[]>(INITIAL_OFFICIAL_EMPLOYEES);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'password' | 'face' | 'fingerprint'>('password');

  // Company Branding dari System Settings (sinkronisasi setelah mount agar bebas hydration mismatch)
  const [companySettings, setCompanySettings] = useState<SystemSettingsConfig>(DEFAULT_SYSTEM_SETTINGS);

  // Face Scan (Vermuk) States
  const [isFaceScanning, setIsFaceScanning] = useState(false);
  const [faceConfidence, setFaceConfidence] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Fingerprint / Biometric Support State
  const [isWebAuthnSupported, setIsWebAuthnSupported] = useState<boolean>(false);

  // Forgot Password Modal
  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] = useState<boolean>(false);
  const [isSendingPasswordRequest, setIsSendingPasswordRequest] = useState<boolean>(false);
  const [passwordRequestSuccess, setPasswordRequestSuccess] = useState<boolean>(false);

  // Check WebAuthn Biometric Support
  useEffect(() => {
    if (typeof window !== 'undefined' && window.PublicKeyCredential) {
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.()
        .then((available) => {
          setIsWebAuthnSupported(available);
        })
        .catch(() => {
          setIsWebAuthnSupported(true);
        });
    }
  }, []);

  // Load saved login state, company branding & employees from localStorage + server
  useEffect(() => {
    let mounted = true;

    try {
      setCompanySettings(getSystemSettingsClient());
      const lastId = localStorage.getItem('armey_last_login_emp_id') || '';
      if (lastId) setSelectedEmployeeId(lastId);

      const savedUser = localStorage.getItem('armey_last_login_username');
      if (savedUser) {
        setUsername(savedUser);
      }
    } catch {}

    fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (mounted && json?.success && json?.data) {
          setCompanySettings((prev) => ({
            ...prev,
            ...json.data,
            company: { ...prev.company, ...(json.data.company || {}) },
          }));
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  // Matikan kamera jika ganti mode
  useEffect(() => {
    if (authMode !== 'face') {
      stopCamera();
    }
  }, [authMode]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsFaceScanning(false);
  };

  const currentEmpProfile =
    employees.find((e) => e.id === selectedEmployeeId) ||
    employees.find((e) => e.username.toLowerCase() === username.trim().toLowerCase()) ||
    employees[0] ||
    INITIAL_OFFICIAL_EMPLOYEES[0];

  const completeLogin = (matchedEmp: ArmeyOfficialEmployee, _method: string) => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('armey_session_authenticated', 'true');
        sessionStorage.setItem('armey_authenticated_employee_id', matchedEmp.id);
        sessionStorage.setItem('armey_auth_division', matchedEmp.division);

        localStorage.removeItem('armey_is_user_authenticated');
        localStorage.removeItem('armey_authenticated_employee_id');
        localStorage.setItem('armey_last_login_emp_id', matchedEmp.id);
        localStorage.setItem('armey_last_login_username', matchedEmp.username);
      } catch (e) {
        console.warn('Storage error:', e);
      }
    }
    setCurrentLoggedInEmployee(matchedEmp);
    onLoginSuccess(matchedEmp);
  };

  // 1. Password Login (Verifikasi Kriptografis Server + Cookie HttpOnly)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedUser = username.trim().toLowerCase();
    const trimmedPass = password.trim();

    if (!trimmedUser) {
      setErrorMsg('Silakan masukkan username akun Anda terlebih dahulu.');
      return;
    }
    if (!trimmedPass) {
      setErrorMsg('Password wajib diisi.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'password',
          username: trimmedUser,
          password: trimmedPass,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.success && json?.employee) {
        completeLogin(json.employee, 'Password');
      } else {
        setIsLoading(false);
        setErrorMsg(
          json?.message || 'Username atau password tidak sesuai. Pastikan akun divisi Anda benar.'
        );
      }
    } catch {
      setIsLoading(false);
      setErrorMsg('Gagal menghubungi server otentikasi. Periksa koneksi internet Anda.');
    }
  };

  const faceChallengeRef = useRef<{ referenceFaceUrl: string; fullName: string } | null>(null);

  // 2. Face Recognition (Vermuk) Login
  const handleStartFaceAuth = async () => {
    setErrorMsg('');
    setFaceConfidence(null);

    const trimmedUser = username.trim().toLowerCase();
    if (!trimmedUser) {
      setErrorMsg('Ketik Username akun terlebih dahulu sebelum melakukan verifikasi wajah.');
      return;
    }

    try {
      const chalRes = await fetch('/api/auth/face-challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser }),
      });
      const chalJson = await chalRes.json().catch(() => ({}));
      if (!chalRes.ok || !chalJson?.success || !chalJson?.referenceFaceUrl) {
        setErrorMsg(chalJson?.message || 'Profil biometrik wajah karyawan tidak ditemukan.');
        return;
      }

      faceChallengeRef.current = {
        referenceFaceUrl: chalJson.referenceFaceUrl,
        fullName: chalJson.fullName || trimmedUser,
      };
      setIsFaceScanning(true);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch (err: any) {
      setIsFaceScanning(false);
      setErrorMsg('Kamera tidak dapat diakses atau izin ditolak: ' + (err?.message || ''));
    }
  };

  const handleCaptureAndVerifyFace = async () => {
    if (!videoRef.current) return;
    setIsLoading(true);
    setErrorMsg('');

    try {
      const trimmedUser = username.trim().toLowerCase();
      const referenceFaceUrl = faceChallengeRef.current?.referenceFaceUrl;
      if (!trimmedUser || !referenceFaceUrl) {
        setErrorMsg('Data profil wajah karyawan tidak ditemukan.');
        setIsLoading(false);
        return;
      }

      const video = videoRef.current;
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      const size = Math.min(vw, vh);
      const startX = (vw - size) / 2;
      const startY = (vh - size) / 2;

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context failed');

      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, startX, startY, size, size, 0, 0, 256, 256);
      const liveSnapshot = canvas.toDataURL('image/jpeg', 0.85);

      const [enrolledVector, liveVector] = await Promise.all([
        extractFaceFingerprint(referenceFaceUrl),
        extractFaceFingerprint(liveSnapshot),
      ]);

      if (!enrolledVector || !liveVector) {
        throw new Error('Gagal mengekstraksi kontur biometrik wajah. Pastikan pencahayaan cukup.');
      }

      const similarity = computeSimilarityScore(enrolledVector, liveVector);
      const confidencePercent = Math.min(99, Math.max(10, Math.round(similarity * 100)));
      setFaceConfidence(confidencePercent);

      if (confidencePercent >= 55) {
        const loginRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            method: 'face',
            username: trimmedUser,
            confidence: confidencePercent,
          }),
        });
        const loginJson = await loginRes.json().catch(() => ({}));
        if (loginRes.ok && loginJson?.success && loginJson?.employee) {
          stopCamera();
          completeLogin(loginJson.employee, `Vermuk Wajah (${confidencePercent}% Match)`);
          return;
        }
        setIsLoading(false);
        setErrorMsg(loginJson?.message || 'Verifikasi wajah ditolak server.');
      } else {
        setIsLoading(false);
        setErrorMsg(
          `Wajah belum cocok (Kemiripan: ${confidencePercent}% — Minimal 55%). Posisikan wajah lurus menghadap kamera.`
        );
      }
    } catch (e: any) {
      setIsLoading(false);
      setErrorMsg('Verifikasi wajah gagal: ' + (e?.message || ''));
    }
  };

  // 3. Sidik Jari / Biometrik Perangkat (WebAuthn Server-Verified, Tanpa Bypass)
  const handleFingerprintAuth = async () => {
    setErrorMsg('');
    const trimmedUser = username.trim().toLowerCase();

    if (!trimmedUser) {
      setErrorMsg('Ketik Username akun terlebih dahulu sebelum verifikasi sidik jari.');
      return;
    }

    if (typeof window === 'undefined' || !window.PublicKeyCredential) {
      setErrorMsg('Browser/perangkat ini belum mendukung sensor sidik jari WebAuthn. Silakan masuk dengan Password.');
      return;
    }

    setIsLoading(true);
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const assertion: any = await navigator.credentials.get({
        publicKey: {
          challenge,
          timeout: 60000,
          userVerification: 'required',
        },
      });

      if (!assertion || !assertion.id) {
        setIsLoading(false);
        setErrorMsg('Verifikasi sidik jari gagal atau belum terdaftar. Silakan login memakai Password.');
        return;
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'fingerprint',
          username: trimmedUser,
          credentialId: assertion.id,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.success && json?.employee) {
        completeLogin(json.employee, 'Sensor Sidik Jari');
      } else {
        setIsLoading(false);
        setErrorMsg(
          json?.message || 'Sidik jari belum terdaftar di server untuk akun ini. Silakan login memakai Password terlebih dahulu.'
        );
      }
    } catch (err: any) {
      setIsLoading(false);
      console.warn('WebAuthn Biometric error:', err);
      if (err?.name === 'NotAllowedError') {
        setErrorMsg('Pemindaian sidik jari dibatalkan oleh pengguna.');
      } else {
        setErrorMsg('Perangkat belum memiliki sidik jari terdaftar untuk akun ini. Silakan masuk memakai Password.');
      }
    }
  };

  const handleSendPasswordRequest = async () => {
    if (!currentEmpProfile) return;
    setIsSendingPasswordRequest(true);
    try {
      const res = await fetch('/api/password-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: currentEmpProfile.id,
          employeeName: currentEmpProfile.fullName,
          division: currentEmpProfile.division,
          username: currentEmpProfile.username,
          passwordHint: currentEmpProfile.password,
          message: `Lupa password login divisi ${
            currentEmpProfile.division === 'purchasing' || currentEmpProfile.division === 'shipping'
              ? 'Purchasing & Shipping'
              : currentEmpProfile.division.toUpperCase()
          }`,
        }),
      });
      if (res.ok) {
        setPasswordRequestSuccess(true);
      } else {
        alert('Gagal mengirim permintaan bantuan. Silakan langsung hubungi Admin via WhatsApp.');
      }
    } catch (err) {
      console.error(err);
      alert('Koneksi terputus. Silakan hubungi Admin via WhatsApp.');
    } finally {
      setIsSendingPasswordRequest(false);
    }
  };

  const brandName = companySettings?.company?.brandName || 'AL HIJAZ GARMENT';
  const legalName = companySettings?.company?.legalName || 'CV AL HIJAZ GARMENT INDONESIA';
  const logoUrl = companySettings?.company?.logoUrl || '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#F1F1F2] overflow-y-auto">
      {/* Kontainer Utama Split-Screen Enterprise (Flat Solid Matte, Tanpa Gradasi) */}
      <div className="relative w-full max-w-[1000px] my-auto bg-white rounded-2xl shadow-[0_20px_55px_-15px_rgba(61,28,0,0.14)] border border-slate-200/90 overflow-hidden grid grid-cols-1 lg:grid-cols-12 animate-in fade-in zoom-in-95 duration-200">
        {/* ===================================================================== */}
        {/* PANEL KIRI (DESKTOP) / HEADER COMPACT (MOBILE): IDENTITAS AL HIJAZ    */}
        {/* ===================================================================== */}
        <div className="lg:col-span-5 bg-[#2A1810] text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative lg:border-r lg:border-[#3D251A]">

          {/* Atas: Logo Resmi ALHIJAZ (White Brand Pill untuk Kontras Sempurna) */}
          <div className="relative space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center bg-white rounded-2xl px-4 py-2.5 shadow-sm border border-orange-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl && logoUrl.trim() ? logoUrl : '/images/alhijaz-logo.png'}
                  alt={`${brandName} - Menebarkan Keanggunan`}
                  className="h-9 sm:h-10 w-auto object-contain"
                />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-orange-200">
                Garment ERP
              </span>
            </div>

            {/* Hero Copy (Desktop) */}
            <div className="hidden lg:block space-y-3.5 pt-4 border-t border-white/10">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-500/15 border border-orange-400/25 text-orange-300 text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 text-orange-400" />
                <span>Sistem Internal Terpadu</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white leading-snug">
                Kendali Penuh Produksi, Rantai Pasok &amp; Keuangan Garment.
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Platform operasional satu pintu untuk pengelolaan SPK, monitoring estafet workshop, HPP produksi, serta laporan keuangan standar SAK EMKM.
              </p>
            </div>

            {/* Highlights Capabilities (Desktop) */}
            <div className="hidden lg:grid gap-4 pt-2">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 h-8 w-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <Layers className="h-4 w-4 text-orange-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">Sinkronisasi Real-Time Divisi</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Terhubung langsung antara Owner, Admin, Desain, Produksi &amp; Purchasing.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 h-8 w-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <Fingerprint className="h-4 w-4 text-orange-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">Otentikasi Multi-Metode</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Dukungan Password divisi, Sidik Jari (WebAuthn), &amp; Verifikasi Wajah.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 h-8 w-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <Building2 className="h-4 w-4 text-orange-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">Kontrol Akses Berbasis Peran</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Proteksi data sensitif dan hak akses terisolasi sesuai jabatan.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bawah: Status & Legal Footer (Desktop) */}
          <div className="hidden lg:flex flex-col gap-1.5 pt-6 mt-8 border-t border-white/10 text-xs text-slate-400">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{legalName}</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Sistem Aktif
              </span>
            </div>
            <p className="text-[11px] text-slate-400/90">
              &copy; {new Date().getFullYear()} PT AKSELARASI LANGKAH DIGITAL. Hak Cipta Dilindungi.
            </p>
          </div>
        </div>

        {/* ===================================================================== */}
        {/* PANEL KANAN: FORM LOGIN BERSIH & MODERN                               */}
        {/* ===================================================================== */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 lg:p-11 flex flex-col justify-center">
          <div className="space-y-6">
            {/* Heading Form */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                  Portal Akses Karyawan &amp; Direksi
                </span>
                <span className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Aktif
                </span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Masuk ke Sistem ERP
              </h2>
              <p className="text-sm text-slate-500">
                Pilih metode otentikasi dan masukkan kredensial akun divisi Anda.
              </p>
            </div>

            {/* Segmented Control Metode Otentikasi */}
            <div className="grid grid-cols-3 p-1 bg-slate-100 rounded-xl border border-slate-200/80 gap-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setErrorMsg('');
                }}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  authMode === 'password'
                    ? 'bg-white text-orange-700 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Lock className={`h-4 w-4 shrink-0 ${authMode === 'password' ? 'text-orange-600' : 'text-slate-400'}`} />
                <span>Password</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('fingerprint');
                  setErrorMsg('');
                  stopCamera();
                }}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  authMode === 'fingerprint'
                    ? 'bg-white text-orange-700 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Fingerprint className={`h-4 w-4 shrink-0 ${authMode === 'fingerprint' ? 'text-orange-600' : 'text-slate-400'}`} />
                <span>Sidik Jari</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('face');
                  setErrorMsg('');
                }}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  authMode === 'face'
                    ? 'bg-white text-orange-700 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Scan className={`h-4 w-4 shrink-0 ${authMode === 'face' ? 'text-orange-600' : 'text-slate-400'}`} />
                <span>Verifikasi Wajah</span>
              </button>
            </div>

            {/* Area Form */}
            <div className="space-y-4">
              {/* Input Username Akun */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Username Akun <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Username akun (cth: owner_alhijaz)"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-orange-600 focus:ring-4 focus:ring-orange-600/15 text-sm font-medium text-slate-900 placeholder:text-sm placeholder:text-slate-400 transition-all"
                  />
                </div>
              </div>

              {/* METODE 1: PASSWORD LOGIN */}
              {authMode === 'password' && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-sm font-semibold text-slate-700">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgotPasswordModalOpen(true);
                          setPasswordRequestSuccess(false);
                        }}
                        className="text-xs font-medium text-slate-500 hover:text-orange-600 flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>Lupa Password?</span>
                      </button>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="h-4 w-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder="Masukkan password akun"
                        className="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-orange-600 focus:ring-4 focus:ring-orange-600/15 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-11 mt-1 flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm shadow-sm hover:shadow transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Memverifikasi Kredensial...</span>
                      </>
                    ) : (
                      <>
                        <span>Masuk ke Sistem</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* METODE 2: SIDIK JARI / SENSOR BIOMETRIK */}
              {authMode === 'fingerprint' && (
                <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200/90 text-center space-y-4 animate-in fade-in">
                  <div className="h-14 w-14 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center mx-auto shadow-2xs">
                    <Fingerprint className="h-7 w-7" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900">
                      Otentikasi Biometrik Perangkat
                    </h3>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                      Gunakan sensor sidik jari HP, Touch ID, atau Windows Hello untuk akses cepat tanpa mengetik password.
                    </p>
                    {!isWebAuthnSupported && (
                      <p className="text-xs text-amber-700 font-medium pt-1">
                        Perangkat ini akan menggunakan mode verifikasi cepat.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleFingerprintAuth}
                    disabled={isLoading}
                    className="w-full h-11 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Menunggu Sensor Biometrik...</span>
                      </>
                    ) : (
                      <>
                        <Fingerprint className="h-4 w-4" />
                        <span>Verifikasi Sidik Jari</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* METODE 3: VERMUK / PENGENALAN WAJAH */}
              {authMode === 'face' && (
                <div className="space-y-3 animate-in fade-in">
                  <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 aspect-video flex items-center justify-center">
                    {isFaceScanning ? (
                      <>
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover scale-x-[-1]"
                        />
                        {/* Overlay Panduan Scan Minimalis */}
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                          <div className="h-36 w-28 sm:h-40 sm:w-32 border-2 border-orange-400/80 rounded-3xl shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]" />
                          <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-slate-950/75 backdrop-blur-sm text-orange-300 px-2.5 py-1 rounded-lg text-xs font-medium border border-white/10">
                            <span className="h-1.5 w-1.5 rounded-full bg-orange-400 animate-pulse" />
                            <span>Kamera Aktif</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-6 text-slate-300 space-y-1.5">
                        <div className="h-11 w-11 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center mx-auto">
                          <Camera className="h-5 w-5 text-slate-300" />
                        </div>
                        <p className="text-xs font-semibold text-white">Kamera Verifikasi Belum Aktif</p>
                        <p className="text-[11px] text-slate-400">
                          Klik tombol di bawah untuk mengaktifkan pemindai wajah
                        </p>
                      </div>
                    )}
                  </div>

                  {faceConfidence !== null && (
                    <div className="text-center">
                      <span
                        className={`inline-block text-xs font-semibold px-3 py-1 rounded-full ${
                          faceConfidence >= 55
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        Kecocokan Wajah: {faceConfidence}%
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    {!isFaceScanning ? (
                      <button
                        type="button"
                        onClick={handleStartFaceAuth}
                        className="flex-1 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
                      >
                        <Camera className="h-4 w-4" />
                        <span>Aktifkan Kamera</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleCaptureAndVerifyFace}
                          disabled={isLoading}
                          className="flex-1 h-11 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.99] disabled:opacity-60 transition-all"
                        >
                          {isLoading ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span>Menganalisis Wajah...</span>
                            </>
                          ) : (
                            <>
                              <Scan className="h-4 w-4" />
                              <span>Scan &amp; Verifikasi</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="h-11 w-11 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                          title="Tutup Kamera"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Success Message */}
              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="font-semibold">{successMsg}</span>
                </div>
              )}

              {/* Error Message */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span className="font-medium">{errorMsg}</span>
                </div>
              )}
            </div>
          </div>

          {/* Footer Sekunder: Install PWA & Copyright Developer */}
          <div className="pt-5 mt-6 border-t border-slate-100 flex flex-col items-center gap-2.5 text-center">
            {onOpenPwaModal && (
              <button
                type="button"
                onClick={onOpenPwaModal}
                className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-[11px] font-medium cursor-pointer transition-colors"
              >
                <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
                <span>Pasang Aplikasi AL HIJAZ ERP di Layar Utama Perangkat</span>
              </button>
            )}
            <p className="text-[11px] text-slate-400 tracking-wide">
              &copy; {new Date().getFullYear()} Developed by{' '}
              <span className="font-bold text-slate-600">PT AKSELERASI LANGKAH DIGITAL</span>
            </p>
          </div>
        </div>
      </div>

      {/* Floating Smart Banner Khusus Pengguna iPhone/iOS */}
      {onOpenPwaModal && <IosInstallBanner onOpenModal={onOpenPwaModal} />}

      {/* Modal Bantuan Lupa Password ke Admin */}
      {isForgotPasswordModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Bantuan Lupa Password</h3>
                  <p className="text-[11px] text-slate-500">Prosedur Keamanan Resmi AL HIJAZ ERP</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotPasswordModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Info Divisi Terpilih */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentEmpProfile.avatar}
                alt={currentEmpProfile.fullName}
                className="h-10 w-10 rounded-full object-cover border border-slate-300"
              />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-bold text-slate-900 truncate">{currentEmpProfile.fullName}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  Divisi:{' '}
                  <b className="text-slate-800 capitalize">
                    {currentEmpProfile.division === 'purchasing' || currentEmpProfile.division === 'shipping'
                      ? 'Purchasing & Shipping'
                      : currentEmpProfile.division.replace('_', ' ')}
                  </b>{' '}
                  &bull; User:{' '}
                  <span className="font-mono text-slate-700 font-semibold">
                    {currentEmpProfile.username}
                  </span>
                </p>
              </div>
            </div>

            {/* SOP Instruction Alert */}
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <ShieldCheck className="h-4 w-4 text-amber-600" />
                <span>Instruksi Keamanan Resmi:</span>
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800">
                Sesuai SOP keamanan AL HIJAZ ERP, password tidak dapat ditampilkan secara publik. Silakan
                konfirmasi langsung ke <b>Admin &amp; Keuangan</b> atau kirimkan notifikasi permintaan reset ke
                Dashboard Admin.
              </p>
            </div>

            {/* Status Sukses Permintaan */}
            {passwordRequestSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2 animate-in zoom-in-95">
                <div className="h-10 w-10 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h4 className="text-xs font-bold text-emerald-900">
                  Notifikasi Terkirim ke Dashboard Admin
                </h4>
                <p className="text-[11px] text-emerald-700 leading-relaxed">
                  Permintaan bantuan password untuk <b>{currentEmpProfile.fullName}</b> telah masuk ke
                  Dashboard Admin.
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSendPasswordRequest}
                disabled={isSendingPasswordRequest}
                className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60"
              >
                {isSendingPasswordRequest ? (
                  <>
                    <Sparkles className="h-4 w-4 animate-spin" />
                    <span>Mengirim Permintaan ke Admin...</span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="h-4 w-4" />
                    <span>Kirim Notifikasi Bantuan ke Admin</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
