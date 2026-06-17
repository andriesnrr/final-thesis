"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Download, LogOut, ScanFace, ChevronLeft } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

type Row = { session_id: string; status: string; confidence: number; timestamp: string };

export default function RekapPage() {
  const router      = useRouter();
  const currentUser = useAuthGuard();
  const [data,    setData]    = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const nim = currentUser?.nim || "";

  useEffect(() => {
    if (!nim) return;
    api.getStudentAttendance(nim)
      .then(r => setData(r.data as Row[]))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [nim]);

  const hadir      = data.filter(r => r.status === "HADIR").length;
  const total      = data.length;
  const persentase = total ? Math.round((hadir / total) * 100) : 0;

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg,#07151f,#0b1e2b)" }}>
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(112,215,199,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(112,215,199,.03) 1px,transparent 1px)",
        backgroundSize: "34px 34px",
      }} />
      <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 border-b"
        style={{ background: "rgba(7,21,31,.85)", borderColor: "rgba(255,255,255,.07)", backdropFilter: "blur(16px)" }}>
        <div className="flex items-center gap-2">
          <button onClick={() => router.back()} className="mr-2" style={{ color: "#6f8791" }}><ChevronLeft className="w-5 h-5" /></button>
          <BarChart3 className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Rekap Kehadiran</span>
        </div>
        <button onClick={() => logout(router)} className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1"
          style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
          <LogOut className="w-3 h-3" /> Keluar
        </button>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: "Total Sesi", value: total, color: "#f4efe5" },
            { label: "Hadir", value: hadir, color: "#70d7c7" },
            { label: "Persentase", value: `${persentase}%`, color: persentase >= 75 ? "#70d7c7" : "#f6c177" },
          ].map(s => (
            <div key={s.label} className="rounded-2xl p-5 border text-center"
              style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
              <p className="text-3xl font-bold mb-1" style={{ color: s.color }}>{s.value}</p>
              <p className="text-xs" style={{ color: "#6f8791" }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div className="rounded-2xl p-5 border mb-6" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="flex justify-between text-xs mb-2">
            <span style={{ color: "#6f8791" }}>Persentase Kehadiran</span>
            <span style={{ color: persentase >= 75 ? "#70d7c7" : "#f6c177" }}>{persentase}%</span>
          </div>
          <div className="h-3 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,.08)" }}>
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${persentase}%`, background: persentase >= 75 ? "linear-gradient(90deg,#70d7c7,#1f8f84)" : "linear-gradient(90deg,#f6c177,#e59e44)" }} />
          </div>
          <p className="text-xs mt-2" style={{ color: "#4a6370" }}>
            {persentase >= 75 ? "✓ Memenuhi syarat kehadiran minimum (75%)" : "⚠ Kehadiran di bawah 75%, harap perhatikan"}
          </p>
        </div>

        {/* Table */}
        <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: "rgba(255,255,255,.07)" }}>
            <h2 className="font-bold text-sm" style={{ color: "#eef8f6" }}>Riwayat Presensi</h2>
            <span className="text-xs" style={{ color: "#4a6370" }}>{currentUser?.nim}</span>
          </div>
          {loading
            ? <div className="p-8 text-center text-sm" style={{ color: "#4a6370" }}>Memuat data...</div>
            : data.length === 0
              ? <div className="p-8 text-center text-sm" style={{ color: "#4a6370" }}>Belum ada data kehadiran</div>
              : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left" style={{ minWidth: 480 }}>
                    <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                      <tr>
                        {["Sesi ID","Status","Confidence","Waktu"].map(h => (
                          <th key={h} className="px-5 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((row, i) => (
                        <tr key={i} className="border-b" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                          <td className="px-5 py-3 text-xs font-mono" style={{ color: "#6f8791" }}>{row.session_id.slice(0, 8)}…</td>
                          <td className="px-5 py-3">
                            <span className="text-xs font-bold px-2 py-1 rounded-full"
                              style={{ background: row.status === "HADIR" ? "rgba(112,215,199,.1)" : "rgba(255,142,142,.1)", color: row.status === "HADIR" ? "#70d7c7" : "#ff8e8e" }}>
                              {row.status}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-sm" style={{ color: "#6f8791" }}>
                            {row.confidence ? `${(row.confidence * 100).toFixed(1)}%` : "—"}
                          </td>
                          <td className="px-5 py-3 text-xs" style={{ color: "#4a6370" }}>
                            {new Date(row.timestamp).toLocaleString("id-ID")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
          }
        </div>
      </div>
    </div>
  );
}
