"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Settings, SlidersHorizontal, Shield, ChevronLeft, Save, Cpu, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

export default function AdminConfigPage() {
  const router      = useRouter();
  const currentUser = useAuthGuard(["admin"]);

  const [threshold, setThreshold]   = useState(0.6);
  const [saved,     setSaved]       = useState(false);
  const [loading,   setLoading]     = useState(false);
  const [modelInfo, setModelInfo]   = useState<{ model_loaded: boolean; threshold: number } | null>(null);

  useEffect(() => {
    api.getConfig().then(d => {
      setThreshold(d.threshold);
      setModelInfo(d);
    }).catch(() => {});
  }, []);

  const save = async () => {
    setLoading(true);
    try {
      await api.updateThreshold(threshold);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally { setLoading(false); }
  };

  const thresholdLabel = threshold >= 0.7 ? "Ketat (Aman)" : threshold >= 0.5 ? "Normal" : "Longgar (Rawan)";
  const thresholdColor = threshold >= 0.7 ? "#70d7c7" : threshold >= 0.5 ? "#f6c177" : "#ff8e8e";

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg,#07151f,#0b1e2b)" }}>
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(112,215,199,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(112,215,199,.03) 1px,transparent 1px)",
        backgroundSize: "34px 34px",
      }} />

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 border-b"
        style={{ background: "rgba(7,21,31,.85)", borderColor: "rgba(255,255,255,.07)", backdropFilter: "blur(16px)" }}>
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/admin")}
            className="p-2 rounded-lg border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <Settings className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Konfigurasi Sistem</span>
        </div>
        <span className="text-xs" style={{ color: "#6f8791" }}>{currentUser?.nama}</span>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-5">

        {/* Model Status */}
        <div className="rounded-2xl p-5 border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Cpu className="w-4 h-4" style={{ color: "#70d7c7" }} />
            <h2 className="font-bold text-sm" style={{ color: "#eef8f6" }}>Status Model AI</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: "MobileFaceNet (Feature Extractor)", status: modelInfo?.model_loaded ?? false, note: "ONNX Runtime" },
              { label: "ANN Classifier (Random Search Optimized)", status: modelInfo?.model_loaded ?? false, note: "Label Encoder PKL" },
            ].map(m => (
              <div key={m.label} className="flex items-center justify-between p-3 rounded-xl"
                style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.07)" }}>
                <div>
                  <p className="text-sm font-bold" style={{ color: "#eef8f6" }}>{m.label}</p>
                  <p className="text-xs" style={{ color: "#4a6370" }}>{m.note}</p>
                </div>
                {m.status
                  ? <span className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full"
                      style={{ background: "rgba(112,215,199,.1)", color: "#70d7c7" }}>
                      <CheckCircle2 className="w-3 h-3" /> Loaded
                    </span>
                  : <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                      style={{ background: "rgba(255,142,142,.1)", color: "#ff8e8e" }}>Tidak Tersedia</span>
                }
              </div>
            ))}
          </div>
        </div>

        {/* Threshold Config */}
        <div className="rounded-2xl p-5 border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="flex items-center gap-2 mb-1">
            <SlidersHorizontal className="w-4 h-4" style={{ color: "#70d7c7" }} />
            <h2 className="font-bold text-sm" style={{ color: "#eef8f6" }}>Threshold Confidence</h2>
          </div>
          <p className="text-xs mb-6" style={{ color: "#4a6370" }}>
            Nilai minimum confidence agar wajah dianggap valid. Semakin tinggi = semakin ketat.
          </p>

          <div className="text-center mb-6">
            <p className="text-5xl font-bold font-mono mb-2" style={{ color: thresholdColor }}>
              {(threshold * 100).toFixed(0)}%
            </p>
            <span className="text-sm font-bold px-3 py-1 rounded-full"
              style={{ background: `${thresholdColor}1a`, color: thresholdColor }}>
              {thresholdLabel}
            </span>
          </div>

          <input type="range" min={0.3} max={0.99} step={0.01}
            value={threshold} onChange={e => setThreshold(parseFloat(e.target.value))}
            className="w-full mb-4" style={{ accentColor: thresholdColor }} />

          <div className="flex justify-between text-xs mb-6" style={{ color: "#4a6370" }}>
            <span>30% (Longgar)</span>
            <span>60% (Normal)</span>
            <span>80% (Ketat)</span>
            <span>99%</span>
          </div>

          {/* Info boxes */}
          <div className="grid grid-cols-3 gap-3 mb-6 text-center text-xs">
            {[
              { range: "≥ 70%", label: "Rekomendasi Penelitian", color: "#70d7c7" },
              { range: "50–69%", label: "Produksi Normal", color: "#f6c177" },
              { range: "< 50%", label: "Rawan False Positive", color: "#ff8e8e" },
            ].map(b => (
              <div key={b.range} className="rounded-xl p-3 border"
                style={{ background: "rgba(255,255,255,.02)", borderColor: "rgba(255,255,255,.07)" }}>
                <p className="font-bold text-sm mb-1" style={{ color: b.color }}>{b.range}</p>
                <p style={{ color: "#4a6370" }}>{b.label}</p>
              </div>
            ))}
          </div>

          <button onClick={save} disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
            style={{ background: saved ? "rgba(112,215,199,.15)" : "linear-gradient(135deg,#70d7c7,#1f8f84)", color: saved ? "#70d7c7" : "#07151f" }}>
            {saved ? <><CheckCircle2 className="w-4 h-4" /> Tersimpan!</> : <><Save className="w-4 h-4" /> Simpan Konfigurasi</>}
          </button>
        </div>

        {/* Security Info */}
        <div className="rounded-2xl p-5 border" style={{ background: "rgba(246,193,119,.04)", borderColor: "rgba(246,193,119,.12)" }}>
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: "#f6c177" }} />
            <div>
              <p className="font-bold text-sm mb-1" style={{ color: "#f6c177" }}>Verifikasi Dua Tingkat Aktif</p>
              <p className="text-xs leading-relaxed" style={{ color: "#8a7040" }}>
                Sistem menggunakan threshold ini pada dua tahap: (1) scan mandiri mahasiswa dan
                (2) foto kelas dosen. Mahasiswa hanya dinyatakan &quot;HADIR&quot; jika lolos verifikasi kedua tahap.
                Ini mencegah titip absen dan manipulasi kehadiran.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
