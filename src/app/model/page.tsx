"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrainCircuit, Activity, CheckCircle2, AlertCircle, ChevronLeft, LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

export default function ModelPage() {
  const router = useRouter();
  useAuthGuard(["admin"]);

  const [health,   setHealth]   = useState<{ status: string; threshold: number } | null>(null);
  const [summary,  setSummary]  = useState<{ total_students: number; total_lecturers: number; total_sessions: number; total_attendance: number } | null>(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([api.health(), api.getSummary()])
      .then(([h, s]) => { setHealth(h); setSummary(s); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const specs = [
    { label: "Backbone", value: "MobileFaceNet", sub: "Pretrained on MS-Celeb-1M" },
    { label: "Classifier", value: "ANN (Random Search)", sub: "Optimized via Stratified 5-Fold CV" },
    { label: "Embedding Dim", value: "128", sub: "L2-normalized feature vector" },
    { label: "Input Size", value: "112 × 112 × 3", sub: "RGB, normalized to [-1, 1]" },
    { label: "Face Detector", value: "MTCNN", sub: "5-point landmark alignment" },
    { label: "Inference", value: "ONNX Runtime", sub: "CPU provider" },
  ];

  const metrics = [
    { label: "Test Accuracy", value: "94.52%", color: "#70d7c7" },
    { label: "Precision", value: "95.47%", color: "#a3efe2" },
    { label: "Recall", value: "94.52%", color: "#a3efe2" },
    { label: "F1-Score", value: "94.53%", color: "#a3efe2" },
    { label: "FP=0 Threshold", value: health ? `${(health.threshold * 100).toFixed(1)}%` : "—", color: "#f6c177" },
    { label: "Subjects", value: "30", color: "#6f8791" },
  ];

  const folds = [
    { fold: 1, acc: "93.01%", precision: "94.20%", recall: "93.01%", f1: "92.90%" },
    { fold: 2, acc: "94.09%", precision: "94.98%", recall: "94.09%", f1: "94.06%" },
    { fold: 3, acc: "93.55%", precision: "95.35%", recall: "93.55%", f1: "93.73%" },
    { fold: 4, acc: "96.77%", precision: "97.08%", recall: "96.77%", f1: "96.76%" },
    { fold: 5, acc: "95.16%", precision: "95.74%", recall: "95.16%", f1: "95.22%" },
  ];

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg,#07151f,#0b1e2b)" }}>
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(112,215,199,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(112,215,199,.03) 1px,transparent 1px)",
        backgroundSize: "34px 34px",
      }} />
      <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 border-b"
        style={{ background: "rgba(7,21,31,.85)", borderColor: "rgba(255,255,255,.07)", backdropFilter: "blur(16px)" }}>
        <div className="flex items-center gap-2">
          <button onClick={() => router.back()} style={{ color: "#6f8791" }}><ChevronLeft className="w-5 h-5" /></button>
          <BrainCircuit className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Model Monitoring</span>
        </div>
        <button onClick={() => logout(router)} className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1"
          style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
          <LogOut className="w-3 h-3" /> Keluar
        </button>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">

        {/* System status */}
        <div className="rounded-2xl p-5 border flex items-center gap-4"
          style={{ background: health?.status === "healthy" ? "rgba(112,215,199,.06)" : "rgba(255,142,142,.06)", borderColor: health?.status === "healthy" ? "rgba(112,215,199,.15)" : "rgba(255,142,142,.15)" }}>
          {health?.status === "healthy"
            ? <CheckCircle2 className="w-8 h-8 flex-shrink-0" style={{ color: "#70d7c7" }} />
            : <AlertCircle  className="w-8 h-8 flex-shrink-0" style={{ color: "#ff8e8e" }} />}
          <div>
            <p className="font-bold" style={{ color: "#eef8f6" }}>
              {loading ? "Memeriksa..." : health?.status === "healthy" ? "Model Online & Siap" : "Model Tidak Tersedia"}
            </p>
            <p className="text-xs mt-0.5" style={{ color: "#6f8791" }}>
              {health?.status === "healthy"
                ? `Threshold aktif: ${(health.threshold * 100).toFixed(1)}% · ONNX Runtime CPU`
                : "File .onnx belum tersedia atau belum di-load"}
            </p>
          </div>
        </div>

        {/* Performance metrics */}
        <div className="rounded-2xl p-5 border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4" style={{ color: "#70d7c7" }} />
            <h2 className="font-bold text-sm" style={{ color: "#eef8f6" }}>Performa Model (Best Config)</h2>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {metrics.map(m => (
              <div key={m.label} className="rounded-xl p-3 text-center border"
                style={{ background: "rgba(255,255,255,.03)", borderColor: "rgba(255,255,255,.07)" }}>
                <p className="text-xl font-bold" style={{ color: m.color }}>{m.value}</p>
                <p className="text-[10px] mt-0.5" style={{ color: "#4a6370" }}>{m.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CV fold results */}
        <div className="rounded-2xl p-5 border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <h2 className="font-bold text-sm mb-4" style={{ color: "#eef8f6" }}>Stratified 5-Fold Cross-Validation</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left" style={{ minWidth: 400 }}>
              <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                <tr>{["Fold","Accuracy","Precision","Recall","F1-Score"].map(h => (
                  <th key={h} className="pb-2 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {folds.map(r => (
                  <tr key={r.fold} className="border-b" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                    <td className="py-2.5 text-xs font-bold" style={{ color: "#6f8791" }}>Fold {r.fold}</td>
                    <td className="py-2.5 text-sm font-bold" style={{ color: "#70d7c7" }}>{r.acc}</td>
                    <td className="py-2.5 text-sm" style={{ color: "#a3efe2" }}>{r.precision}</td>
                    <td className="py-2.5 text-sm" style={{ color: "#a3efe2" }}>{r.recall}</td>
                    <td className="py-2.5 text-sm" style={{ color: "#a3efe2" }}>{r.f1}</td>
                  </tr>
                ))}
                <tr>
                  <td className="pt-3 text-xs font-bold" style={{ color: "#f6c177" }}>Mean</td>
                  <td className="pt-3 text-sm font-bold" style={{ color: "#f6c177" }}>94.52%</td>
                  <td className="pt-3 text-sm font-bold" style={{ color: "#f6c177" }}>95.47%</td>
                  <td className="pt-3 text-sm font-bold" style={{ color: "#f6c177" }}>94.52%</td>
                  <td className="pt-3 text-sm font-bold" style={{ color: "#f6c177" }}>94.53%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* System specs */}
        <div className="rounded-2xl p-5 border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <h2 className="font-bold text-sm mb-4" style={{ color: "#eef8f6" }}>Spesifikasi Sistem</h2>
          <div className="space-y-3">
            {specs.map(s => (
              <div key={s.label} className="flex items-center justify-between py-2 border-b" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                <div>
                  <p className="text-xs font-semibold" style={{ color: "#6f8791" }}>{s.label}</p>
                  <p className="text-[10px]" style={{ color: "#4a6370" }}>{s.sub}</p>
                </div>
                <p className="text-sm font-bold" style={{ color: "#a3efe2" }}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Live DB stats */}
        {summary && (
          <div className="rounded-2xl p-5 border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
            <h2 className="font-bold text-sm mb-4" style={{ color: "#eef8f6" }}>Statistik Database Live</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Mahasiswa", value: summary.total_students },
                { label: "Dosen", value: summary.total_lecturers },
                { label: "Sesi", value: summary.total_sessions },
                { label: "Rekaman Absen", value: summary.total_attendance },
              ].map(s => (
                <div key={s.label} className="rounded-xl p-4 text-center border"
                  style={{ background: "rgba(255,255,255,.03)", borderColor: "rgba(255,255,255,.07)" }}>
                  <p className="text-2xl font-bold" style={{ color: "#f4efe5" }}>{s.value}</p>
                  <p className="text-[10px] mt-1" style={{ color: "#4a6370" }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
