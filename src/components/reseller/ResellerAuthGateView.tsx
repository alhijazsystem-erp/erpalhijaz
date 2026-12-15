'use client';

import React from 'react';
import Link from 'next/link';
import {
  Trophy,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Building2,
  CheckCircle2,
  AlertCircle,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  RefreshCw,
  Clock,
  MessageSquare,
  CreditCard,
  BookOpen,
  FileCheck,
  CheckCircle,
  Camera,
  Crown,
  Zap,
  TrendingUp,
  MapPin,
  Compass,
  Star,
  Award,
  Users,
  Package,
  Layers,
  HelpCircle,
  Phone,
  Maximize2,
  X
} from 'lucide-react';

export interface ResellerAuthGateViewProps {
  authTab: 'login' | 'register';
  setAuthTab: (tab: 'login' | 'register') => void;
  authError: string;
  setAuthError: (err: string) => void;
  authSuccess: string;

  // Login States
  loginIdentifier: string;
  setLoginIdentifier: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: (val: boolean) => void;
  loginLoading: boolean;
  handleLogin: (e: React.FormEvent) => void;
  handleQuickDemoLogin?: () => void;

  // Pending State
  pendingRegistrationData: any;
  setPendingRegistrationData: (val: any) => void;

  // Register Handler & States
  handleRegister: (e: React.FormEvent) => void;
  regFullName: string;
  setRegFullName: (val: string) => void;
  regStoreName: string;
  setRegStoreName: (val: string) => void;
  regPhone: string;
  setRegPhone: (val: string) => void;
  regCity: string;
  setRegCity: (val: string) => void;
  regInstagram: string;
  setRegInstagram: (val: string) => void;

  // GPS
  regLatitude: number | null;
  regLongitude: number | null;
  handleDetectGps: () => void;
  isDetectingGps: boolean;
  gpsStatusMsg: string | null;

  // KYC
  regIdentityType: 'KTP' | 'KTM' | 'KARTU_PELAJAR';
  setRegIdentityType: (val: 'KTP' | 'KTM' | 'KARTU_PELAJAR') => void;
  regIdentityNumber: string;
  setRegIdentityNumber: (val: string) => void;
  regInstitutionName: string;
  setRegInstitutionName: (val: string) => void;
  regIdentityPhotoUrl: string;
  regIdentityPhotoName: string;
  regIdentityUploading: boolean;
  handleIdentityPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;

  // Skrining
  regApplicantCategory: 'MAHASISWA' | 'PELAJAR' | 'KOMUNITAS' | 'BISNIS' | 'UMUM';
  setRegApplicantCategory: (val: any) => void;
  regEstimatedVolume: string;
  setRegEstimatedVolume: (val: string) => void;
  regTargetMarket: string;
  setRegTargetMarket: (val: string) => void;
  regSalesOption: string;
  setRegSalesOption: (val: any) => void;

  // Credentials
  regEmail: string;
  setRegEmail: (val: string) => void;
  regPassword: string;
  setRegPassword: (val: string) => void;
  regPasswordConfirm: string;
  setRegPasswordConfirm: (val: string) => void;
  showRegPassword: boolean;
  setShowRegPassword: (val: boolean) => void;
  showRegPasswordConfirm: boolean;
  setShowRegPasswordConfirm: (val: boolean) => void;
  regLoading: boolean;
}

