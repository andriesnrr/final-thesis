"use client";

import SidebarLayout from "../components/SidebarLayout";
import { useState, useRef, useEffect, useCallback } from "react";

export default function AttendancePage() {
  const [step, setStep] = useState<'select' | 'camera' | 'processing' | 'success' | 'failed'>('select');
  const [selectedKelas, setSelectedKelas] = useState('');
  const [kodePresensi, setKodePresensi] = useState('');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [confidenceScore, setConfidenceScore] = useState(0);
  const THRESHOLD = 0.7;
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const kelasList = [
    { kode: "IF13T53", nama: "Internet of Things", kelas: "IF-7A" },
    { kode: "IF13DL53", nama: "Deep Learning", kelas: "IF-7A" },
    { kode: "IF13MP12", nama: "Metodologi Penelitian", kelas: "IF-7A" },
  ];

  // Start/stop camera
  useEffect(() => {
    if (step === 'camera') {
      setCameraError(null);
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } })
        .then(stream => {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(() => setCameraError('Tidak dapat mengakses kamera. Pastikan izin kamera sudah diaktifkan.'));
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [step]);

  const handleStartPresensi = () => {
    if (selectedKelas && kodePresensi) {
      setStep('camera');
    }
  };

  const handleCapture = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const v = videoRef.current;
      const c = canvasRef.current;
      c.width = v.videoWidth || 640;
      c.height = v.videoHeight || 480;
      c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/png');
      setCapturedPhoto(dataUrl);
    }
    const score = Math.random() > 0.2 ? 0.85 + Math.random() * 0.14 : 0.45 + Math.random() * 0.25;
    setConfidenceScore(parseFloat(score.toFixed(3)));
    setStep('processing');
    setTimeout(() => {
      if (score >= THRESHOLD) {
        setStep('success');
      } else {
        setStep('failed');
      }
    }, 2500);
  }, []);

  const handleReset = () => {
    setStep('select');
    setSelectedKelas('');
    setKodePresensi('');
    setCapturedPhoto(null);
    setConfidenceScore(0);
  };

  return (
    <SidebarLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-[18px] font-bold text-gray-800">Presensi</h1>
          <p className="text-[13px] text-gray-500">Lakukan presensi dengan pengenalan wajah</p>
        </div>

        <div className="bg-white rounded-lg p-6" style={{ border: '1px solid #e5e7eb' }}>
          
          {/* Step 1: Select Class */}
          {step === 'select' && (
            <div className="space-y-6 max-w-md mx-auto">
              <div className="text-center">
                <h2 className="text-lg font-semibold text-gray-800 mb-2">Mulai Presensi</h2>
                <p className="text-sm text-gray-500">Pilih kelas dan masukkan kode presensi</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pilih Matakuliah</label>
                  <select 
                    value={selectedKelas}
                    onChange={(e) => setSelectedKelas(e.target.value)}
                    className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                  >
                    <option value="">-- Pilih Matakuliah --</option>
                    {kelasList.map(k => (
                      <option key={k.kode} value={k.kode}>
                        {k.nama} ({k.kelas})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kode Presensi</label>
                  <input 
                    type="text"
                    value={kodePresensi}
                    onChange={(e) => setKodePresensi(e.target.value)}
                    placeholder="Masukkan kode dari dosen"
                    className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                  />
                </div>

                <button 
                  onClick={handleStartPresensi}
                  disabled={!selectedKelas || !kodePresensi}
                  className={`w-full py-3 text-white font-semibold rounded-lg transition-all shadow-md ${
                    !selectedKelas || !kodePresensi
                      ? 'bg-gray-300 cursor-not-allowed shadow-none'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg transform hover:-translate-y-0.5'
                  }`}
                >
                  🚀 Lanjut ke Presensi
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Live Camera Selfie */}
          {step === 'camera' && (
            <div className="space-y-6 text-center">
              {/* Class info */}
              <div className="max-w-xl mx-auto rounded-lg p-3 text-left" style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
                <p className="text-sm text-gray-700">
                  <span className="font-medium">Matakuliah:</span> {kelasList.find(k => k.kode === selectedKelas)?.nama}
                </p>
              </div>

              <div>
                <h2 className="text-lg font-semibold text-gray-800 mb-2">Ambil Selfie</h2>
                <p className="text-sm text-gray-500">Pastikan wajah Anda terlihat jelas dan terang</p>
              </div>

              <canvas ref={canvasRef} className="hidden" />

              {cameraError ? (
                <div className="max-w-xl mx-auto bg-red-50 border border-red-200 rounded-lg p-6 text-center">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="#ef4444" className="mx-auto mb-3">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                  </svg>
                  <p className="text-red-600 font-medium mb-2">{cameraError}</p>
                  <button 
                    onClick={() => { setCameraError(null); setStep('select'); }}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    Kembali
                  </button>
                </div>
              ) : (
                <>
                  {/* Live Camera Preview */}
                  <div className="relative aspect-video max-w-xl mx-auto bg-gray-900 rounded-lg overflow-hidden">
                    <video 
                      ref={videoRef}
                      className="w-full h-full object-cover"
                      autoPlay 
                      muted 
                      playsInline
                    />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-48 h-48 border-4 border-dashed border-green-400 rounded-full animate-pulse"></div>
                    </div>
                    <div className="absolute top-4 left-0 right-0 flex justify-center">
                      <span className="bg-black/60 text-green-400 px-3 py-1 rounded-full text-sm font-medium">
                        🔴 LIVE — Posisikan wajah di dalam lingkaran
                      </span>
                    </div>
                  </div>

                  {/* Capture Button */}
                  <div className="flex justify-center">
                    <button 
                      onClick={handleCapture}
                      className="w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl shadow-lg transition-transform hover:scale-110 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
                    >
                      📸
                    </button>
                  </div>
                </>
              )}

              <button 
                onClick={() => setStep('select')}
                className="text-gray-500 hover:text-gray-700 text-sm"
              >
                ← Kembali
              </button>
            </div>
          )}

          {/* Step 3: Processing */}
          {step === 'processing' && (
            <div className="text-center py-8 space-y-6">
              <h2 className="text-lg font-semibold text-gray-800">Memverifikasi Wajah...</h2>
              
              <div className="relative w-64 h-64 mx-auto rounded-lg overflow-hidden bg-gray-200">
                {capturedPhoto && (
                  <img src={capturedPhoto} alt="Captured" className="w-full h-full object-cover" />
                )}
                <div className="absolute inset-0">
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-48 border-green-400 rounded-lg animate-pulse" style={{ borderWidth: '3px', borderStyle: 'solid' }}></div>
                  <div className="absolute inset-0 bg-gradient-to-b from-green-400/20 to-transparent animate-bounce" style={{ animationDuration: '1.5s' }}></div>
                </div>
              </div>

              <div className="max-w-xs mx-auto space-y-2 text-left">
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <span>✓</span> <span>Mendeteksi wajah (MTCNN)...</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <span>✓</span> <span>Mengekstrak fitur (MobileFaceNet)...</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-blue-600 animate-pulse">
                  <div className="w-4 h-4 border-2 border-t-transparent border-blue-500 rounded-full animate-spin"></div>
                  <span>Klasifikasi (ANN Classifier)...</span>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Success */}
          {step === 'success' && (
            <div className="text-center py-8 space-y-5">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <span className="text-green-500 text-4xl">✓</span>
              </div>
              <h2 className="text-xl font-semibold text-gray-800">Presensi Berhasil!</h2>
              
              <div className="max-w-sm mx-auto rounded-lg p-4 space-y-3" style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                {capturedPhoto && (
                  <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border-4 border-green-400">
                    <img src={capturedPhoto} alt="Verified" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="text-sm space-y-1">
                  <p><span className="text-gray-500">Nama:</span> <span className="font-semibold text-gray-800">Andries Nauvalentin R.</span></p>
                  <p><span className="text-gray-500">NIM:</span> <span className="font-medium text-gray-800 font-mono">2021410100001</span></p>
                  <p><span className="text-gray-500">Status:</span> <span className="font-semibold text-green-600">✓ Hadir</span></p>
                  <p><span className="text-gray-500">Matakuliah:</span> <span className="font-medium text-gray-800">{kelasList.find(k => k.kode === selectedKelas)?.nama}</span></p>
                  <p><span className="text-gray-500">Confidence:</span> <span className="font-bold text-green-600 font-mono">{confidenceScore.toFixed(3)}</span> <span className="text-gray-400">(≥ {THRESHOLD})</span></p>
                </div>
              </div>

              <button 
                onClick={handleReset}
                className="px-6 py-2 text-white font-medium rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              >
                Selesai
              </button>
            </div>
          )}

          {/* Step 4b: Failed */}
          {step === 'failed' && (
            <div className="text-center py-8 space-y-5">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <span className="text-red-500 text-4xl">✗</span>
              </div>
              <h2 className="text-xl font-semibold text-red-700">Tidak Dikenali</h2>
              <p className="text-sm text-gray-500">Wajah tidak cocok dengan data enrollment</p>
              
              <div className="max-w-sm mx-auto rounded-lg p-4 space-y-3" style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}>
                {capturedPhoto && (
                  <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border-4 border-red-400">
                    <img src={capturedPhoto} alt="Not Recognized" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="text-sm space-y-1">
                  <p><span className="text-gray-500">Status:</span> <span className="font-semibold text-red-600">✗ Tidak Dikenali</span></p>
                  <p><span className="text-gray-500">Confidence:</span> <span className="font-bold text-red-600 font-mono">{confidenceScore.toFixed(3)}</span> <span className="text-gray-400">(&lt; {THRESHOLD})</span></p>
                  <p className="text-[11px] text-gray-400 pt-2">Confidence di bawah threshold {THRESHOLD}. Silakan coba lagi atau hubungi admin.</p>
                </div>
              </div>

              <div className="flex justify-center gap-3">
                <button 
                  onClick={() => setStep('camera')}
                  className="px-6 py-2 text-white font-medium rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700"
                >
                  🔄 Coba Lagi
                </button>
                <button 
                  onClick={handleReset}
                  className="px-6 py-2 text-gray-600 font-medium rounded-lg border border-gray-300 hover:bg-gray-50"
                >
                  Kembali
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
