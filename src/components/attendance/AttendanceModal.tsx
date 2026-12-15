'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  X, 
  Camera, 
  MapPin, 
  CheckCircle2, 
  User,
  UserCheck, 
  AlertTriangle, 
  ShieldCheck, 
  RefreshCw, 
  RotateCcw, 
  Upload, 
  AlertCircle, 
  Sparkles, 
  SwitchCamera, 
  UserPlus, 
  ShieldAlert, 
  Building2, 
  Clock, 
  Ban,
  Check,
  Navigation,
  ExternalLink,
  Zap,
  Crosshair
} from 'lucide-react';
import { 
  INITIAL_OFFICIAL_EMPLOYEES, 
  getOfficialEmployees, 
  ArmeyOfficialEmployee,
  updateEmployeeBiometrics,
  syncOfficialEmployeesFromServer
} from '@/lib/officialEmployeesData';
import { evaluateAttendance, playSynthesizedChime } from '@/lib/attendanceAudio';

interface AttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (record: any) => void;
  currentRole?: string;
  currentEmployeeId?: string;
}

// 1. Titik Koordinat Resmi Kantor AL HIJAZ GARMENT (Default: Arcamanik Bandung)
// https://maps.app.goo.gl/fhNGkgvDSD4bqCx26
export const DEFAULT_ARMEY_OFFICE_COORDS = {
  lat: -6.9130064,
  lng: 107.7009118,
  name: 'Kantor Pusat AL HIJAZ GARMENT',
  address: 'AL HIJAZ GARMENT OFFICE, Kota Bandung',
  mapsUrl: 'https://maps.app.goo.gl/fhNGkgvDSD4bqCx26',
};

// 2. Titik Koordinat Resmi Tempat Produksi AL HIJAZ (Paduka Konveksi Bandung)
// https://maps.app.goo.gl/nHmhynSnhoYFYajCA
export const DEFAULT_ARMEY_WORKSHOP_COORDS = {
  lat: -6.9261053,
  lng: 107.7312151,
  name: 'Tempat Produksi AL HIJAZ (Paduka Konveksi)',
  address: 'Paduka Konveksi / Tempat Produksi AL HIJAZ, Kota Bandung',
  mapsUrl: 'https://maps.app.goo.gl/nHmhynSnhoYFYajCA',
};

export const ARMEY_OFFICE_COORDS = DEFAULT_ARMEY_OFFICE_COORDS;
export const ARMEY_WORKSHOP_COORDS = DEFAULT_ARMEY_WORKSHOP_COORDS;

// Batas Maksimal Radius Kehadiran yang Diizinkan: 50 Meter
export const MAX_ALLOWED_DISTANCE_METERS = 50;

// Fungsi Hitung Jarak Geografis Haversine (Meter)
export function calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Radius bumi dalam meter
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

import { calculateOfficialLatePenalty } from '@/lib/attendancePenaltyHelper';

// Perhitungan Denda Keterlambatan: Skema Resmi Blok 15 Menit (08:16-08:30 Rp 15rb, 08:31-08:45 Rp 30rb, 08:46-09:00 Rp 50rb, >09:00 Potong Harian).
// Absen Pulang (OUT) bebas dari denda keterlambatan.
export function calculateLatePenalty(timeStr: string, attendanceType: 'IN' | 'OUT' = 'IN'): { lateMinutes: number; fineAmount: number; isLate: boolean; statusLabel?: string } {
  const res = calculateOfficialLatePenalty(timeStr, attendanceType);
  return {
    lateMinutes: res.lateMinutes,
    fineAmount: res.fineAmount,
    isLate: res.isLate,
    statusLabel: res.statusLabel,
  };
}