export const ResellerAuthGateView: React.FC<ResellerAuthGateViewProps> = ({
  authTab,
  setAuthTab,
  authError,
  setAuthError,
  authSuccess,
  loginIdentifier,
  setLoginIdentifier,
  loginPassword,
  setLoginPassword,
  showPassword,
  setShowPassword,
  loginLoading,
  handleLogin,
  handleQuickDemoLogin,
  pendingRegistrationData,
  setPendingRegistrationData,
  handleRegister,
  regFullName,
  setRegFullName,
  regStoreName,
  setRegStoreName,
  regPhone,
  setRegPhone,
  regCity,
  setRegCity,
  regInstagram,
  setRegInstagram,
  regLatitude,
  regLongitude,
  handleDetectGps,
  isDetectingGps,
  gpsStatusMsg,
  regIdentityType,
  setRegIdentityType,
  regIdentityNumber,
  setRegIdentityNumber,
  regInstitutionName,
  setRegInstitutionName,
  regIdentityPhotoUrl,
  regIdentityPhotoName,
  regIdentityUploading,
  handleIdentityPhotoUpload,
  regApplicantCategory,
  setRegApplicantCategory,
  regEstimatedVolume,
  setRegEstimatedVolume,
  regTargetMarket,
  setRegTargetMarket,
  regSalesOption,
  setRegSalesOption,
  regEmail,
  setRegEmail,
  regPassword,
  setRegPassword,
  regPasswordConfirm,
  setRegPasswordConfirm,
  showRegPassword,
  setShowRegPassword,
  showRegPasswordConfirm,
  setShowRegPasswordConfirm,
  regLoading
}) => {
  const [showPosterModal, setShowPosterModal] = React.useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fbfaff] via-[#f6f3ff] to-[#eef2ff] text-slate-900 flex flex-col justify-center items-center p-3 sm:p-6 lg:p-10 relative overflow-hidden">
      {/* ========================================================================= */}
      {/* 1. CLEAN WHITE AMBIENT BACKGROUND WITH SOFT PURPLE ACCENTS                */}
      {/* ========================================================================= */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Soft diffused purple & lavender orbs matching the poster palette */}
        <div className="absolute -top-32 -left-32 w-[550px] h-[550px] bg-purple-300/30 rounded-full blur-[130px]" />
        <div className="absolute top-1/3 -right-32 w-[550px] h-[550px] bg-indigo-300/25 rounded-full blur-[130px]" />
        <div className="absolute -bottom-32 left-1/4 w-[450px] h-[450px] bg-purple-200/40 rounded-full blur-[120px]" />

        {/* Crisp Executive Micro-Grid in Subtle Slate-Purple */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e0e7ff_1px,transparent_1px),linear-gradient(to_bottom,#e0e7ff_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_70%,transparent_100%)] opacity-40" />
      </div>

      {/* ========================================================================= */}
      {/* 2. DUAL-COLUMN CONTAINER: POSTER SHOWCASE + AUTH CARD                     */}
      {/* ========================================================================= */}
      <div className="w-full max-w-6xl z-10 my-auto py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* ======================================================================= */}
          {/* LEFT COLUMN: IPHONE MOCKUP WITH OFFICIAL RECRUITMENT POSTER             */}
          {/* ======================================================================= */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center py-2">
            {/* Top Subtitle Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-purple-200/90 text-purple-900 text-xs font-black tracking-wider uppercase shadow-xs mb-4 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              <span>Mobile Portal &bull; Kemitraan Resmi 2026</span>
            </div>

            {/* Realistic iPhone Pro Mockup Container */}
            <div
              className="relative group cursor-pointer max-w-[340px] sm:max-w-[370px] w-full"
              onClick={() => setShowPosterModal(true)}
            >
              {/* iPhone Hardware Side Buttons */}
              {/* Action Button (Left Top) */}
              <div className="absolute -left-[12px] top-28 w-[3.5px] h-7 bg-slate-700 rounded-l-sm shadow-xs" />
              {/* Volume Up (Left Middle 1) */}
              <div className="absolute -left-[12px] top-40 w-[3.5px] h-12 bg-slate-700 rounded-l-sm shadow-xs" />
              {/* Volume Down (Left Middle 2) */}
              <div className="absolute -left-[12px] top-56 w-[3.5px] h-12 bg-slate-700 rounded-l-sm shadow-xs" />
              {/* Power / Side Button (Right) */}
              <div className="absolute -right-[12px] top-44 w-[3.5px] h-16 bg-slate-700 rounded-r-sm shadow-xs" />

              {/* iPhone Chassis Outer Shell (Titanium Slate) */}
              <div className="relative rounded-[48px] sm:rounded-[54px] p-[10px] sm:p-[12px] bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-slate-700/80 shadow-[0_25px_60px_-15px_rgba(126,34,206,0.3),0_15px_35px_-10px_rgba(0,0,0,0.4)] ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-[1.015]">
                {/* Inner Screen Bezel */}
                <div className="relative rounded-[38px] sm:rounded-[44px] overflow-hidden bg-slate-950 aspect-[9/18.8] flex flex-col justify-between border border-slate-900">
                  
                  {/* Dynamic Island & iOS Status Bar */}
                  <div className="absolute top-0 inset-x-0 z-30 pt-2.5 px-6 flex items-center justify-between text-white text-[11px] font-semibold pointer-events-none">
                    {/* Clock */}
                    <span className="tracking-tight font-medium pl-1">09:41</span>

                    {/* Dynamic Island Pill */}
                    <div className="h-6 w-24 sm:w-28 bg-black rounded-full flex items-center justify-between px-2.5 shadow-inner border border-white/5 mx-auto">
                      {/* Front Camera Lens */}
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
                        <div className="w-1 h-1 rounded-full bg-blue-950/80" />
                      </div>
                      {/* Sensor / Speaker Dot */}
                      <div className="w-2 h-2 rounded-full bg-slate-900/90" />
                    </div>

                    {/* Status Icons: Signal, Wifi, Battery */}
                    <div className="flex items-center gap-1.5 pr-1">
                      {/* 4G/5G Signal Bars */}
                      <svg className="w-3.5 h-3 fill-white" viewBox="0 0 16 12">
                        <rect x="1" y="9" width="2" height="3" rx="0.5" />
                        <rect x="5" y="6" width="2" height="6" rx="0.5" />
                        <rect x="9" y="3" width="2" height="9" rx="0.5" />
                        <rect x="13" y="0" width="2" height="12" rx="0.5" />
                      </svg>
                      {/* Wifi Icon */}
                      <svg className="w-3.5 h-3 fill-white" viewBox="0 0 16 12">
                        <path d="M8 9.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM3.5 6.8a6.5 6.5 0 019 0l-1.2 1.2a4.8 4.8 0 00-6.6 0L3.5 6.8zM0.8 4.1a10.3 10.3 0 0114.4 0L14 5.3A8.6 8.6 0 002 5.3L0.8 4.1z" />
                      </svg>
                      {/* Battery Pill */}
                      <div className="flex items-center">
                        <div className="w-5 h-2.5 border border-white/80 rounded-[3px] p-[1px] flex items-center">
                          <div className="w-full h-full bg-white rounded-[1.5px]" />
                        </div>
                        <div className="w-[1.5px] h-1.5 bg-white/80 rounded-r-xs -ml-[0.5px]" />
                      </div>
                    </div>
                  </div>

                  {/* Poster Image Inside iPhone Screen */}
                  <div className="relative w-full h-full overflow-hidden flex flex-col justify-between">
                    <img
                      src="/images/reseller-welcome-poster.png"
                      alt="Poster Resmi Open Recruitment Mitra Reseller AL HIJAZ GARMENT"
                      className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Gradient Scrims inside screen */}
                    <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/25 via-transparent to-transparent pointer-events-none z-10" />
                    <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-purple-950/70 via-purple-950/30 to-transparent pointer-events-none z-10" />

                    {/* Top Floating Glass Badge inside iPhone */}
                    <div className="relative z-20 mt-10 px-3.5 flex items-center justify-between gap-1.5">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 border border-purple-200 text-purple-900 text-[10px] font-black tracking-wider uppercase shadow-md backdrop-blur-md">
                        <ShieldCheck className="h-3 w-3 text-purple-600 shrink-0" />
                        <span>Kemitraan 2026</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      </div>

                      <div
                        className="px-2 py-1 rounded-full bg-white/95 border border-purple-200 text-purple-800 hover:bg-purple-50 group-hover:border-purple-400 transition-colors shadow-md backdrop-blur-md flex items-center gap-1 text-[10px] font-bold"
                        title="Klik untuk zoom poster ukuran penuh"
                      >
                        <Maximize2 className="h-3 w-3 text-purple-600" />
                        <span>Perbesar</span>
                      </div>
                    </div>

                    {/* Bottom Floating Glass Card inside iPhone */}
                    <div className="relative z-20 mb-6 mx-3 p-3 rounded-2xl bg-white/95 border border-purple-100 backdrop-blur-md shadow-lg text-slate-800 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                        <span className="text-[11px] font-extrabold text-slate-900 tracking-tight">
                          Wujudkan impian dalam 1 Genggaman,
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-purple-700 pl-5">
                        Mari Tumbuh Bersama <span className="text-purple-950 font-black">AL HIJAZ GARMENT</span>
                      </p>
                    </div>

                    {/* Screen Glass Reflection Sheen */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.07] to-transparent pointer-events-none z-20" />

                    {/* iOS Home Indicator Bar */}
                    <div className="absolute bottom-1.5 inset-x-0 z-30 flex justify-center pointer-events-none">
                      <div className="w-28 sm:w-32 h-1 bg-white/80 rounded-full shadow-xs" />
                    </div>
                  </div>
                </div>
              </div>

              {/* iPhone Base Ambient Glow Shadow */}
              <div className="w-48 sm:w-56 h-6 bg-purple-600/25 blur-xl rounded-full mx-auto -mt-2 pointer-events-none" />

              {/* Tap to Zoom Hint */}
              <div className="text-center mt-2.5">
                <span className="text-[11px] text-slate-500 font-medium group-hover:text-purple-700 transition-colors inline-flex items-center gap-1">
                  <Maximize2 className="h-3 w-3" />
                  Klik layar iPhone untuk melihat poster ukuran penuh (HD)
                </span>
              </div>
            </div>
          </div>

          {/* ======================================================================= */}
          {/* RIGHT COLUMN: THE AUTH CARD (LOGIN / REGISTER FORM) */}
          {/* ======================================================================= */}
          <div className="lg:col-span-6 w-full">
            <div className="bg-white/95 backdrop-blur-2xl border-2 border-purple-100 rounded-3xl p-6 sm:p-7 shadow-[0_20px_60px_rgba(126,34,206,0.10)] relative space-y-5 ring-1 ring-purple-500/10">
              {/* Top Accent Gradient Border */}
              <div className="absolute top-0 left-8 right-8 h-1.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-400 rounded-b-full" />

              {/* Brand Title on Card */}
              <div className="text-center space-y-1 pt-1">
                <div className="flex items-center justify-center gap-2">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                    <span>AL HIJAZ GARMENT</span>
                    <span className="text-[10px] bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-2.5 py-0.5 rounded-full font-black uppercase shadow-xs">
                      PARTNER
                    </span>
                  </h2>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  {authTab === 'login'
                    ? 'Masuk ke portal mandiri untuk kelola pesanan & kalkulator cuan'
                    : 'Pendaftaran kemitraan baru langsung tangan pertama pabrik'}
                </p>
              </div>

              {/* Segmented Auth Tabs */}
              <div className="grid grid-cols-2 p-1 bg-purple-50/80 rounded-2xl border border-purple-100 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError('');
                  }}
                  className={`py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    authTab === 'login'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md font-black'
                      : 'text-slate-600 hover:text-purple-700'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Masuk Akun</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setAuthError('');
                  }}
                  className={`py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    authTab === 'register'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md font-black'
                      : 'text-slate-600 hover:text-purple-700'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Daftar Mitra</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                    authTab === 'register' ? 'bg-white/20 text-white' : 'bg-purple-200 text-purple-800'
                  }`}>
                    Gratis
                  </span>
                </button>
              </div>

              {/* Error & Success Alerts */}
              {authError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 animate-in fade-in">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span className="font-semibold leading-relaxed">{authError}</span>
                </div>
              )}
              {authSuccess && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 animate-in fade-in">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="font-semibold leading-relaxed">{authSuccess}</span>
                </div>
              )}

              {/* =================================================================== */}
              {/* FORM LOGIN */}
              {/* =================================================================== */}
              {authTab === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4" autoComplete="off">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                      Username atau No. WhatsApp
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="081234567890 atau username mitra"
                        autoComplete="off"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 pl-10 transition-all font-medium"
                      />
                      <User className="h-4 w-4 text-purple-500 absolute left-3.5 top-3" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                      Password Akun
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan password akun mitra"
                        autoComplete="new-password"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20 pl-10 pr-10 transition-all font-medium"
                      />
                      <Lock className="h-4 w-4 text-purple-500 absolute left-3.5 top-3" />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3 text-slate-400 hover:text-purple-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Primary Submit Button */}
                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 text-white font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-600/25 active:scale-98 disabled:opacity-50"
                  >
                    {loginLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Memverifikasi Akun Mitra...</span>
                      </>
                    ) : (
                      <>
                        <span>Masuk ke Dashboard Mitra</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* =================================================================== */}
              {/* TAMPILAN STATUS PENDING VERIFIKASI */}
              {/* =================================================================== */}
              {pendingRegistrationData && (
                <div className="space-y-4 py-2 animate-in fade-in">
                  <div className="rounded-2xl bg-purple-50 border-2 border-purple-200 p-5 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center mx-auto shadow-inner">
                      <Clock className="h-7 w-7 animate-pulse" />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-purple-100 text-purple-800 border border-purple-300 uppercase">
                        <ShieldAlert className="h-3.5 w-3.5 text-purple-600" />
                        STATUS: MENUNGGU VERIFIKASI (PENDING)
                      </span>
                      <h3 className="text-base font-black text-slate-900 mt-2">
                        Pendaftaran & Akun Berhasil Dibuat!
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 max-w-sm mx-auto leading-relaxed">
                        Demi menjaga eksklusivitas harga modal pabrik tangan pertama, tim verifikator AL HIJAZ GARMENT sedang meninjau dokumen identitas Anda (Maksimal 1x24 jam kerja).
                      </p>
                    </div>

                    {/* Summary Box */}
                    <div className="bg-white rounded-xl p-3 border border-purple-100 text-left text-xs space-y-1.5 shadow-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Nama Pendaftar:</span>
                        <span className="font-bold text-slate-900">{pendingRegistrationData.fullName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Email Akun (Login):</span>
                        <span className="font-bold text-slate-900">{pendingRegistrationData.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">No. WhatsApp:</span>
                        <span className="font-bold text-slate-900">{pendingRegistrationData.phone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Jenis Dokumen:</span>
                        <span className="font-bold text-purple-700">
                          {pendingRegistrationData.identityType === 'KTM'
                            ? '🎓 Kartu Mahasiswa (KTM)'
                            : pendingRegistrationData.identityType === 'KARTU_PELAJAR'
                            ? '🎒 Kartu Pelajar'
                            : '💳 KTP'}
                        </span>
                      </div>
                      {pendingRegistrationData.institutionName && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Instansi / Kampus:</span>
                          <span className="font-bold text-slate-700">{pendingRegistrationData.institutionName}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 pt-1">
                      {pendingRegistrationData.waUrl && (
                        <a
                          href={pendingRegistrationData.waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
                        >
                          <MessageSquare className="h-4 w-4" />
                          <span>Kirim Konfirmasi Berkas ke Admin via WhatsApp</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPendingRegistrationData(null);
                          setAuthTab('login');
                          if (pendingRegistrationData.email) {
                            setLoginIdentifier(pendingRegistrationData.email);
                          }
                        }}
                        className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer border border-slate-200"
                      >
                        Kembali ke Form Login
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* =================================================================== */}
              {/* FORM PENDAFTARAN RESELLER */}
              {/* =================================================================== */}
              {!pendingRegistrationData && authTab === 'register' && (
                <form onSubmit={handleRegister} className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
                  {/* Incentive Banner */}
                  <div className="p-3 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 border border-purple-200 text-xs space-y-1">
                    <span className="font-black text-purple-900 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-purple-600 shrink-0" />
                      Promo Pendaftaran Kemitraan Batch 2026
                    </span>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Gratis akses sistem ERP, katalog swatch kain fisik, dan sertifikat resmi mitra terverifikasi.
                    </p>
                  </div>

                  {/* 1. DATA DIRI & KONTAK */}
                  <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-3.5 space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-purple-100">
                      <User className="h-4 w-4 text-purple-600" />
                      <span className="text-xs font-black text-purple-950 uppercase tracking-wide">
                        1. Data Diri & Usaha Anda
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Nama Lengkap Anda <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Nama Brand / Toko Anda (Dropship)
                      </label>
                      <input
                        type="text"
                        value={regStoreName}
                        onChange={(e) => setRegStoreName(e.target.value)}
                        placeholder="Contoh: Juara Apparel Bandung"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          No. WhatsApp <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="081234567890"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Kota / Domisili <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={regCity}
                          onChange={(e) => setRegCity(e.target.value)}
                          placeholder="Kota Bandung"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 font-medium"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Akun Instagram / Media Sosial Usaha
                      </label>
                      <input
                        type="text"
                        value={regInstagram}
                        onChange={(e) => setRegInstagram(e.target.value)}
                        placeholder="@tokosaya atau link medsos"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 font-medium"
                      />
                    </div>

                    {/* GPS DETECTOR OUTLET MITRA */}
                    <div className="p-3 rounded-xl bg-white border border-purple-100 space-y-2 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-purple-600" />
                          <span className="text-[11px] font-black uppercase text-purple-900">
                            Titik Koordinat GPS Toko / Outlet
                          </span>
                        </div>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 font-bold">
                          Radar Peta ERP
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleDetectGps}
                          disabled={isDetectingGps}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md disabled:opacity-60"
                        >
                          <Compass className={`h-4 w-4 ${isDetectingGps ? 'animate-spin' : ''}`} />
                          <span>{isDetectingGps ? 'Mendeteksi...' : '📍 Kunci Titik GPS Toko Saya'}</span>
                        </button>

                        {regLatitude && regLongitude ? (
                          <div className="flex-1 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-between text-xs font-mono text-purple-900">
                            <span>{regLatitude.toFixed(4)}, {regLongitude.toFixed(4)}</span>
                            <span className="text-[9px] text-emerald-600 font-sans font-bold flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" /> GPS Terkunci
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic">
                            (Opsional: Klik untuk membaca GPS toko Anda)
                          </span>
                        )}
                      </div>

                      {gpsStatusMsg && (
                        <p className="text-[10px] font-mono text-indigo-700 pt-0.5">
                          {gpsStatusMsg}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 2. VERIFIKASI IDENTITAS (KYC RESMI) */}
                  <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-3.5 space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-purple-100">
                      <ShieldCheck className="h-4 w-4 text-purple-600" />
                      <span className="text-xs font-black text-purple-950 uppercase tracking-wide">
                        2. Verifikasi Identitas (KYC Resmi)
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                        Pilih Kartu Identitas Resmi <span className="text-rose-500">*</span>
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRegIdentityType('KTP')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-black border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            regIdentityType === 'KTP'
                              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-purple-50'
                          }`}
                        >
                          <CreditCard className="h-4 w-4" />
                          <span>KTP Umum</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegIdentityType('KTM')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-black border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            regIdentityType === 'KTM'
                              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-purple-50'
                          }`}
                        >
                          <BookOpen className="h-4 w-4" />
                          <span>KTM Kampus</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegIdentityType('KARTU_PELAJAR')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-black border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            regIdentityType === 'KARTU_PELAJAR'
                              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-purple-50'
                          }`}
                        >
                          <FileCheck className="h-4 w-4" />
                          <span>Kartu Pelajar</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Nomor Identitas ({regIdentityType === 'KTP' ? 'NIK KTP' : regIdentityType === 'KTM' ? 'NIM Mahasiswa' : 'NISN Pelajar'}) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={regIdentityNumber}
                        onChange={(e) => setRegIdentityNumber(e.target.value)}
                        placeholder={regIdentityType === 'KTP' ? '16 Digit NIK KTP' : 'Nomor Induk Mahasiswa / Pelajar'}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 font-medium"
                      />
                    </div>

                    {regIdentityType !== 'KTP' && (
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Nama Kampus / Sekolah <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={regInstitutionName}
                          onChange={(e) => setRegInstitutionName(e.target.value)}
                          placeholder="Contoh: ITB, Unpad, SMA 3 Bandung"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 font-medium"
                        />
                      </div>
                    )}

                    {/* Upload Foto Kartu Identitas */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Foto Asli Kartu {regIdentityType === 'KTP' ? 'KTP' : regIdentityType === 'KTM' ? 'KTM Mahasiswa' : 'Kartu Pelajar'} <span className="text-rose-500">*</span>
                      </label>

                      {regIdentityPhotoUrl ? (
                        <div className="relative rounded-xl border border-purple-300 bg-white p-2.5 flex items-center justify-between gap-3 shadow-2xs">
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <img
                              src={regIdentityPhotoUrl}
                              alt="Preview Identitas"
                              className="w-14 h-10 object-cover rounded-lg border border-purple-200 shrink-0"
                            />
                            <div className="overflow-hidden">
                              <span className="text-xs font-bold text-slate-900 block truncate">
                                {regIdentityPhotoName || 'Foto Identitas Terunggah'}
                              </span>
                              <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" /> Berhasil Dikompres Aman
                              </span>
                            </div>
                          </div>
                          <label className="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 text-[10px] font-bold cursor-pointer shrink-0 border border-purple-200">
                            Ganti
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleIdentityPhotoUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : (
                        <label className="border-2 border-dashed border-purple-200 hover:border-purple-500 bg-white rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors group text-center shadow-2xs">
                          {regIdentityUploading ? (
                            <div className="flex items-center gap-2 text-purple-700">
                              <RefreshCw className="h-5 w-5 animate-spin" />
                              <span className="text-xs font-bold">Mengompres Foto Identitas...</span>
                            </div>
                          ) : (
                            <>
                              <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                                <Camera className="h-5 w-5" />
                              </div>
                              <span className="text-xs font-bold text-slate-900">
                                Unggah Foto Kartu {regIdentityType === 'KTP' ? 'KTP' : regIdentityType === 'KTM' ? 'KTM Mahasiswa' : 'Kartu Pelajar'}
                              </span>
                              <span className="text-[10px] text-slate-500 mt-0.5">
                                Format JPG / PNG (Otomatis dikompres & aman)
                              </span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleIdentityPhotoUpload}
                            disabled={regIdentityUploading}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* 3. SKRINING KUALIFIKASI PENJUALAN */}
                  <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-3.5 space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-purple-100">
                      <Trophy className="h-4 w-4 text-purple-600" />
                      <span className="text-xs font-black text-purple-950 uppercase tracking-wide">
                        3. Skrining Kualifikasi & Penjualan
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Kategori Calon Mitra <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={regApplicantCategory}
                          onChange={(e: any) => setRegApplicantCategory(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-purple-600 font-medium"
                        >
                          <option value="MAHASISWA">🎓 Mahasiswa / Pengurus BEM & Himpunan</option>
                          <option value="PELAJAR">🎒 Pelajar SMA / SMK / OSIS</option>
                          <option value="KOMUNITAS">👥 Komunitas / Event Organizer / Olahraga</option>
                          <option value="BISNIS">🏢 Pemilik Brand / Distro Apparel</option>
                          <option value="UMUM">💼 Dropshipper / Reseller Online / Umum</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Estimasi Volume per Bulan
                        </label>
                        <select
                          value={regEstimatedVolume}
                          onChange={(e) => setRegEstimatedVolume(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-purple-600 font-medium"
                        >
                          <option value="12 - 50 Pcs">12 - 50 Pcs (Pemula / Komunitas)</option>
                          <option value="50 - 200 Pcs">50 - 200 Pcs (Menengah / Organisasi)</option>
                          <option value="200 - 500 Pcs">200 - 500 Pcs (Distro / Vendor Aktif)</option>
                          <option value="> 500 Pcs">&gt; 500 Pcs (Wholesale / Brand Besar)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Target Pasar Anda <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={regTargetMarket}
                        onChange={(e) => setRegTargetMarket(e.target.value)}
                        placeholder="Contoh: Teman kampus angkatan, komunitas motor, distro online"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Skema Kemitraan yang Diinginkan
                      </label>
                      <select
                        value={regSalesOption}
                        onChange={(e: any) => setRegSalesOption(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-purple-600 font-medium"
                      >
                        <option value="HARGA_LEPAS">Harga Lepas / Dropship (Markup Sendiri)</option>
                        <option value="KOMISI">Sistem Komisi Omset (5-10%)</option>
                        <option value="KEDUANYA">Keduanya (Fleksibel Sesuai Klien)</option>
                      </select>
                    </div>
                  </div>

                  {/* 4. BUAT AKUN & AKSES LOGIN */}
                  <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-3.5 space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-purple-100">
                      <Lock className="h-4 w-4 text-purple-600" />
                      <span className="text-xs font-black text-purple-950 uppercase tracking-wide">
                        4. Buat Akun & Password
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Email Aktif (Digunakan untuk Login) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="contoh: budi@gmail.com"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold text-slate-700">
                            Password Baru <span className="text-rose-500">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowRegPassword(!showRegPassword)}
                            className="text-[10px] text-purple-700 font-bold hover:text-purple-900"
                          >
                            {showRegPassword ? 'Sembunyikan' : 'Lihat'}
                          </button>
                        </div>
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 font-medium"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold text-slate-700">
                            Konfirmasi Password <span className="text-rose-500">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowRegPasswordConfirm(!showRegPasswordConfirm)}
                            className="text-[10px] text-purple-700 font-bold hover:text-purple-900"
                          >
                            {showRegPasswordConfirm ? 'Sembunyikan' : 'Lihat'}
                          </button>
                        </div>
                        <input
                          type={showRegPasswordConfirm ? 'text' : 'password'}
                          required
                          value={regPasswordConfirm}
                          onChange={(e) => setRegPasswordConfirm(e.target.value)}
                          placeholder="Ulangi password"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600 font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={regLoading || regIdentityUploading}
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 text-white font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-purple-600/25 active:scale-98 disabled:opacity-50"
                    >
                      {regLoading ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Mengirim Berkas Pendaftaran...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Kirim Berkas Pendaftaran & Buat Akun</span>
                        </>
                      )}
                    </button>
                    <p className="text-[10px] text-slate-500 text-center mt-2 font-medium">
                      🔒 Data identitas Anda aman dan terenkripsi demi verifikasi resmi kemitraan tangan pertama AL HIJAZ GARMENT.
                    </p>
                  </div>
                </form>
              )}

              {/* Telemetry Micro Stats */}
              {authTab === 'login' && !pendingRegistrationData && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-purple-100 text-center">
                  <div className="p-2 rounded-xl bg-purple-50/80 border border-purple-100 shadow-2xs">
                    <span className="text-[10px] text-slate-500 block font-bold">Mitra Aktif</span>
                    <span className="text-xs font-black text-purple-700 font-mono">20+ Mitra</span>
                  </div>
                  <div className="p-2 rounded-xl bg-purple-50/80 border border-purple-100 shadow-2xs">
                    <span className="text-[10px] text-slate-500 block font-bold">Kapasitas</span>
                    <span className="text-xs font-black text-indigo-700 font-mono">20.000/Bln</span>
                  </div>
                  <div className="p-2 rounded-xl bg-purple-50/80 border border-purple-100 shadow-2xs">
                    <span className="text-[10px] text-slate-500 block font-bold">Garansi</span>
                    <span className="text-xs font-black text-purple-900 font-mono">100% On-Time</span>
                  </div>
                </div>
              )}

              {/* Bottom Quick Link & Trust Indicators */}
              <div className="pt-3 border-t border-purple-100 flex items-center justify-between text-xs text-slate-500">
                <Link
                  href="/"
                  className="hover:text-purple-700 transition-colors inline-flex items-center gap-1 font-semibold"
                >
                  <span>← Halaman Utama ERP</span>
                </Link>

                <div className="flex items-center gap-2 text-[10px] text-slate-500 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>SSL 256-Bit Encrypted</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. LIGHTBOX PREVIEW: OFFICIAL RECRUITMENT POSTER (FULL HD) */}
      {/* ========================================================================= */}
      {showPosterModal && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={() => setShowPosterModal(false)}
        >
          <div
            className="relative max-w-4xl max-h-[92vh] w-full bg-slate-900 border border-purple-500/40 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950 border-b border-purple-900/40">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Poster Resmi Kemitraan Reseller AL HIJAZ GARMENT
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPosterModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 overflow-auto flex items-center justify-center bg-black/85 max-h-[75vh]">
              <img
                src="/images/reseller-welcome-poster.png"
                alt="Poster Resmi Reseller AL HIJAZ"
                className="max-h-[72vh] w-auto rounded-xl object-contain shadow-2xl border border-purple-900/40"
              />
            </div>

            <div className="px-5 py-3 bg-slate-950 border-t border-purple-900/40 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-purple-400" />
                <span>AL HIJAZ GARMENT • Vendor Sablon DTF & Konveksi Terpercaya</span>
              </div>
              <a
                href="/images/reseller-welcome-poster.png"
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-400 hover:text-purple-300 underline font-semibold flex items-center gap-1"
              >
                <span>Buka Gambar Asli (Resolusi Penuh)</span>
                <ArrowRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
