"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ScanFace, Camera, CheckCircle2, XCircle, Clock, LogOut, BookOpen } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

type Result = { status: string; nim?: string; confidence?: number; pesan?: string };

export default function StudentPage() {
  const router      = useRouter();
  const currentUser = useAuthGuard(["mahasiswa"]);

  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream,    setStream]    = useState<MediaStream | null>(null);
  const [sessionId, setSessionId] = useState("");
  const [kode,      setKode]      = useState("");
  const [result,    setResult]    = useState<Result | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [phase,     setPhase]     = useState<"kode"|"scan"|"result">("kode");
  const [rekap,     setRekap]     = useState<{ hadir: number; total_sesi: number; persentase: number } | null>(null);

  // Load rekap
  useEffect(() => {
    if (!currentUser) return;
    api.getStudentAttendance(currentUser.nim).then(r => setRekap(r)).catch(() => {});
  }, [currentUser]);

  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch { alert("Kamera tidak dapat diakses"); }
  }, []);

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
  }, [stream]);

  useEffect(() => () => { stopCamera(); }, [stopCamera]);

  const submitKode = async () => {
    if (!kode.trim()) { alert("Masukkan kode presensi"); return; }
    // Cari session_id dari kode presensi via Supabase anon (simple: cari di backend)
    // Untuk prototype: gunakan kode sebagai session_id langsung
    setSessionId(kode.trim());
    setPhase("scan");
    await startCamera();
  };

  const capture = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setLoading(true);
    const v = videoRef.current, c = canvasRef.current;
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob(async (blob) => {
      if (!blob) { setLoading(false); return; }
      try {
        const res = await api.recognizeStudent(blob, sessionId);
        setResult(res);
        setPhase("result");
        stopCamera();
      } catch (e: unknown) {
        setResult({ status: "ERROR", pesan: e instanceof Error ? e.message : "Gagal" });
        setPhase("result");
        stopCamera();
      } finally { setLoading(false); }
    }, "image/jpeg", 0.9);
  }, [sessionId, stopCamera]);

  const reset = () => { setPhase("kode"); setKode(""); setResult(null); };

  const statusColor = result?.status === "DITERIMA" ? "#70d7c7"
    : result?.status === "SUDAH_ABSEN" ? "#fcd34d" : "#ff8e8e";
  const StatusIcon  = result?.status === "DITERIMA" ? CheckCircle2
    : result?.status === "SUDAH_ABSEN" ? Clock : XCircle;

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg,#07151f,#0b1e2b)" }}>
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(112,215,199,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(112,215,199,.03) 1px,transparent 1px)",
        backgroundSize: "34px 34px",
      }} />

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 border-b"
        style={{ background: "rgba(7,21,31,.85)", borderColor: "rgba(255,255,255,.07)", backdropFilter: "blur(16px)" }}>
        <div className="flex items-center gap-2">
          <ScanFace className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Portal Mahasiswa</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/enrollment")}
            className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: "rgba(112,215,199,.2)", color: "#70d7c7" }}>
            Enrollment
          </button>
          <button onClick={() => logout(router)} className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1"
            style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <LogOut className="w-3 h-3" /> Keluar
          </button>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 py-8">
        {/* Greeting */}
        <div className="mb-6">
          <p className="text-xs uppercase tracking-widest font-bold mb-1" style={{ color: "#70d7c7" }}>PRESENSI MAHASISWA</p>
          <h1 className="serif text-2xl font-bold" style={{ color: "#f4efe5" }}>
            Halo, {currentUser?.nama?.split(" ")[0]}
          </h1>
          <p className="text-sm mt-1" style={{ color: "#6f8791" }}>{currentUser?.nim}</p>
        </div>

        {/* Rekap mini */}
        {rekap && (
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { label: "Total Sesi", value: rekap.total_sesi },
              { label: "Hadir", value: rekap.hadir },
              { label: "Persentase", value: `${rekap.persentase}%` },
            ].map(s => (
              <div key={s.label} className="rounded-xl p-3 text-center border"
                style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.08)" }}>
                <p className="text-lg font-bold" style={{ color: "#f4efe5" }}>{s.value}</p>
                <p className="text-[10px] mt-0.5" style={{ color: "#6f8791" }}>{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Phase: Kode */}
        {phase === "kode" && (
          <div className="rounded-2xl p-6 border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
            <BookOpen className="w-8 h-8 mb-4" style={{ color: "#70d7c7" }} />
            <h2 className="font-bold text-base mb-1" style={{ color: "#eef8f6" }}>Masukkan Kode Presensi</h2>
            <p className="text-xs mb-5" style={{ color: "#6f8791" }}>Kode diberikan oleh dosen di awal perkuliahan</p>
            <input
              value={kode}
              onChange={e => setKode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === "Enter" && submitKode()}
              placeholder="Contoh: CV2024A"
              className="w-full px-4 py-3 rounded-xl text-sm outline-none mb-4 font-mono tracking-widest text-center"
              style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }}
            />
            <button onClick={submitKode}
              className="w-full py-3 rounded-xl font-bold text-sm"
              style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
              Lanjut ke Scan Wajah
            </button>
          </div>
        )}

        {/* Phase: Scan */}
        {phase === "scan" && (
          <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${stream ? "block" : "hidden"}`} />
              <canvas ref={canvasRef} className="hidden" />
              {!stream && <Camera className="w-10 h-10" style={{ color: "#2d4a55" }} />}
              {stream && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-44 h-52 rounded-full border-2 border-dashed" style={{ borderColor: "rgba(112,215,199,.5)" }} />
                </div>
              )}
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-center" style={{ color: "#6f8791" }}>
                Sesi: <span className="font-mono font-bold" style={{ color: "#a3efe2" }}>{sessionId}</span>
              </p>
              <button onClick={capture} disabled={loading || !stream}
                className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
                style={{ background: loading ? "rgba(112,215,199,.2)" : "linear-gradient(135deg,#70d7c7,#1f8f84)", color: loading ? "#6f8791" : "#07151f" }}>
                <Camera className="w-4 h-4" />
                {loading ? "Memverifikasi..." : "Scan Wajah Sekarang"}
              </button>
              <button onClick={() => { stopCamera(); setPhase("kode"); }} className="w-full py-2 text-xs" style={{ color: "#4a6370" }}>
                ← Ganti kode
              </button>
            </div>
          </div>
        )}

        {/* Phase: Result */}
        {phase === "result" && result && (
          <div className="rounded-2xl p-8 border text-center" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
            <StatusIcon className="w-16 h-16 mx-auto mb-4" style={{ color: statusColor }} />
            <h2 className="text-xl font-bold mb-2" style={{ color: statusColor }}>
              {result.status === "DITERIMA" ? "Presensi Diterima!" : result.status === "SUDAH_ABSEN" ? "Sudah Tercatat" : "Presensi Ditolak"}
            </h2>
            <p className="text-sm mb-2" style={{ color: "#6f8791" }}>{result.pesan}</p>
            {result.confidence !== undefined && (
              <p className="text-xs mb-6" style={{ color: "#4a6370" }}>
                Confidence: <span style={{ color: statusColor }}>{(result.confidence * 100).toFixed(1)}%</span>
              </p>
            )}
            <button onClick={reset}
              className="w-full py-3 rounded-xl font-bold text-sm"
              style={{ background: "rgba(112,215,199,.1)", color: "#70d7c7", border: "1px solid rgba(112,215,199,.2)" }}>
              Presensi Lagi
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
