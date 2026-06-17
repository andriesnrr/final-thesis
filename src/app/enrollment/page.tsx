"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ScanFace, Camera, CheckCircle2, XCircle, RotateCcw, LogOut, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

const MIN_PHOTOS = 10;

export default function EnrollmentPage() {
  const router    = useRouter();
  const currentUser = useAuthGuard(["mahasiswa", "admin"]);

  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [stream,   setStream]   = useState<MediaStream | null>(null);
  const [total,    setTotal]    = useState(0);
  const [status,   setStatus]   = useState<"idle"|"capturing"|"success"|"error">("idle");
  const [message,  setMessage]  = useState("");
  const [loading,  setLoading]  = useState(false);

  // Load existing count
  useEffect(() => {
    api.enrollStatus().then(r => setTotal(r.total_photos)).catch(() => {});
  }, []);

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
      });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch {
      setMessage("Kamera tidak dapat diakses. Pastikan izin kamera diberikan.");
      setStatus("error");
    }
  }, []);

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
    if (videoRef.current) videoRef.current.srcObject = null;
  }, [stream]);

  useEffect(() => () => { stopCamera(); }, [stopCamera]);

  // Capture & upload
  const capture = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setLoading(true);
    setStatus("capturing");

    const video  = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      if (!blob) { setLoading(false); setStatus("idle"); return; }
      try {
        const res = await api.enrollFace(blob);
        setTotal(res.total_photos);
        setMessage(`✓ Foto ${res.total_photos} berhasil disimpan`);
        setStatus("success");
      } catch (e: unknown) {
        setMessage(e instanceof Error ? e.message : "Gagal simpan foto");
        setStatus("error");
      } finally {
        setLoading(false);
        setTimeout(() => setStatus("idle"), 1500);
      }
    }, "image/jpeg", 0.9);
  }, []);

  const resetEnroll = async () => {
    if (!confirm("Hapus semua foto enrollment?")) return;
    await api.enrollReset();
    setTotal(0);
    setMessage("Semua foto dihapus");
  };

  const progress = Math.min((total / MIN_PHOTOS) * 100, 100);
  const ready    = total >= MIN_PHOTOS;

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg,#07151f,#0b1e2b)" }}>
      {/* Grid bg */}
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(112,215,199,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(112,215,199,.03) 1px,transparent 1px)",
        backgroundSize: "34px 34px",
      }} />

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 border-b"
        style={{ background: "rgba(7,21,31,.8)", borderColor: "rgba(255,255,255,.07)", backdropFilter: "blur(16px)" }}>
        <div className="flex items-center gap-3">
          <ScanFace className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Enrollment Wajah</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs" style={{ color: "#6f8791" }}>{currentUser?.nama}</span>
          <button onClick={() => logout(router)} className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1.5"
            style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <LogOut className="w-3 h-3" /> Keluar
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Progress card */}
        <div className="rounded-2xl p-6 border mb-6"
          style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-bold text-base" style={{ color: "#eef8f6" }}>Progress Enrollment</h2>
              <p className="text-xs mt-0.5" style={{ color: "#6f8791" }}>
                Minimal {MIN_PHOTOS} foto untuk akurasi optimal
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold" style={{ color: ready ? "#70d7c7" : "#f4efe5" }}>{total}</span>
              <span className="text-sm" style={{ color: "#6f8791" }}>/{MIN_PHOTOS}</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,.08)" }}>
            <div className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${progress}%`,
                background: ready
                  ? "linear-gradient(90deg,#70d7c7,#1f8f84)"
                  : "linear-gradient(90deg,#a3efe2,#70d7c7)",
              }} />
          </div>

          {ready && (
            <div className="mt-4 flex items-center gap-2 text-sm font-semibold" style={{ color: "#70d7c7" }}>
              <CheckCircle2 className="w-4 h-4" />
              Enrollment selesai! Anda siap untuk presensi.
            </div>
          )}
        </div>

        {/* Camera card */}
        <div className="rounded-2xl border overflow-hidden mb-4"
          style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>

          {/* Video / Placeholder */}
          <div className="relative bg-black aspect-video flex items-center justify-center">
            <video ref={videoRef} autoPlay playsInline muted
              className={`w-full h-full object-cover ${stream ? "block" : "hidden"}`} />
            <canvas ref={canvasRef} className="hidden" />

            {!stream && (
              <div className="flex flex-col items-center gap-3">
                <Camera className="w-12 h-12" style={{ color: "#2d4a55" }} />
                <p className="text-sm" style={{ color: "#4a6370" }}>Kamera belum aktif</p>
              </div>
            )}

            {/* Status overlay */}
            {status === "capturing" && (
              <div className="absolute inset-0 flex items-center justify-center"
                style={{ background: "rgba(112,215,199,.15)" }}>
                <div className="w-20 h-20 rounded-full border-4 border-teal-400 animate-ping opacity-50" />
              </div>
            )}
            {status === "success" && (
              <div className="absolute inset-0 flex items-center justify-center"
                style={{ background: "rgba(112,215,199,.15)" }}>
                <CheckCircle2 className="w-14 h-14" style={{ color: "#70d7c7" }} />
              </div>
            )}
            {status === "error" && (
              <div className="absolute inset-0 flex items-center justify-center"
                style={{ background: "rgba(255,100,100,.1)" }}>
                <XCircle className="w-14 h-14 text-red-400" />
              </div>
            )}

            {/* Face guide overlay */}
            {stream && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-56 rounded-full border-2 border-dashed"
                  style={{ borderColor: "rgba(112,215,199,.4)" }} />
              </div>
            )}
          </div>

          {/* Message */}
          {message && (
            <div className="px-5 py-2.5 text-xs font-medium border-t"
              style={{
                borderColor: "rgba(255,255,255,.06)",
                color: status === "error" ? "#ffb3b3" : "#70d7c7",
              }}>
              {message}
            </div>
          )}

          {/* Controls */}
          <div className="p-5 flex items-center gap-3">
            {!stream ? (
              <button onClick={startCamera}
                className="flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
                <Camera className="w-4 h-4" /> Aktifkan Kamera
              </button>
            ) : (
              <>
                <button onClick={capture} disabled={loading}
                  className="flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
                  style={{
                    background: loading ? "rgba(112,215,199,.2)" : "linear-gradient(135deg,#70d7c7,#1f8f84)",
                    color: loading ? "#6f8791" : "#07151f",
                    cursor: loading ? "not-allowed" : "pointer",
                  }}>
                  <Camera className="w-4 h-4" />
                  {loading ? "Menyimpan..." : "Ambil Foto"}
                </button>
                <button onClick={stopCamera}
                  className="py-3 px-4 rounded-xl text-sm border"
                  style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
                  Stop
                </button>
              </>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <button onClick={resetEnroll}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs border"
            style={{ borderColor: "rgba(255,142,142,.2)", color: "#ff8e8e" }}>
            <RotateCcw className="w-3 h-3" /> Reset Foto
          </button>

          {ready && (
            <button onClick={() => router.push("/student")}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold"
              style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
              Lanjut ke Presensi <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tips */}
        <div className="mt-6 rounded-xl p-4 border text-xs space-y-1.5"
          style={{ borderColor: "rgba(255,255,255,.06)", background: "rgba(255,255,255,.02)" }}>
          <p className="font-semibold mb-2" style={{ color: "#a3efe2" }}>💡 Tips untuk hasil terbaik:</p>
          {["Pastikan wajah berada di dalam lingkaran panduan","Gunakan pencahayaan yang cukup & merata","Ambil foto dari berbagai sudut (frontal, serong kiri, kanan)","Hindari menggunakan kacamata hitam atau masker"].map(tip => (
            <p key={tip} style={{ color: "#6f8791" }}>· {tip}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
