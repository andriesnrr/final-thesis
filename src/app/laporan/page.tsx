"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileBarChart2, ChevronLeft, Download, CheckCircle2,
  AlertTriangle, XCircle, RefreshCw, LogOut
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

type Session = { id: string; mata_kuliah: string; ruangan: string; kode_presensi: string; created_at: string; aktif: boolean };
type VerifRow = { nim: string; status: string; scan_mandiri: boolean; foto_kelas: boolean; confidence_scan: number | null; confidence_foto: number | null };
type VerifSum = { total: number; present: number; perlu_verifikasi: number; tidak_hadir: number };

export default function LaporanPage() {
  const router      = useRouter();
  const currentUser = useAuthGuard(["dosen", "admin"]);

  const [sessions,  setSessions]  = useState<Session[]>([]);
  const [selected,  setSelected]  = useState<Session | null>(null);
  const [verif,     setVerif]     = useState<VerifRow[]>([]);
  const [summary,   setSummary]   = useState<VerifSum | null>(null);
  const [loading,   setLoading]   = useState(false);

  useEffect(() => {
    // Load session list dari report summary
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const res = await fetch(`${base}/api/attendance/sessions`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("jwt")}` }
      });
      if (res.ok) { const d = await res.json(); setSessions(d); }
    } catch { /* fallback */ }
  };

  const loadVerif = async (s: Session) => {
    setSelected(s);
    setLoading(true);
    try {
      const res = await api.getVerification(s.id);
      setVerif(res.data);
      setSummary(res.summary);
    } catch (e: unknown) { alert(e instanceof Error ? e.message : "Gagal load laporan"); }
    finally { setLoading(false); }
  };

  const statusStyle = (s: string) => {
    if (s === "PRESENT")          return { color: "#70d7c7", Icon: CheckCircle2  };
    if (s === "PERLU_VERIFIKASI") return { color: "#f6c177", Icon: AlertTriangle };
    return                               { color: "#ff8e8e", Icon: XCircle       };
  };

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg,#07151f,#0b1e2b)" }}>
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(112,215,199,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(112,215,199,.03) 1px,transparent 1px)",
        backgroundSize: "34px 34px",
      }} />

      <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 border-b"
        style={{ background: "rgba(7,21,31,.85)", borderColor: "rgba(255,255,255,.07)", backdropFilter: "blur(16px)" }}>
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()}
            className="p-2 rounded-lg border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <FileBarChart2 className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Laporan Presensi per Sesi</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs" style={{ color: "#6f8791" }}>{currentUser?.nama}</span>
          <button onClick={() => logout(router)} className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1"
            style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <LogOut className="w-3 h-3" /> Keluar
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8">
        {!selected ? (
          /* Session list */
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <h1 className="serif text-xl font-bold" style={{ color: "#f4efe5" }}>Pilih Sesi Pertemuan</h1>
              <button onClick={loadSessions} className="p-2 rounded-lg border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {sessions.length === 0 ? (
              <div className="rounded-2xl p-10 text-center border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
                <FileBarChart2 className="w-10 h-10 mx-auto mb-3" style={{ color: "#2d4a55" }} />
                <p className="text-sm" style={{ color: "#4a6370" }}>Belum ada sesi presensi yang tercatat</p>
                <p className="text-xs mt-1" style={{ color: "#2d4a55" }}>Buat sesi di halaman Dosen untuk mulai presensi</p>
              </div>
            ) : sessions.map(s => (
              <button key={s.id} onClick={() => loadVerif(s)}
                className="w-full text-left rounded-2xl p-5 border flex items-center justify-between transition-all hover:border-[rgba(112,215,199,.25)]"
                style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
                <div>
                  <p className="font-bold" style={{ color: "#eef8f6" }}>{s.mata_kuliah}</p>
                  <p className="text-xs mt-1" style={{ color: "#6f8791" }}>
                    {s.ruangan} · Kode: <span className="font-mono font-bold" style={{ color: "#a3efe2" }}>{s.kode_presensi}</span>
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "#4a6370" }}>
                    {new Date(s.created_at).toLocaleDateString("id-ID", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {s.aktif
                    ? <span className="text-xs font-bold px-2 py-1 rounded-full" style={{ background: "rgba(112,215,199,.1)", color: "#70d7c7" }}>Aktif</span>
                    : <span className="text-xs font-bold px-2 py-1 rounded-full" style={{ background: "rgba(255,255,255,.07)", color: "#4a6370" }}>Selesai</span>
                  }
                </div>
              </button>
            ))}
          </div>
        ) : (
          /* Verification detail */
          <div className="space-y-5">
            <button onClick={() => setSelected(null)} className="flex items-center gap-2 text-sm" style={{ color: "#6f8791" }}>
              <ChevronLeft className="w-4 h-4" /> Kembali ke daftar sesi
            </button>

            <div className="rounded-2xl p-5 border" style={{ background: "rgba(112,215,199,.06)", borderColor: "rgba(112,215,199,.15)" }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#70d7c7" }}>Laporan Sesi</p>
              <p className="font-bold text-lg" style={{ color: "#f4efe5" }}>{selected.mata_kuliah}</p>
              <p className="text-sm" style={{ color: "#6f8791" }}>
                {selected.ruangan} · {new Date(selected.created_at).toLocaleDateString("id-ID", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}
              </p>
            </div>

            {loading ? (
              <div className="text-center py-10 text-sm" style={{ color: "#4a6370" }}>Memuat data verifikasi...</div>
            ) : (
              <>
                {summary && (
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: "Total Mahasiswa", value: summary.total,           color: "#a3efe2" },
                      { label: "✓ Hadir",         value: summary.present,         color: "#70d7c7" },
                      { label: "⚠ Perlu Cek",     value: summary.perlu_verifikasi, color: "#f6c177" },
                      { label: "✗ Tidak Hadir",   value: summary.tidak_hadir,     color: "#ff8e8e" },
                    ].map(s => (
                      <div key={s.label} className="rounded-xl p-4 text-center border"
                        style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.08)" }}>
                        <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                        <p className="text-[10px] mt-1" style={{ color: "#4a6370" }}>{s.label}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end">
                  <a href={api.exportCsv(selected.id)} download
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border"
                    style={{ borderColor: "rgba(112,215,199,.2)", color: "#70d7c7" }}>
                    <Download className="w-4 h-4" /> Export CSV
                  </a>
                </div>

                <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
                  <div className="p-5 border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                    <p className="font-bold text-sm" style={{ color: "#eef8f6" }}>Hasil Verifikasi Dua Tingkat</p>
                    <p className="text-xs mt-0.5" style={{ color: "#4a6370" }}>Perbandingan scan mandiri vs deteksi foto kelas</p>
                  </div>
                  {verif.length === 0
                    ? <div className="p-8 text-center text-sm" style={{ color: "#4a6370" }}>Belum ada data verifikasi untuk sesi ini</div>
                    : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left" style={{ minWidth: 600 }}>
                          <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                            <tr>{["NIM","Status Akhir","Scan Mandiri","Foto Kelas","Conf. Scan","Conf. Foto"].map(h => (
                              <th key={h} className="px-5 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                            ))}</tr>
                          </thead>
                          <tbody>
                            {verif.map((row, i) => {
                              const { color, Icon } = statusStyle(row.status);
                              return (
                                <tr key={i} className="border-b" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                                  <td className="px-5 py-3 text-sm font-mono font-bold" style={{ color: "#eef8f6" }}>{row.nim}</td>
                                  <td className="px-5 py-3">
                                    <span className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full w-fit"
                                      style={{ background: `${color}1a`, color }}>
                                      <Icon className="w-3 h-3" />
                                      {row.status === "PRESENT" ? "HADIR" : row.status === "PERLU_VERIFIKASI" ? "PERLU VERIFIKASI" : "TIDAK HADIR"}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3 text-center">
                                    {row.scan_mandiri
                                      ? <CheckCircle2 className="w-4 h-4 mx-auto" style={{ color: "#70d7c7" }} />
                                      : <XCircle      className="w-4 h-4 mx-auto" style={{ color: "#4a6370" }} />}
                                  </td>
                                  <td className="px-5 py-3 text-center">
                                    {row.foto_kelas
                                      ? <CheckCircle2 className="w-4 h-4 mx-auto" style={{ color: "#70d7c7" }} />
                                      : <XCircle      className="w-4 h-4 mx-auto" style={{ color: "#4a6370" }} />}
                                  </td>
                                  <td className="px-5 py-3 text-sm" style={{ color: "#6f8791" }}>
                                    {row.confidence_scan ? `${(row.confidence_scan * 100).toFixed(1)}%` : "—"}
                                  </td>
                                  <td className="px-5 py-3 text-sm" style={{ color: "#6f8791" }}>
                                    {row.confidence_foto ? `${(row.confidence_foto * 100).toFixed(1)}%` : "—"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )
                  }
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