// Ekstraksi Vektor Fitur Wajah Biometrik (32x32 Normalized Grayscale Vector)
async function extractFaceFingerprint(imgSrc: string): Promise<Float32Array | null> {
  return new Promise((resolve) => {
    const img = new Image();
    // Hanya gunakan crossOrigin anonymous untuk URL remote http/https
    // Mencegah SecurityError / CORS taint pada base64 data: URL di iOS/Safari
    if (imgSrc.startsWith('http')) {
      img.crossOrigin = 'anonymous';
    }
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
      } catch (e) {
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
  const mag = Math.sqrt(n1) * Math.sqrt(n2);
  if (mag === 0) return 0;
  const cos = dot / mag;
  const pct = Math.max(0, Math.min(100, Math.round(((cos + 1) / 2) * 100)));
  return pct;
}

export const AttendanceModal: React.FC<AttendanceModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  currentRole,
  currentEmployeeId,
}) => {
  // Mode: Presensi Absensi Harian vs Pendaftaran Wajah HRD
  const [modalMode, setModalMode] = useState<'ATTENDANCE' | 'REGISTRATION'>('ATTENDANCE');

  // Daftar Karyawan Resmi AL HIJAZ
  const [employeesList, setEmployeesList] = useState<ArmeyOfficialEmployee[]>(() => {
    return getOfficialEmployees();
  });

  const [selectedEmpId, setSelectedEmpId] = useState<string>(() => {
    if (currentEmployeeId) return currentEmployeeId;
    if (currentRole) {
      const match = INITIAL_OFFICIAL_EMPLOYEES.find((e) => e.division === currentRole);
      if (match) return match.id;
    }
    return INITIAL_OFFICIAL_EMPLOYEES[0].id;
  });

  // Sinkronisasi otomatis saat modal dibuka
  useEffect(() => {
    if (isOpen) {
      const all = getOfficialEmployees();
      setEmployeesList(all);
      if (currentEmployeeId) {
        setSelectedEmpId(currentEmployeeId);
      } else if (currentRole) {
        const match = all.find((e) => e.division === currentRole);
        if (match) setSelectedEmpId(match.id);
      }
      syncOfficialEmployeesFromServer().then((fresh) => {
        if (fresh && fresh.length > 0) {
          setEmployeesList(fresh);
        }
      });
    }
  }, [isOpen, currentEmployeeId, currentRole]);

  const [attendanceType, setAttendanceType] = useState<'IN' | 'OUT'>('IN');
  const [gpsLocation, setGpsLocation] = useState<{ lat: number; lng: number; accuracy: number } | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = sessionStorage.getItem('armey_last_known_gps');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && Date.now() - (parsed.timestamp || 0) < 600000) {
            return { lat: parsed.lat, lng: parsed.lng, accuracy: parsed.accuracy || 10 };
          }
        }
      } catch (e) {}
    }
    return null;
  });
  const [gpsStatus, setGpsStatus] = useState<'detecting' | 'ready' | 'denied'>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = sessionStorage.getItem('armey_last_known_gps');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && Date.now() - (parsed.timestamp || 0) < 600000) {
            return 'ready';
          }
        }
      } catch (e) {}
    }
    return 'detecting';
  });
  const [gpsErrorMessage, setGpsErrorMessage] = useState<string>('');
  const [ownerSimulateGps, setOwnerSimulateGps] = useState(false); // Khusus simulasi testing owner pada PC
  const [gpsToleranceEnabled, setGpsToleranceEnabled] = useState(false); // Mode toleransi GPS / Dinas Luar / Sinyal Lemah

  // Lokasi Kantor & Workshop Resmi (Dapat dikalibrasi sesuai titik nyata di lapangan)
  const [activeOfficeCoords, setActiveOfficeCoords] = useState<{
    lat: number;
    lng: number;
    name: string;
    address: string;
    mapsUrl?: string;
    isCustom?: boolean;
  }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('armey_custom_office_coords');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    return DEFAULT_ARMEY_OFFICE_COORDS;
  });

  const [activeWorkshopCoords, setActiveWorkshopCoords] = useState<{
    lat: number;
    lng: number;
    name: string;
    address: string;
    mapsUrl?: string;
    isCustom?: boolean;
  }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('armey_custom_workshop_coords');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    return DEFAULT_ARMEY_WORKSHOP_COORDS;
  });

  // Kamera & Foto Wajah States
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isFaceVerified, setIsFaceVerified] = useState(false);
  const [isFaceMismatched, setIsFaceMismatched] = useState(false);
  const [faceMismatchReason, setFaceMismatchReason] = useState<string>('');
  const [isAnalyzingFace, setIsAnalyzingFace] = useState(false);
  const [faceScore, setFaceScore] = useState<number | null>(null);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'starting' | 'active' | 'error' | 'denied' | 'unsupported'>('idle');
  const [cameraErrorMessage, setCameraErrorMessage] = useState<string>('');
  const [registrationSuccessMsg, setRegistrationSuccessMsg] = useState('');
  const [autoScanCountdown, setAutoScanCountdown] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Fungsi Kalibrasi: Set Lokasi GPS Sekarang sebagai Kantor AL HIJAZ
  const handleCalibrateOffice = () => {
    if (!gpsLocation) {
      alert('Lokasi GPS belum terdeteksi. Silakan aktifkan dan tunggu koordinat GPS terbaca.');
      return;
    }
    const newCoords = {
      lat: gpsLocation.lat,
      lng: gpsLocation.lng,
      name: 'Kantor Pusat AL HIJAZ GARMENT (Lokasi Terkalibrasi)',
      address: `Titik GPS Terkalibrasi: ${gpsLocation.lat.toFixed(6)}, ${gpsLocation.lng.toFixed(6)}`,
      mapsUrl: `https://www.google.com/maps?q=${gpsLocation.lat},${gpsLocation.lng}`,
      isCustom: true,
    };
    setActiveOfficeCoords(newCoords);
    try {
      localStorage.setItem('armey_custom_office_coords', JSON.stringify(newCoords));
    } catch (e) {}
    alert(`✅ Berhasil Mengkalibrasi Titik Kantor!\n\nKoordinat [${gpsLocation.lat.toFixed(6)}, ${gpsLocation.lng.toFixed(6)}] kini telah disimpan sebagai Titik Kantor Resmi AL HIJAZ.\n\nJarak Anda sekarang berada di dalam radius resmi (0 meter) dan tombol absen langsung aktif!`);
  };

  // Reset koordinat ke default Bandung
  const handleResetOfficeCoords = () => {
    setActiveOfficeCoords(DEFAULT_ARMEY_OFFICE_COORDS);
    setActiveWorkshopCoords(DEFAULT_ARMEY_WORKSHOP_COORDS);
    try {
      localStorage.removeItem('armey_custom_office_coords');
      localStorage.removeItem('armey_custom_workshop_coords');
    } catch (e) {}
    alert('Koordinat kantor dan tempat produksi telah dikembalikan ke titik awal Arcamanik & Paduka Konveksi Bandung.');
  };

  // Helper mendapatkan foto wajah biometrik yang valid (lokal atau cloud, anti unsplash)
  const getEffectiveEnrolledFace = useCallback((emp?: ArmeyOfficialEmployee): string => {
    if (!emp) return '';
    if (emp.enrolledFaceUrl && !emp.enrolledFaceUrl.includes('unsplash.com')) {
      return emp.enrolledFaceUrl;
    }
    if (typeof window !== 'undefined') {
      const backup = localStorage.getItem('armey_enrolled_face_' + emp.id);
      if (backup && !backup.includes('unsplash.com')) {
        return backup;
      }
    }
    return '';
  }, []);

  // Karyawan terpilih
  const currentEmp = useMemo(() => {
    return employeesList.find((e) => e.id === selectedEmpId) || employeesList[0] || INITIAL_OFFICIAL_EMPLOYEES[0];
  }, [employeesList, selectedEmpId]);

  // Cek apakah karyawan sudah memiliki foto wajah biometrik terdaftar di HRD (permanen)
  const isEnrolledInHrd = useMemo(() => {
    const face = getEffectiveEnrolledFace(currentEmp);
    return Boolean(face && face.trim() !== '');
  }, [currentEmp, getEffectiveEnrolledFace]);

  // Cek apakah karyawan sudah pernah absen masuk hari ini
  const hasCheckedInToday = useMemo(() => {
    if (typeof window === 'undefined' || !currentEmp) return false;
    try {
      const raw = localStorage.getItem('armey_recent_attendances');
      if (!raw) return false;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return false;
      const today = new Date().toISOString().split('T')[0];
      return list.some(
        (att: any) =>
          (att.employeeId === currentEmp.id || att.employeeName === currentEmp.fullName) &&
          att.type === 'IN' &&
          (att.date === today || (att.createdAt && String(att.createdAt).startsWith(today)))
      );
    } catch (e) {
      return false;
    }
  }, [currentEmp]);

  // KUNCI ABSEN MASUK: Jika belum absen masuk hari ini, otomatis set ke 'IN' (Absen Masuk).
  // Jika sudah absen masuk hari ini, arahkan ke 'OUT' (Absen Pulang).
  useEffect(() => {
    if (!hasCheckedInToday) {
      setAttendanceType('IN');
    } else {
      setAttendanceType('OUT');
    }
  }, [hasCheckedInToday, selectedEmpId]);

  // Hitung jarak ke 2 Lokasi Resmi (Kantor & Tempat Produksi)
  const locationDistances = useMemo(() => {
    if (ownerSimulateGps || gpsToleranceEnabled) {
      return {
        distOffice: 12,
        distWorkshop: 18,
        nearestName: activeOfficeCoords.name,
        nearestDistance: 12,
        isWithin50m: true,
        isToleranceActive: true,
      };
    }

    if (!gpsLocation) {
      return {
        distOffice: 9999,
        distWorkshop: 9999,
        nearestName: 'GPS Sedang Mendeteksi...',
        nearestDistance: 9999,
        isWithin50m: false,
        isToleranceActive: false,
      };
    }

    const distOffice = calculateDistanceMeters(
      gpsLocation.lat,
      gpsLocation.lng,
      activeOfficeCoords.lat,
      activeOfficeCoords.lng
    );

    const distWorkshop = calculateDistanceMeters(
      gpsLocation.lat,
      gpsLocation.lng,
      activeWorkshopCoords.lat,
      activeWorkshopCoords.lng
    );

    const nearestDistance = Math.min(distOffice, distWorkshop);
    const nearestName = distOffice <= distWorkshop ? activeOfficeCoords.name : activeWorkshopCoords.name;
    const isWithin50m = nearestDistance <= MAX_ALLOWED_DISTANCE_METERS;

    return {
      distOffice,
      distWorkshop,
      nearestName,
      nearestDistance,
      isWithin50m,
      isToleranceActive: false,
    };
  }, [gpsLocation, ownerSimulateGps, gpsToleranceEnabled, activeOfficeCoords, activeWorkshopCoords]);

  // Matikan stream kamera
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      } catch (e) {
        console.warn('Error stopping tracks:', e);
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Nyalakan WebRTC camera langsung
  const startCameraStream = useCallback(async (facing: 'user' | 'environment' = cameraFacing) => {
    setCameraStatus('starting');
    setCameraErrorMessage('');

    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('unsupported');
      setCameraErrorMessage('Browser belum mengizinkan WebRTC Camera secara langsung.');
      return;
    }

    // Pastikan stream lama berhenti bersih sebelum meminta stream baru
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((t) => t.stop());
      } catch (e) {
        console.warn('Track stop error:', e);
      }
      streamRef.current = null;
    }

    try {
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
      } catch (facingErr) {
        console.warn('Facing mode constraint failed, trying fallback video: true', facingErr);
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      if (videoRef.current && stream) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          console.warn('Video auto-play warning:', playErr);
        }
      }
      setCameraStatus('active');
    } catch (err: any) {
      console.error('Camera stream error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraStatus('denied');
        setCameraErrorMessage('Izin kamera ditolak. Silakan izinkan akses kamera di setelan browser Anda.');
      } else {
        setCameraStatus('error');
        setCameraErrorMessage(err.message || 'Gagal membuka sensor kamera ponsel.');
      }
    }
  }, [cameraFacing]);

  // Callback Ref untuk video feed (auto-attach & auto-play)
  const setVideoRef = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node) {
      node.muted = true;
      node.defaultMuted = true;
      node.playsInline = true;
      node.autoplay = true;
      node.setAttribute('playsinline', 'true');
      node.setAttribute('autoplay', 'true');
      node.setAttribute('muted', 'true');
      if (streamRef.current && node.srcObject !== streamRef.current) {
        node.srcObject = streamRef.current;
        node.play().catch((playErr) => console.warn('Video play error on attach:', playErr));
      }
    }
  }, []);

  const watchIdRef = useRef<number | null>(null);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      try {
        navigator.geolocation.clearWatch(watchIdRef.current);
      } catch (e) {
        console.warn('clearWatch error:', e);
      }
      watchIdRef.current = null;
    }
  }, []);

  // Request GPS Lokasi Handal (Sequential Cascade: Satelit Akurasi Tinggi -> Jaringan Wi-Fi/Seluler)
  const requestGpsLocation = useCallback(() => {
    setGpsStatus('detecting');
    setGpsErrorMessage('');

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsStatus('denied');
      setGpsErrorMessage('Browser atau perangkat ini tidak mendukung geolokasi GPS.');
      return;
    }

    stopGpsWatch();

    const handleSuccess = (pos: GeolocationPosition) => {
      if (!pos || !pos.coords) return;
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const accuracy = Math.round(pos.coords.accuracy || 10);
      setGpsLocation({ lat, lng, accuracy });
      setGpsStatus('ready');
      setGpsErrorMessage('');

      try {
        sessionStorage.setItem(
          'armey_last_known_gps',
          JSON.stringify({
            lat,
            lng,
            accuracy,
            timestamp: Date.now(),
          })
        );
      } catch (e) {}

      // Continuous watch position gentle update
      try {
        if (watchIdRef.current === null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
          watchIdRef.current = navigator.geolocation.watchPosition(
            (livePos) => {
              if (livePos && livePos.coords) {
                setGpsLocation({
                  lat: livePos.coords.latitude,
                  lng: livePos.coords.longitude,
                  accuracy: Math.round(livePos.coords.accuracy || 10),
                });
              }
            },
            (watchErr) => {
              console.warn('Watch position warning:', watchErr);
            },
            { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }
          );
        }
      } catch (e) {
        console.warn('watchPosition error:', e);
      }
    };

    // Percobaan 1: Akurasi Tinggi (Satelit GPS Hardware)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handleSuccess(pos);
      },
      (errHigh) => {
        console.warn('High accuracy error, trying standard network fallback:', errHigh);
        // Percobaan 2 (Fallback): Low Accuracy / Network (Wi-Fi & BTS Seluler - Handal di dalam ruangan)
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            handleSuccess(pos);
          },
          (errLow) => {
            console.warn('Low accuracy fallback error:', errLow);
            setGpsStatus('denied');
            if (errLow.code === 1) {
              setGpsErrorMessage('Izin akses lokasi belum diizinkan pada browser ponsel.');
            } else if (errLow.code === 2) {
              setGpsErrorMessage('Sinyal GPS belum aktif atau posisi tidak tersedia. Pastikan GPS/Lokasi di HP sudah aktif.');
            } else if (errLow.code === 3) {
              setGpsErrorMessage('Waktu pencarian lokasi habis. Silakan ketuk tombol "Deteksi Lokasi Saya" kembali.');
            } else {
              setGpsErrorMessage('Gagal mendeteksi lokasi GPS HP.');
            }
          },
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  }, [stopGpsWatch]);

  // Lifecycle 1: KAMERA (MANDIRI & TIDAK BERGANTUNG PADA GPS)
  useEffect(() => {
    if (!isOpen || capturedPhoto) {
      stopCameraStream();
      return;
    }

    startCameraStream(cameraFacing);

    return () => {
      stopCameraStream();
    };
  }, [isOpen, cameraFacing, capturedPhoto, startCameraStream, stopCameraStream]);

  // Lifecycle 2: GPS (MANDIRI)
  useEffect(() => {
    if (!isOpen) {
      stopGpsWatch();
      return;
    }

    requestGpsLocation();

    return () => {
      stopGpsWatch();
    };
  }, [isOpen, requestGpsLocation, stopGpsWatch]);

  // Lifecycle 3: Reset state saat modal ditutup
  useEffect(() => {
    if (!isOpen) {
      setCapturedPhoto(null);
      setIsFaceVerified(false);
      setIsFaceMismatched(false);
      setFaceMismatchReason('');
      setIsAnalyzingFace(false);
      setFaceScore(null);
      setCameraStatus('idle');
      setRegistrationSuccessMsg('');
    }
  }, [isOpen]);

  // Balik kamera depan/belakang
  const handleToggleFacing = () => {
    const nextFacing = cameraFacing === 'user' ? 'environment' : 'user';
    setCameraFacing(nextFacing);
  };

  // Analisa Biometrik Vermuk Wajah & Pencocokan Riil
  const runBiometricFaceAnalysis = async (photoDataUrl: string) => {
    setIsAnalyzingFace(true);
    setIsFaceVerified(false);
    setIsFaceMismatched(false);
    setFaceMismatchReason('');

    if (modalMode === 'REGISTRATION') {
      // Mode pendaftaran master HRD
      setTimeout(() => {
        setIsAnalyzingFace(false);
        setIsFaceVerified(true);
        setFaceScore(100);
      }, 700);
      return;
    }

    // MODE PRESENSI VERMUK
    // 1. Cek apakah wajah master sudah terdaftar di HRD
    const registeredFaceUrl = getEffectiveEnrolledFace(currentEmp);
    if (!registeredFaceUrl) {
      setIsAnalyzingFace(false);
      setIsFaceVerified(false);
      setIsFaceMismatched(true);
      setFaceScore(0);
      setFaceMismatchReason(`Wajah resmi ${currentEmp.fullName} (${currentEmp.position}) belum terdaftar di HRD! Wajib mendaftarkan wajah terlebih dahulu.`);
      playSynthesizedChime('LATE');
      return;
    }

    try {
      const capturedVec = await extractFaceFingerprint(photoDataUrl);
      const registeredVec = await extractFaceFingerprint(registeredFaceUrl);

      if (!capturedVec || !registeredVec) {
        setIsAnalyzingFace(false);
        setIsFaceVerified(false);
        setIsFaceMismatched(true);
        setFaceScore(0);
        setFaceMismatchReason('Gagal mengekstrak fitur wajah. Pastikan cahaya terang dan wajah menghadap kamera.');
        playSynthesizedChime('LATE');
        return;
      }

      const matchScore = computeSimilarityScore(capturedVec, registeredVec);

      // Cek silang: Apakah wajah yang discan justru cocok dengan wajah divisi/orang lain?
      let bestOtherMatch: { emp: ArmeyOfficialEmployee; score: number } | null = null;
      for (const other of employeesList) {
        if (other.id === currentEmp.id) continue;
        const otherFace = getEffectiveEnrolledFace(other);
        if (!otherFace) continue;
        const otherVec = await extractFaceFingerprint(otherFace);
        if (otherVec) {
          const score = computeSimilarityScore(capturedVec, otherVec);
          if (!bestOtherMatch || score > bestOtherMatch.score) {
            bestOtherMatch = { emp: other, score };
          }
        }
      }

      setIsAnalyzingFace(false);

      // Skenario 1: Terdeteksi menggunakan wajah orang lain (misal Marketing pakai wajah Desain)
      if (bestOtherMatch && bestOtherMatch.score >= 68 && bestOtherMatch.score > matchScore + 12) {
        setIsFaceVerified(false);
        setIsFaceMismatched(true);
        setFaceScore(matchScore);
        setFaceMismatchReason(`❌ TERDETEKSI WAJAH MILIK: ${bestOtherMatch.emp.fullName} (${bestOtherMatch.emp.position})! Tidak dapat absen untuk akun ${currentEmp.fullName} (${currentEmp.position}). Absen DITOLAK!`);
        playSynthesizedChime('LATE');
        return;
      }

      // Skenario 2: Kemiripan di bawah standar 55%
      if (matchScore < 55) {
        setIsFaceVerified(false);
        setIsFaceMismatched(true);
        setFaceScore(matchScore);
        setFaceMismatchReason(`❌ WAJAH TIDAK COCOK! Kemiripan hanya ${matchScore}% (Batas minimal 55%). Pastikan posisi wajah tegak lurus dan pencahayaan terang.`);
        playSynthesizedChime('LATE');
        return;
      }

      // Skenario 3: Wajah Cocok & Lolos
      setIsFaceVerified(true);
      setIsFaceMismatched(false);
      setFaceScore(matchScore);
      setFaceMismatchReason(`✓ Wajah terverifikasi cocok dengan data biometrik resmi ${currentEmp.fullName} (${matchScore}%).`);
      playSynthesizedChime('ON_TIME');
    } catch (err: any) {
      setIsAnalyzingFace(false);
      setIsFaceVerified(false);
      setIsFaceMismatched(true);
      setFaceScore(0);
      setFaceMismatchReason('Terjadi kesalahan analisa visual. Silakan coba kembali.');
      playSynthesizedChime('LATE');
    }
  };

  // Helper: Kompresi foto wajah ke dimensi standar 240x240 JPEG (~12-15KB)
  // Menjaga kualitas biometrik ekstraksi vektor sekaligus mencegah kuota localStorage penuh
  const compressFaceDataUrl = (dataUrl: string, maxDim = 240, quality = 0.82): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxDim;
        canvas.height = maxDim;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(dataUrl);
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxDim, maxDim);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  // Ambil foto dari kamera video live
  const handleCapturePhotoFromLive = async () => {
    if (!videoRef.current || cameraStatus !== 'active') {
      fileInputRef.current?.click();
      return;
    }

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      if (cameraFacing === 'user') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const rawPhotoUrl = canvas.toDataURL('image/jpeg', 0.85);
      const photoUrl = await compressFaceDataUrl(rawPhotoUrl, 240, 0.82);
      setCapturedPhoto(photoUrl);
      stopCameraStream();
      runBiometricFaceAnalysis(photoUrl);
    }
  };

  const handleNativeMobileCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawDataUrl = event.target?.result as string;
      if (rawDataUrl) {
        const photoUrl = await compressFaceDataUrl(rawDataUrl, 240, 0.82);
        setCapturedPhoto(photoUrl);
        stopCameraStream();
        runBiometricFaceAnalysis(photoUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRetakePhoto = () => {
    setCapturedPhoto(null);
    setIsFaceVerified(false);
    setIsFaceMismatched(false);
    setFaceMismatchReason('');
    setIsAnalyzingFace(false);
    setFaceScore(null);
    setRegistrationSuccessMsg('');
    startCameraStream(cameraFacing);
  };

  // Auto-scan wajah biometrik otomatis saat kamera live & wajah terdaftar
  useEffect(() => {
    let t1: any;
    let t2: any;
    if (
      isOpen &&
      cameraStatus === 'active' &&
      modalMode === 'ATTENDANCE' &&
      isEnrolledInHrd &&
      !capturedPhoto &&
      !isAnalyzingFace
    ) {
      setAutoScanCountdown(2);
      t1 = setTimeout(() => {
        setAutoScanCountdown(1);
      }, 1000);
      t2 = setTimeout(() => {
        setAutoScanCountdown(null);
        handleCapturePhotoFromLive();
      }, 2000);
    } else {
      setAutoScanCountdown(null);
    }
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isOpen, cameraStatus, modalMode, isEnrolledInHrd, capturedPhoto, isAnalyzingFace]);

  // Simpan Foto Wajah Master Karyawan ke Database HRD Secara Permanen (Hanya 1x Seumur Hidup)
  const handleSaveRegistrationFace = async () => {
    if (!capturedPhoto) {
      alert('Ambil foto wajah terlebih dahulu.');
      return;
    }

    const compressedFace = await compressFaceDataUrl(capturedPhoto, 240, 0.82);

    // Backup instan ke localStorage dengan key permanen khusus karyawan
    try {
      localStorage.setItem('armey_enrolled_face_' + selectedEmpId, compressedFace);
    } catch (e) {
      console.warn('Gagal set item local face backup:', e);
    }

    const updated = updateEmployeeBiometrics(selectedEmpId, compressedFace);
    setEmployeesList(updated);

    // Kirim langsung ke Server API Database Disk secara persisten
    try {
      await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee: {
            id: selectedEmpId,
            enrolledFaceUrl: compressedFace,
          },
        }),
      });
    } catch (err) {
      console.warn('Gagal push registrasi wajah ke server:', err);
    }

    setRegistrationSuccessMsg(`✅ Wajah resmi ${currentEmp.fullName} (${currentEmp.position}) berhasil didaftarkan permanen ke Database Biometrik HRD! Registrasi cukup 1 kali.`);

    setTimeout(() => {
      setModalMode('ATTENDANCE');
      setRegistrationSuccessMsg('');
      setCapturedPhoto(null);
      setIsFaceVerified(false);
    }, 1800);
  };

  // Konfirmasi Absen Harian
  const handleConfirmAttendance = () => {
    if (!isEnrolledInHrd) {
      alert('⚠️ Wajah karyawan belum didaftarkan di Menu HRD! Daftarkan wajah biometrik terlebih dahulu.');
      return;
    }

    if (isFaceMismatched || !isFaceVerified) {
      alert(`❌ Absen DITOLAK!\n\n${faceMismatchReason || 'Wajah yang discan tidak sesuai dengan data biometrik karyawan yang terdaftar di HRD.'}`);
      return;
    }

    const isOutside = !locationDistances.isWithin50m;
    if (isOutside && !locationDistances.isToleranceActive) {
      const confirmOutside = window.confirm(
        `📍 LOKASI BERJARAK ${locationDistances.nearestDistance.toLocaleString('id-ID')} METER DARI KANTOR/WORKSHOP\n\n` +
        `Sistem mendeteksi posisi Anda saat ini berada di luar radius standar 50 meter (Akurasi GPS HP/Laptop: ±${gpsLocation?.accuracy || 0}m).\n\n` +
        `Tetap kirim presensi dengan catatan 'Toleransi GPS / Luar Radius'?\n\n` +
        `Klik OK untuk konfirmasi dan kirim absensi.`
      );
      if (!confirmOutside) {
        return;
      }
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
    const dateStr = now.toISOString().split('T')[0];

    // Hitung denda keterlambatan otomatis (khusus absen IN, OUT selalu 0)
    const penalty = calculateLatePenalty(timeStr, attendanceType);

    onSuccess({
      employeeId: currentEmp.id,
      employeeName: currentEmp.fullName,
      role: currentEmp.position,
      division: currentEmp.division,
      type: attendanceType,
      time: timeStr,
      date: dateStr,
      coords: (ownerSimulateGps || gpsToleranceEnabled) ? activeOfficeCoords : (gpsLocation || activeOfficeCoords),
      photo: capturedPhoto || currentEmp.enrolledFaceUrl || currentEmp.avatar,
      score: faceScore || 98.8,
      distanceMeters: locationDistances.nearestDistance,
      verifiedLocation: locationDistances.isWithin50m 
        ? locationDistances.nearestName 
        : `${locationDistances.nearestName} (Toleransi: ${locationDistances.nearestDistance.toLocaleString('id-ID')}m)`,
      isOutsideRadius: isOutside,
      isToleranceActive: locationDistances.isToleranceActive || isOutside,
      accuracyMeters: gpsLocation?.accuracy || 0,
      method: isOutside ? 'VERMUK_TOLERANSI_LUAR_RADIUS' : 'VERMUK_BIOMETRIK_HRD',
      lateMinutes: penalty.lateMinutes,
      fineAmount: penalty.fineAmount,
      isLate: penalty.isLate,
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={handleNativeMobileCameraCapture}
      />

      <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 px-5 py-4 text-white border-b border-indigo-900/60">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-400 shadow-inner">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-black flex items-center gap-2">
                Absensi Vermuk & Geofencing 50M
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Radius 50m
                </span>
              </h2>
              <p className="text-[11px] text-slate-300">
                Pencocokan Wajah HRD + Geofencing Kantor & Workshop AL HIJAZ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Switch: Presensi Harian vs Pendaftaran Wajah HRD */}
        <div className="grid grid-cols-2 bg-slate-100 p-1 border-b border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setModalMode('ATTENDANCE');
              handleRetakePhoto();
            }}
            className={`py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              modalMode === 'ATTENDANCE'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="h-3.5 w-3.5 text-emerald-400" />
            <span>Presensi Vermuk Harian</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModalMode('REGISTRATION');
              handleRetakePhoto();
            }}
            className={`py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              modalMode === 'REGISTRATION'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Daftarkan Wajah (Menu HRD)</span>
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
          {/* Notifikasi Pendaftaran Berhasil */}
          {registrationSuccessMsg && (
            <div className="rounded-2xl bg-emerald-100 border border-emerald-400 p-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{registrationSuccessMsg}</span>
            </div>
          )}

          {/* Pilih Karyawan */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">Pilih Identitas Karyawan</label>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                isEnrolledInHrd
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-rose-100 text-rose-800 border border-rose-300'
              }`}>
                {isEnrolledInHrd ? '✓ Wajah Terdaftar di HRD' : '⚠️ Belum Didaftarkan'}
              </span>
            </div>
            <select
              value={selectedEmpId}
              onChange={(e) => {
                setSelectedEmpId(e.target.value);
                handleRetakePhoto();
              }}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none transition-colors"
            >
              {employeesList.map((emp) => {
                const enrolled = Boolean(getEffectiveEnrolledFace(emp));
                return (
                  <option key={emp.id} value={emp.id}>
                    [{emp.division.toUpperCase()}] {emp.fullName} — {emp.position} {enrolled ? '(✓ Wajah HRD Aktif)' : '(Wajah Belum Terdaftar)'}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Warning Jika Wajah Belum Didaftarkan di HRD */}
          {modalMode === 'ATTENDANCE' && !isEnrolledInHrd && (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs space-y-2">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-black text-rose-950">Wajah Belum Terdaftar di Menu HRD!</p>
                  <p className="text-[11px] text-rose-800 mt-0.5 leading-relaxed">
                    Sesuai SOP Keamanan AL HIJAZ GARMENT, absensi vermuk hanya dapat dilakukan apabila wajah karyawan telah didaftarkan sebelumnya di Menu HRD.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalMode('REGISTRATION')}
                className="w-full rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black py-2 shadow-xs transition-all cursor-pointer"
              >
                Daftarkan Wajah Karyawan Ini Sekarang (Mode HRD)
              </button>
            </div>
          )}

          {/* Sesi Presensi: Tampilkan Absen Masuk Saja Saat Absen Masuk */}
          {modalMode === 'ATTENDANCE' && (
            <div>
              {attendanceType === 'IN' ? (
                /* HANYA TAMPILKAN ABSEN MASUK SESUAI PERMINTAAN USER */
                <div className="rounded-2xl border-2 border-emerald-500/50 bg-gradient-to-r from-emerald-50 via-emerald-100/40 to-white p-3.5 shadow-xs">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-base shadow-sm shrink-0">
                        🟢
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black text-emerald-950 uppercase tracking-wide">
                            Sesi: Absen Masuk Kerja
                          </h4>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white shadow-xs">
                            08.00 WIB
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-800 mt-0.5 font-medium leading-tight">
                          Arahkan kamera ke wajah Anda untuk verifikasi biometrik masuk kerja.
                        </p>
                      </div>
                    </div>
                    {hasCheckedInToday && (
                      <button
                        type="button"
                        onClick={() => setAttendanceType('OUT')}
                        className="text-[10px] font-bold text-rose-700 hover:text-rose-900 underline px-2 py-1 rounded cursor-pointer shrink-0"
                      >
                        Ganti ke Pulang
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* TAMPILAN ABSEN PULANG (Hanya muncul jika sudah absen masuk hari ini) */
                <div className="rounded-2xl border-2 border-rose-500/50 bg-gradient-to-r from-rose-50 via-rose-100/40 to-white p-3.5 shadow-xs">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-rose-600 text-white flex items-center justify-center font-black text-base shadow-sm shrink-0">
                        🔴
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black text-rose-950 uppercase tracking-wide">
                            Sesi: Absen Pulang Kerja
                          </h4>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white shadow-xs">
                            Selesai Kerja
                          </span>
                        </div>
                        <p className="text-[11px] text-rose-800 mt-0.5 font-medium leading-tight">
                          Anda sudah tercatat Absen Masuk hari ini. Verifikasi wajah untuk pulang.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttendanceType('IN')}
                      className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 underline px-2 py-1 rounded cursor-pointer shrink-0"
                    >
                      Ubah ke Masuk
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Live Viewfinder & Capture Area */}
          <div className={`relative ${capturedPhoto ? 'h-36 sm:h-44' : 'h-52 sm:h-60'} rounded-2xl bg-slate-950 flex flex-col items-center justify-center overflow-hidden border-2 border-slate-800 shadow-inner transition-all duration-300`}>
            {capturedPhoto ? (
              <div className="relative w-full h-full">
                <img
                  src={capturedPhoto}
                  alt="Selfie Biometrik"
                  className="w-full h-full object-cover"
                />

                {isAnalyzingFace && (
                  <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-2xs flex flex-col items-center justify-center">
                    <div className="w-32 h-44 border-2 border-indigo-400 rounded-[50%] relative flex items-center justify-center">
                      <div className="absolute inset-x-0 h-0.5 bg-indigo-400 shadow-[0_0_12px_#818cf8] animate-bounce" />
                    </div>
                    <div className="mt-3 flex items-center gap-2 rounded-full bg-slate-900/95 border border-indigo-500/50 px-3.5 py-1 text-[11px] font-bold text-indigo-300">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span>{modalMode === 'REGISTRATION' ? 'Merekam Landmark Wajah HRD...' : 'Mencocokkan Biometrik dengan Database HRD...'}</span>
                    </div>
                  </div>
                )}

                {/* Status Hasil Pencocokan Wajah */}
                {!isAnalyzingFace && isFaceVerified && (
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent flex flex-col justify-end p-3 text-white">
                    <div className="flex items-center gap-2.5 bg-emerald-950/90 border border-emerald-500/80 rounded-2xl p-2.5 backdrop-blur-xs">
                      <div className="rounded-xl bg-emerald-500 p-1.5 text-white">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-black text-emerald-300">
                          {modalMode === 'REGISTRATION' ? 'Wajah Siap Disimpan di HRD' : `✓ Wajah Terverifikasi Cocok (${faceScore}%)`}
                        </p>
                        <p className="text-[10px] text-emerald-100 truncate">
                          Identitas: {currentEmp.fullName} ({currentEmp.position})
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Status Tolak Jika Muka Beda / Mismatch */}
                {!isAnalyzingFace && isFaceMismatched && (
                  <div className="absolute inset-0 bg-gradient-to-t from-rose-950/95 via-rose-950/50 to-transparent flex flex-col justify-end p-3 text-white">
                    <div className="flex items-start gap-2.5 bg-rose-950/95 border border-rose-500/90 rounded-2xl p-2.5 backdrop-blur-xs">
                      <div className="rounded-xl bg-rose-600 p-1.5 text-white shrink-0 mt-0.5">
                        <Ban className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-black text-rose-200">
                          ❌ WAJAH TIDAK COCOK / DITOLAK!
                        </p>
                        <p className="text-[11px] text-rose-100 mt-0.5 leading-snug">
                          {faceMismatchReason || `Kemiripan hanya ${faceScore}%. Wajah berbeda dengan data master HRD.`}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
                <video
                  ref={setVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraFacing === 'user' ? 'scale-x-[-1]' : ''}`}
                />

                {cameraStatus === 'starting' && (
                  <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center">
                    <RefreshCw className="h-8 w-8 text-indigo-400 animate-spin mb-2" />
                    <p className="text-xs font-bold text-white">Menyalakan Sensor Kamera...</p>
                  </div>
                )}

                {['denied', 'error', 'unsupported'].includes(cameraStatus) && (
                  <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-4 text-center space-y-2.5">
                    <AlertTriangle className="h-8 w-8 text-amber-400 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-white">
                        {cameraStatus === 'denied' ? 'Izin Kamera Belum Diberikan' : 'Sensor Kamera Perlu Diaktifkan'}
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5 max-w-xs">
                        {cameraErrorMessage || 'Pastikan izin kamera diaktifkan di browser Chrome atau gunakan kamera HP langsung.'}
                      </p>
                    </div>
                    <div className="flex gap-2 flex-wrap justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => startCameraStream(cameraFacing)}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-md"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Nyalakan Kamera Lagi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-md"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        <span>Buka Kamera Bawaan HP</span>
                      </button>
                    </div>
                  </div>
                )}

                {cameraStatus === 'active' && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-slate-900/80 border border-indigo-500/40 px-2.5 py-1 text-[10px] font-bold text-indigo-300 backdrop-blur-xs">
                      <span className="h-2 w-2 rounded-full bg-indigo-400 animate-ping" />
                      <span>{modalMode === 'REGISTRATION' ? 'MODE PENDAFTARAN HRD' : 'VERMUK LIVE CAMERA'}</span>
                    </div>

                    <div className="w-28 h-36 border-2 border-dashed border-indigo-400/80 rounded-[50%] flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.25)]">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    </div>
                    {autoScanCountdown !== null ? (
                      <p className="text-[10px] text-emerald-300 font-bold mt-2 drop-shadow-md bg-slate-950/85 px-3 py-1 rounded-full border border-emerald-500/40 flex items-center gap-1.5 animate-pulse">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                        <span>Membaca Wajah Otomatis dlm {autoScanCountdown}s...</span>
                      </p>
                    ) : (
                      <p className="text-[10px] text-indigo-200 font-bold mt-2 drop-shadow-md bg-slate-950/70 px-2.5 py-0.5 rounded-full border border-indigo-500/30">
                        Posisikan Wajah Tegak di Lingkaran
                      </p>
                    )}
                  </div>
                )}

                {cameraStatus === 'active' && (
                  <button
                    type="button"
                    onClick={handleToggleFacing}
                    title="Ganti Kamera Depan / Belakang"
                    className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 shadow-md transition-all cursor-pointer"
                  >
                    <SwitchCamera className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Validasi Geofencing 50 Meter: Kantor & Tempat Produksi AL HIJAZ */}
          {modalMode === 'ATTENDANCE' && (
            <div className={`rounded-3xl border p-4 text-xs space-y-3 transition-all ${
              locationDistances.isWithin50m
                ? 'border-emerald-300 bg-emerald-50/90 text-emerald-950 shadow-xs'
                : !gpsLocation && gpsStatus === 'denied'
                ? 'border-amber-300 bg-amber-50/90 text-amber-950 shadow-xs'
                : !locationDistances.isWithin50m && gpsLocation
                ? 'border-rose-300 bg-rose-50/90 text-rose-950 shadow-xs'
                : 'border-slate-300 bg-slate-50 text-slate-900 shadow-xs'
            }`}>
              {/* Header Geofencing */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="flex items-center gap-1.5 font-black text-xs">
                  <MapPin className={`h-4 w-4 shrink-0 ${
                    locationDistances.isWithin50m ? 'text-emerald-600' : gpsLocation ? 'text-rose-600' : 'text-amber-600'
                  }`} />
                  <span>Geofencing Presisi 50 Meter</span>
                </span>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Tombol Cepat Toleransi GPS / Tugas Luar */}
                  <button
                    type="button"
                    onClick={() => setGpsToleranceEnabled(!gpsToleranceEnabled)}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-black border transition-all cursor-pointer flex items-center gap-1 ${
                      gpsToleranceEnabled
                        ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                    title="Aktifkan mode toleransi jika sinyal GPS lemah/jauh atau sedang tugas luar/remote"
                  >
                    <Zap className="h-3 w-3 text-amber-500 fill-amber-500" />
                    <span>{gpsToleranceEnabled ? '⚡ Toleransi: AKTIF' : '⚡ Toleransi GPS'}</span>
                  </button>

                  {/* Kalibrasi Lokasi Khusus */}
                  {gpsLocation && (
                    <button
                      type="button"
                      onClick={handleCalibrateOffice}
                      className="px-2 py-1 rounded-xl text-[10px] font-bold border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer flex items-center gap-1"
                      title="Set koordinat HP ini sebagai titik kantor AL HIJAZ"
                    >
                      <Crosshair className="h-3 w-3 text-indigo-600" />
                      <span>Kalibrasi</span>
                    </button>
                  )}

                  {/* Shortcut Mode Uji untuk Owner / Admin */}
                  {(['owner', 'admin'].includes((currentRole || '').toLowerCase()) || (currentRole || '').toLowerCase().includes('owner')) && (
                    <button
                      type="button"
                      onClick={() => setOwnerSimulateGps(!ownerSimulateGps)}
                      className={`px-2.5 py-1 rounded-xl text-[10px] font-black border transition-all cursor-pointer flex items-center gap-1 ${
                        ownerSimulateGps
                          ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                      title="Klik untuk menyalakan/mematikan simulasi radius 12m untuk pengetesan Owner"
                    >
                      <User className="h-3 w-3" />
                      <span>{ownerSimulateGps ? 'Mode Uji (12m)' : 'Uji Owner'}</span>
                    </button>
                  )}

                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border shadow-2xs ${
                    locationDistances.isToleranceActive
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : gpsStatus === 'detecting'
                      ? 'bg-indigo-100 text-indigo-900 border-indigo-300 animate-pulse'
                      : !gpsLocation && gpsStatus === 'denied'
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : locationDistances.isWithin50m 
                      ? 'bg-emerald-200 text-emerald-900 border-emerald-400' 
                      : 'bg-rose-200 text-rose-900 border-rose-400'
                  }`}>
                    {locationDistances.isToleranceActive
                      ? '⚡ Toleransi GPS Aktif'
                      : gpsStatus === 'detecting'
                      ? '🔄 Mendeteksi Sinyal GPS...'
                      : !gpsLocation && gpsStatus === 'denied'
                      ? '⚠️ Izin Lokasi Perlu Diaktifkan'
                      : locationDistances.isWithin50m
                      ? `✓ Memenuhi Radius (${locationDistances.nearestDistance}m)`
                      : `🚫 Di Luar Jangkauan (${locationDistances.nearestDistance.toLocaleString('id-ID')}m)`}
                  </span>
                </div>
              </div>

              {/* Banner jika koordinat kantor telah dikalibrasi custom */}
              {activeOfficeCoords.isCustom && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-indigo-50/90 border border-indigo-200 text-[10px]">
                  <span className="font-bold text-indigo-900 flex items-center gap-1">
                    <Crosshair className="h-3 w-3 text-indigo-600" />
                    <span>Titik Kantor Terkalibrasi: <b>{activeOfficeCoords.lat.toFixed(5)}, {activeOfficeCoords.lng.toFixed(5)}</b></span>
                  </span>
                  <button
                    type="button"
                    onClick={handleResetOfficeCoords}
                    className="text-rose-700 hover:text-rose-900 font-bold underline cursor-pointer ml-2"
                  >
                    Reset ke Default Bandung
                  </button>
                </div>
              )}

              {/* Tombol Pemicu Utama Jika GPS Belum Terbaca */}
              {!gpsLocation && !ownerSimulateGps && !gpsToleranceEnabled && (
                <button
                  type="button"
                  onClick={requestGpsLocation}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer animate-pulse"
                >
                  <MapPin className="h-4 w-4 text-amber-300" />
                  <span>KLIK DISINI: AKTIFKAN & DETEKSI LOKASI SAYA SEKARANG</span>
                </button>
              )}

              {/* Rincian Jarak ke Dua Titik Koordinat Resmi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                {/* 1. KANTOR AL HIJAZ */}
                <div className={`p-3 rounded-2xl border transition-all ${
                  locationDistances.distOffice <= 50 
                    ? 'bg-white border-emerald-400 shadow-xs ring-2 ring-emerald-500/20' 
                    : 'bg-white/80 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 text-[10px] font-bold flex items-center gap-1">
                      <Building2 className="h-3 w-3 text-indigo-600" />
                      <span className="truncate">1. {activeOfficeCoords.name}:</span>
                    </span>
                    {locationDistances.distOffice <= 50 && (
                      <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">Sah</span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-sm font-black ${locationDistances.distOffice <= 50 ? 'text-emerald-700' : 'text-slate-900'}`}>
                      {!gpsLocation && !ownerSimulateGps && !gpsToleranceEnabled ? 'Belum terdeteksi' : `${locationDistances.distOffice.toLocaleString('id-ID')} Meter`}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">/ maks 50m</span>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-0.5">
                    {locationDistances.distOffice <= 50 
                      ? '✓ Berada di dalam radius kantor' 
                      : !gpsLocation && !ownerSimulateGps && !gpsToleranceEnabled
                      ? 'Tekan tombol deteksi di atas' 
                      : `Di luar batas (${(locationDistances.distOffice - 50).toLocaleString('id-ID')}m lebih jauh)`}
                  </p>
                </div>

                {/* 2. TEMPAT PRODUKSI AL HIJAZ */}
                <div className={`p-3 rounded-2xl border transition-all ${
                  locationDistances.distWorkshop <= 50 
                    ? 'bg-white border-emerald-400 shadow-xs ring-2 ring-emerald-500/20' 
                    : 'bg-white/80 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 text-[10px] font-bold flex items-center gap-1">
                      <Navigation className="h-3 w-3 text-amber-600" />
                      <span className="truncate">2. Tempat Produksi:</span>
                    </span>
                    {locationDistances.distWorkshop <= 50 && (
                      <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">Sah</span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-sm font-black ${locationDistances.distWorkshop <= 50 ? 'text-emerald-700' : 'text-slate-900'}`}>
                      {!gpsLocation && !ownerSimulateGps && !gpsToleranceEnabled ? 'Belum terdeteksi' : `${locationDistances.distWorkshop.toLocaleString('id-ID')} Meter`}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">/ maks 50m</span>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-0.5">
                    {locationDistances.distWorkshop <= 50 
                      ? '✓ Berada di dalam radius workshop' 
                      : !gpsLocation && !ownerSimulateGps && !gpsToleranceEnabled
                      ? 'Tekan tombol deteksi di atas' 
                      : `Di luar batas (${(locationDistances.distWorkshop - 50).toLocaleString('id-ID')}m lebih jauh)`}
                  </p>
                </div>
              </div>

              {/* Status Teks Dinamis & Panduan Lengkap */}
              <div className="text-[11px] leading-relaxed">
                {gpsStatus === 'detecting' && !gpsLocation && !locationDistances.isToleranceActive ? (
                  <div className="p-3 bg-indigo-50/90 rounded-2xl border border-indigo-200 text-indigo-950 flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 text-indigo-600 animate-spin shrink-0" />
                    <span>Sedang mendeteksi koordinat lokasi HP Anda... Mohon tunggu sejenak atau tekan tombol deteksi di atas.</span>
                  </div>
                ) : !gpsLocation && gpsStatus === 'denied' && !locationDistances.isToleranceActive ? (
                  <div className="p-3.5 bg-amber-100/90 rounded-2xl border border-amber-300 text-amber-950 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <b className="text-amber-950 block">Izin Lokasi Browser Perlu Diaktifkan di HP:</b>
                        <p className="text-[11px] text-amber-900 mt-0.5">
                          GPS di bilah notifikasi HP Anda sudah menyala, namun <b>Browser Chrome belum diberikan izin</b> untuk membaca lokasi situs ini.
                        </p>
                      </div>
                    </div>
                    <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200 text-[10px] space-y-1">
                      <b className="text-slate-800 block">Cara Mengaktifkan Izin di Chrome HP:</b>
                      <ol className="list-decimal list-inside space-y-1 text-slate-700">
                        <li>Ketuk ikon <b>Gembok / Setelan 🔒</b> di bilah alamat browser (sebelah kiri tulisan <code>www.alhijaz-management-system.com</code>).</li>
                        <li>Pilih <b>Izin Situs (Permissions)</b>.</li>
                        <li>Ubah <b>Lokasi (Location)</b> menjadi <b>Izinkan (Allow)</b>.</li>
                        <li>Ketuk tombol <b>"KLIK DISINI: DETEKSI LOKASI SAYA"</b> di atas.</li>
                      </ol>
                    </div>
                  </div>
                ) : locationDistances.isToleranceActive ? (
                  <div className="p-3 bg-amber-100/90 rounded-2xl border border-amber-300 text-amber-950 flex items-center gap-2">
                    <Zap className="h-4 w-4 text-amber-700 shrink-0" />
                    <span>
                      <b>⚡ Mode Toleransi Lokasi Aktif!</b> Presensi diizinkan dengan status tugas luar / toleransi sinyal GPS. Silakan lakukan pindai wajah & kirim absensi.
                    </span>
                  </div>
                ) : locationDistances.isWithin50m ? (
                  <div className="p-3 bg-emerald-100/80 rounded-2xl border border-emerald-300 text-emerald-950 flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-700 shrink-0" />
                    <span>
                      <b>✓ Lokasi Terverifikasi Sah!</b> Anda berada di area <b>{locationDistances.nearestName}</b> (Jarak: {locationDistances.nearestDistance}m &le; 50m). Silakan lakukan verifikasi wajah & kirim absen.
                    </span>
                  </div>
                ) : (
                  /* PEMBERITAHUAN JELAS JIKA DI LUAR JANGKAUAN DENGAN SOLUSI 1-KLIK */
                  <div className="p-3.5 bg-rose-50/95 rounded-2xl border border-rose-300 text-rose-950 space-y-2.5">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-rose-950 leading-tight">
                          LOKASI DI LUAR JANGKAUAN 50 METER DARI KANTOR / WORKSHOP
                        </h4>
                        <p className="text-[11px] text-rose-900 mt-1 leading-relaxed">
                          Sistem mendeteksi posisi Anda saat ini berjarak <b>{locationDistances.nearestDistance.toLocaleString('id-ID')} Meter</b> dari titik terdekat (<b>{locationDistances.nearestName}</b>).
                        </p>
                      </div>
                    </div>

                    {/* Informasi Titik Koordinat Pengguna */}
                    {gpsLocation && (
                      <div className="bg-white/90 p-2.5 rounded-xl border border-rose-200 text-[10px] space-y-1">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-slate-700 font-mono">
                            📍 Titik GPS HP: <b>{gpsLocation.lat.toFixed(6)}, {gpsLocation.lng.toFixed(6)}</b> (Akurasi: &plusmn;{gpsLocation.accuracy}m)
                          </span>
                          <a
                            href={`https://www.google.com/maps?q=${gpsLocation.lat},${gpsLocation.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-700 font-bold underline hover:text-indigo-900"
                          >
                            <span>Lihat di Maps</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                        {gpsLocation.accuracy > 100 && (
                          <p className="text-amber-800 font-medium">
                            💡 <b>Perhatian Akurasi:</b> Akurasi GPS saat ini &plusmn;{gpsLocation.accuracy}m (terbaca via estimasi pemancar BTS / Wi-Fi provider, bukan satelit murni).
                          </p>
                        )}
                      </div>
                    )}

                    {/* Tombol Solusi 1-Klik Supaya Tidak Terblokir */}
                    <div className="bg-rose-100/80 p-2.5 rounded-xl border border-rose-300/80 space-y-2">
                      <p className="text-[10px] font-black text-rose-950">
                        🛠️ SOLUSI CEPAT UNTUK SEGERA ABSEN:
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <button
                          type="button"
                          onClick={() => setGpsToleranceEnabled(true)}
                          className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[11px] shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          <span>Aktifkan Toleransi GPS / Tugas Luar</span>
                        </button>

                        {gpsLocation && (
                          <button
                            type="button"
                            onClick={handleCalibrateOffice}
                            className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[11px] shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                          >
                            <Crosshair className="h-3.5 w-3.5" />
                            <span>Set Lokasi Ini Sebagai Kantor AL HIJAZ</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[9.5px] text-slate-600 font-medium">
                        * Anda juga dapat memindai wajah langsung & menekan tombol <b>Kirim Presensi (Toleransi Sinyal)</b> di bawah tanpa hambatan.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Refresh GPS Button & Mode Uji Owner */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-200/80 gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={requestGpsLocation}
                  className="flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Segarkan Titik GPS Sekarang</span>
                </button>

                {activeOfficeCoords.isCustom && (
                  <button
                    type="button"
                    onClick={handleResetOfficeCoords}
                    className="text-[10px] text-rose-600 hover:text-rose-800 font-bold underline cursor-pointer"
                  >
                    Reset Koordinat Kantor ke Bandung
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Ketentuan Jam Kerja & Denda Telat */}
          {modalMode === 'ATTENDANCE' && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
                <span>Ketentuan Jam Kerja & Denda Keterlambatan:</span>
              </div>
              <p className="leading-tight">
                &bull; Jam Kerja: <b>08.00 - 17.00 WIB</b> (Sabtu s/d 16.00 WIB), Istirahat 12.00 - 13.00.
                <br />
                &bull; Toleransi Masuk: <b>08.00 – 08.15 WIB</b> (Bebas Denda / Rp 0).
                <br />
                &bull; <b>Skema Resmi Blok 15 Menit</b>: 08.16–08.30 (<b>Rp 15.000</b>), 08.31–08.45 (<b>Rp 30.000</b>), 08.46–09.00 (<b>Rp 50.000</b>), &gt;09.00 (<b>Potong Harian Rp 70.000</b>).
              </p>
            </div>
          )}

          {/* Tombol Aksi Jepret / Konfirmasi */}
          <div className="pt-2">
            {!capturedPhoto ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCapturePhotoFromLive}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-2xl py-3.5 text-xs font-black text-white shadow-md transition-all cursor-pointer ${
                    modalMode === 'REGISTRATION'
                      ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/25'
                      : attendanceType === 'IN'
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
                      : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/25'
                  }`}
                >
                  <Camera className="h-4 w-4" />
                  <span>
                    {modalMode === 'REGISTRATION'
                      ? 'Ambil Foto Wajah Master HRD'
                      : attendanceType === 'IN'
                      ? '📸 Pindai Wajah Absen Masuk'
                      : '📸 Pindai Wajah Absen Pulang'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload Foto dari Galeri"
                  className="flex items-center justify-center px-4 rounded-2xl border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleRetakePhoto}
                  className="flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Foto Ulang</span>
                </button>

                {modalMode === 'REGISTRATION' ? (
                  <button
                    type="button"
                    onClick={handleSaveRegistrationFace}
                    disabled={!isFaceVerified}
                    className="flex-1 flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Simpan Wajah Resmi ke Database HRD</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirmAttendance}
                    disabled={!isFaceVerified || isFaceMismatched}
                    className={`flex-1 flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-black text-white shadow-lg transition-all ${
                      (!isFaceVerified || isFaceMismatched)
                        ? 'bg-slate-400 opacity-60 cursor-not-allowed'
                        : locationDistances.isWithin50m
                        ? (attendanceType === 'IN' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30' : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/30') + ' cursor-pointer active:scale-98'
                        : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/30 cursor-pointer active:scale-98'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {isFaceMismatched 
                        ? 'Absen Ditolak (Wajah Beda)' 
                        : !isFaceVerified
                        ? 'Pindai Wajah Vermuk Dulu'
                        : attendanceType === 'IN'
                        ? (locationDistances.isWithin50m ? 'Kirim Absen Masuk Resmi (Radius Sah)' : `Kirim Absen Masuk (Toleransi Sinyal / ${locationDistances.nearestDistance.toLocaleString('id-ID')}m)`)
                        : (locationDistances.isWithin50m ? 'Kirim Absen Pulang Resmi (Radius Sah)' : `Kirim Absen Pulang (Toleransi Sinyal / ${locationDistances.nearestDistance.toLocaleString('id-ID')}m)`)}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
