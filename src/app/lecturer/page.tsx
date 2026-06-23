"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ScanFace, Camera, CheckCircle2, AlertTriangle, XCircle,
  Users, Plus, LogOut, Download, ShieldCheck, RefreshCw
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

type AttendeeRow  = { nim: string | null; status: string; confidence: number };
type Session      = { id: string; mata_kuliah: string; kode_presensi: string };
type VerifRow     = {
  nim: string; status: "PRESENT"|"PERLU_VERIFIKASI"|"TIDAK_HADIR";
  scan_mandiri: boolean; foto_kelas: boolean;
  confidence_scan: number|null; confidence_foto: number|null; timestamp: string;
};
type VerifSummary = { total: number; present: number; perlu_verifikasi: number; tidak_hadir: number };

export default function LecturerPage() {
  const router      = useRouter();
  const currentUser = useAuthGuard(["dosen", "admin"]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef   = useRef<HTMLInputElement>(null);

  const [stream,    setStream]    = useState<MediaStream | null>(null);
  const [session,   setSession]   = useState<Session | null>(null);
  const [attendees, setAttendees] = useState<AttendeeRow[]>([]);
  const [verif,     setVerif]     = useState<VerifRow[]>([]);
  const [verifSum,  setVerifSum]  = useState<VerifSummary | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [phase,     setPhase]     = useState<"setup"|"active"|"closed">("setup");
  const [tab,       setTab]       = useState<"live"|"verifikasi">("live");

  const [matkul,  setMatkul]  = useState("");
  const [ruangan, setRuangan] = useState("");
  const [kode,    setKode]    = useState(() => Math.random().toString(36).slice(2,8).toUpperCase());

  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch { alert("Kamera tidak dapat diakses"); }
  }, []);

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
  }, [stream]);

  useEffect(() => () => { stopCamera(); }, [stopCamera]);

  const createSession = async () => {
    if (!matkul || !ruangan) { alert("Lengkapi mata kuliah dan ruangan"); return; }
    setLoading(true);
    try {
      const res = await api.createSession(matkul, ruangan, kode);
      setSession({ id: res.session_id, mata_kuliah: matkul, kode_presensi: kode });
      setPhase("active");
      await startCamera();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Gagal membuat sesi");
    } finally { setLoading(false); }
  };

  const refreshAttendees = useCallback(async () => {
    if (!session) return;
    const res = await api.getSession(session.id);
    setAttendees(res.data as AttendeeRow[]);
  }, [session]);

  const refreshVerification = useCallback(async () => {
    if (!session) return;
    try {
      const res = await api.getVerification(session.id);
      setVerif(res.data as VerifRow[]);
      setVerifSum(res.summary);
    } catch { /* not yet available */ }
  }, [session]);

  useEffect(() => {
    if (phase !== "active" || !session) return;
    refreshAttendees();
    refreshVerification();
    const iv = setInterval(() => { refreshAttendees(); refreshVerification(); }, 5000);
    return () => clearInterval(iv);
  }, [phase, session, refreshAttendees, refreshVerification]);

  const captureAndRecognize = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !session) return;
    setLoading(true);
    const v = videoRef.current, c = canvasRef.current;
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob(async (blob) => {
      if (!blob) { setLoading(false); return; }
      try {
        await api.recognizeLecturer(blob, session.id);
        await refreshAttendees();
        await refreshVerification();
      } catch (e: unknown) { alert(e instanceof Error ? e.message : "Gagal scan"); }
      finally { setLoading(false); }
    }, "image/jpeg", 0.9);
  }, [session, refreshAttendees, refreshVerification]);

  const uploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session) return;
    setLoading(true);
    try {
      await api.recognizeLecturer(file, session.id);
      await refreshAttendees();
      await refreshVerification();
    } catch (e: unknown) { alert(e instanceof Error ? e.message : "Gagal proses foto"); }
    finally { setLoading(false); if (fileRef.current) fileRef.current.value = ""; }
  };

  const closeSession = async () => {
    if (!session) return;
    if (!confirm("Tutup sesi presensi?")) return;
    await api.closeSession(session.id);
    stopCamera();
    await refreshVerification();
    setPhase("closed");
  };

  const totalHadir = attendees.filter(a => a.status === "HADIR").length;

  const statusStyle = (s: string) => {
    if (s === "PRESENT")          return { bg: "rgba(112,215,199,.1)", color: "#70d7c7", icon: CheckCircle2  };
    if (s === "PERLU_VERIFIKASI") return { bg: "rgba(246,193,119,.1)", color: "#f6c177", icon: AlertTriangle };
    return                               { bg: "rgba(255,142,142,.1)", color: "#ff8e8e", icon: XCircle       };
  };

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
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Portal Dosen</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs" style={{ color: "#6f8791" }}>{currentUser?.nama}</span>
          <button onClick={() => logout(router)} className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1"
            style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <LogOut className="w-3 h-3" /> Keluar
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">

        {/* ── Phase: Setup ── */}
        {phase === "setup" && (
          <div className="rounded-2xl p-6 border" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
            <h1 className="serif text-xl font-bold mb-1" style={{ color: "#f4efe5" }}>Buat Sesi Presensi</h1>
            <p className="text-xs mb-6" style={{ color: "#6f8791" }}>Isi data pertemuan lalu bagikan kode ke mahasiswa</p>
            <div className="space-y-4">
              {[
                { label: "Mata Kuliah", val: matkul, set: setMatkul, ph: "Contoh: Computer Vision" },
                { label: "Ruangan", val: ruangan, set: setRuangan, ph: "Contoh: Lab Komputer A" },
              ].map(f => (
                <div key={f.label}>
                  <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "#6f8791" }}>{f.label}</label>
                  <input value={f.val} onChange={e => f.set(e.target.value)} placeholder={f.ph}
                    className="w-full px-4 py-3 rounded-xl text-sm outline-none"
                    style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }} />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "#6f8791" }}>Kode Presensi</label>
                <div className="flex gap-2">
                  <input value={kode} onChange={e => setKode(e.target.value.toUpperCase())}
                    className="flex-1 px-4 py-3 rounded-xl text-sm font-mono tracking-widest text-center outline-none"
                    style={{ background: "rgba(112,215,199,.08)", border: "1px solid rgba(112,215,199,.2)", color: "#a3efe2" }} />
                  <button onClick={() => setKode(Math.random().toString(36).slice(2,8).toUpperCase())}
                    className="px-4 py-3 rounded-xl text-xs border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
                    Acak
                  </button>
                </div>
                <p className="text-[10px] mt-1" style={{ color: "#4a6370" }}>Bagikan kode ini ke mahasiswa untuk presensi mandiri</p>
              </div>
              <button onClick={createSession} disabled={loading}
                className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
                <Plus className="w-4 h-4" /> {loading ? "Membuat..." : "Mulai Sesi"}
              </button>
            </div>
          </div>
        )}

        {/* ── Phase: Active ── */}
        {phase === "active" && session && (
          <div className="space-y-5">
            {/* Session info */}
            <div className="rounded-2xl p-5 border flex items-center justify-between"
              style={{ background: "rgba(112,215,199,.06)", borderColor: "rgba(112,215,199,.15)" }}>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#70d7c7" }}>Sesi Aktif</p>
                <p className="font-bold mt-0.5" style={{ color: "#f4efe5" }}>{session.mata_kuliah}</p>
                <p className="text-xs" style={{ color: "#6f8791" }}>{ruangan}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#6f8791" }}>Kode Mahasiswa</p>
                <p className="text-2xl font-bold font-mono" style={{ color: "#a3efe2" }}>{session.kode_presensi}</p>
              </div>
            </div>

            {/* Camera + Upload (foto kelas) */}
            <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
              <div className="px-5 pt-4 pb-2">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#6f8791" }}>Tahap 2 — Foto Kelas (Verifikasi)</p>
                <p className="text-[11px] mt-0.5" style={{ color: "#4a6370" }}>
                  Upload foto seluruh kelas untuk verifikasi kehadiran dua tingkat
                </p>
              </div>
              <div className="relative aspect-video bg-black flex items-center justify-center">
                <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${stream ? "block" : "hidden"}`} />
                <canvas ref={canvasRef} className="hidden" />
                {!stream && <Camera className="w-10 h-10" style={{ color: "#2d4a55" }} />}
              </div>
              <div className="p-5 flex gap-3">
                <button onClick={captureAndRecognize} disabled={loading || !stream}
                  className="flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
                  style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
                  <Camera className="w-4 h-4" />
                  {loading ? "Memproses..." : "Foto Kelas Sekarang"}
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadFile} />
                <button onClick={() => fileRef.current?.click()}
                  className="px-4 py-3 rounded-xl text-sm border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#a3efe2" }}>
                  Upload Foto
                </button>
              </div>
            </div>

            {/* Tab: Live Scan | Verifikasi */}
            <div className="flex gap-2">
              {(["live", "verifikasi"] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                  style={{
                    background: tab === t ? "rgba(112,215,199,.12)" : "rgba(255,255,255,.04)",
                    color:      tab === t ? "#70d7c7" : "#4a6370",
                    border:     `1px solid ${tab === t ? "rgba(112,215,199,.25)" : "rgba(255,255,255,.07)"}`,
                  }}>
                  {t === "live" ? <><Users className="w-3 h-3" /> Presensi Mandiri</> : <><ShieldCheck className="w-3 h-3" /> Verifikasi Dua Tingkat</>}
                </button>
              ))}
            </div>

            {/* Tab Content: Live */}
            {tab === "live" && (
              <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
                <div className="p-5 flex items-center justify-between border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" style={{ color: "#70d7c7" }} />
                    <span className="font-bold text-sm" style={{ color: "#eef8f6" }}>Presensi Mandiri Mahasiswa</span>
                    <span className="ml-1 px-2 py-0.5 rounded-full text-xs font-bold"
                      style={{ background: "rgba(112,215,199,.1)", color: "#70d7c7" }}>{totalHadir}</span>
                  </div>
                  <a href={api.exportCsv(session.id)} download
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
                    style={{ borderColor: "rgba(112,215,199,.2)", color: "#70d7c7" }}>
                    <Download className="w-3 h-3" /> CSV
                  </a>
                </div>
                {attendees.filter(a => a.status === "HADIR").length === 0
                  ? <div className="p-8 text-center text-sm" style={{ color: "#4a6370" }}>Belum ada presensi mandiri</div>
                  : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left" style={{ minWidth: 400 }}>
                        <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                          <tr>{["NIM","Status","Confidence","Waktu"].map(h => (
                            <th key={h} className="px-5 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                          ))}</tr>
                        </thead>
                        <tbody>
                          {attendees.filter(a => a.status === "HADIR").map((a, i) => (
                            <tr key={i} className="border-b" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                              <td className="px-5 py-3 text-sm font-mono" style={{ color: "#eef8f6" }}>{a.nim || "—"}</td>
                              <td className="px-5 py-3">
                                <span className="text-xs font-bold px-2 py-1 rounded-full"
                                  style={{ background: "rgba(112,215,199,.1)", color: "#70d7c7" }}>SCAN ✓</span>
                              </td>
                              <td className="px-5 py-3 text-sm" style={{ color: "#6f8791" }}>
                                {a.confidence ? `${(a.confidence*100).toFixed(1)}%` : "—"}
                              </td>
                              <td className="px-5 py-3 text-xs" style={{ color: "#4a6370" }}>
                                {new Date().toLocaleTimeString("id-ID")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                }
              </div>
            )}

            {/* Tab Content: Verifikasi Dua Tingkat */}
            {tab === "verifikasi" && (
              <div className="space-y-4">
                {/* Summary cards */}
                {verifSum && (
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Hadir Terverifikasi", value: verifSum.present,          color: "#70d7c7" },
                      { label: "Perlu Verifikasi",    value: verifSum.perlu_verifikasi, color: "#f6c177" },
                      { label: "Tidak Hadir",         value: verifSum.tidak_hadir,      color: "#ff8e8e" },
                    ].map(s => (
                      <div key={s.label} className="rounded-xl p-4 text-center border"
                        style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.08)" }}>
                        <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                        <p className="text-[10px] mt-1" style={{ color: "#4a6370" }}>{s.label}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
                  <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" style={{ color: "#70d7c7" }} />
                      <span className="font-bold text-sm" style={{ color: "#eef8f6" }}>Verifikasi Dua Tingkat</span>
                    </div>
                    <button onClick={refreshVerification} className="p-1.5 rounded-lg border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Legend */}
                  <div className="px-5 py-3 border-b flex flex-wrap gap-4" style={{ borderColor: "rgba(255,255,255,.06)", background: "rgba(255,255,255,.02)" }}>
                    {[
                      { label: "Scan ✓ + Foto ✓ = HADIR", color: "#70d7c7" },
                      { label: "Scan ✓ / Foto ✓ = PERLU VERIFIKASI", color: "#f6c177" },
                      { label: "Scan ✗ + Foto ✗ = TIDAK HADIR", color: "#ff8e8e" },
                    ].map(l => (
                      <span key={l.label} className="flex items-center gap-1.5 text-[10px]" style={{ color: l.color }}>
                        <span className="w-2 h-2 rounded-full inline-block" style={{ background: l.color }} />
                        {l.label}
                      </span>
                    ))}
                  </div>

                  {verif.length === 0
                    ? <div className="p-8 text-center text-sm" style={{ color: "#4a6370" }}>
                        Belum ada data — upload foto kelas untuk memulai verifikasi
                      </div>
                    : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left" style={{ minWidth: 560 }}>
                          <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                            <tr>{["NIM","Status","Scan Mandiri","Foto Kelas","Conf. Scan","Conf. Foto"].map(h => (
                              <th key={h} className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                            ))}</tr>
                          </thead>
                          <tbody>
                            {verif.map((row, i) => {
                              const st = statusStyle(row.status);
                              const Icon = st.icon;
                              return (
                                <tr key={i} className="border-b" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                                  <td className="px-4 py-3 text-sm font-mono font-bold" style={{ color: "#eef8f6" }}>{row.nim}</td>
                                  <td className="px-4 py-3">
                                    <span className="flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-full w-fit"
                                      style={{ background: st.bg, color: st.color }}>
                                      <Icon className="w-3 h-3" />
                                      {row.status === "PRESENT" ? "HADIR" : row.status === "PERLU_VERIFIKASI" ? "PERLU CEK" : "TIDAK HADIR"}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {row.scan_mandiri
                                      ? <CheckCircle2 className="w-4 h-4 mx-auto" style={{ color: "#70d7c7" }} />
                                      : <XCircle      className="w-4 h-4 mx-auto" style={{ color: "#4a6370" }} />}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {row.foto_kelas
                                      ? <CheckCircle2 className="w-4 h-4 mx-auto" style={{ color: "#70d7c7" }} />
                                      : <XCircle      className="w-4 h-4 mx-auto" style={{ color: "#4a6370" }} />}
                                  </td>
                                  <td className="px-4 py-3 text-sm" style={{ color: "#6f8791" }}>
                                    {row.confidence_scan ? `${(row.confidence_scan*100).toFixed(1)}%` : "—"}
                                  </td>
                                  <td className="px-4 py-3 text-sm" style={{ color: "#6f8791" }}>
                                    {row.confidence_foto ? `${(row.confidence_foto*100).toFixed(1)}%` : "—"}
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
              </div>
            )}

            <button onClick={closeSession}
              className="w-full py-3 rounded-xl font-bold text-sm border"
              style={{ borderColor: "rgba(255,142,142,.2)", color: "#ff8e8e" }}>
              Tutup Sesi & Finalisasi
            </button>
          </div>
        )}

        {/* ── Phase: Closed ── */}
        {phase === "closed" && (
          <div className="space-y-5">
            <div className="rounded-2xl p-8 border text-center" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
              <CheckCircle2 className="w-14 h-14 mx-auto mb-4" style={{ color: "#70d7c7" }} />
              <h2 className="serif text-xl font-bold mb-3" style={{ color: "#f4efe5" }}>Sesi Ditutup</h2>
              {verifSum && (
                <div className="grid grid-cols-3 gap-3 mb-6 text-center">
                  {[
                    { label: "Hadir", value: verifSum.present,          color: "#70d7c7" },
                    { label: "Perlu Cek", value: verifSum.perlu_verifikasi, color: "#f6c177" },
                    { label: "Absen", value: verifSum.tidak_hadir,      color: "#ff8e8e" },
                  ].map(s => (
                    <div key={s.label} className="rounded-xl p-4 border"
                      style={{ background: "rgba(255,255,255,.03)", borderColor: "rgba(255,255,255,.07)" }}>
                      <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                      <p className="text-xs" style={{ color: "#4a6370" }}>{s.label}</p>
                    </div>
                  ))}
                </div>
              )}
              <button onClick={() => { setPhase("setup"); setSession(null); setAttendees([]); setVerif([]); setVerifSum(null); setKode(Math.random().toString(36).slice(2,8).toUpperCase()); }}
                className="px-8 py-3 rounded-xl font-bold text-sm"
                style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
                Buat Sesi Baru
              </button>
            </div>

            {/* Final verification table */}
            {verif.length > 0 && (
              <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
                <div className="p-5 border-b flex items-center gap-2" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                  <ShieldCheck className="w-4 h-4" style={{ color: "#70d7c7" }} />
                  <span className="font-bold text-sm" style={{ color: "#eef8f6" }}>Hasil Verifikasi Final</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left" style={{ minWidth: 400 }}>
                    <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                      <tr>{["NIM","Status Akhir","Scan","Foto"].map(h => (
                        <th key={h} className="px-5 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody>
                      {verif.map((row, i) => {
                        const st = statusStyle(row.status);
                        const Icon = st.icon;
                        return (
                          <tr key={i} className="border-b" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                            <td className="px-5 py-3 text-sm font-mono" style={{ color: "#eef8f6" }}>{row.nim}</td>
                            <td className="px-5 py-3">
                              <span className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full w-fit"
                                style={{ background: st.bg, color: st.color }}>
                                <Icon className="w-3 h-3" />
                                {row.status === "PRESENT" ? "HADIR" : row.status === "PERLU_VERIFIKASI" ? "PERLU VERIFIKASI" : "TIDAK HADIR"}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-center">
                              {row.scan_mandiri ? <CheckCircle2 className="w-4 h-4 mx-auto" style={{ color: "#70d7c7" }} /> : <XCircle className="w-4 h-4 mx-auto" style={{ color: "#4a6370" }} />}
                            </td>
                            <td className="px-5 py-3 text-center">
                              {row.foto_kelas ? <CheckCircle2 className="w-4 h-4 mx-auto" style={{ color: "#70d7c7" }} /> : <XCircle className="w-4 h-4 mx-auto" style={{ color: "#4a6370" }} />}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
