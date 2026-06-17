"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users, Plus, Search, Trash2, CheckCircle2,
  XCircle, LogOut, ChevronLeft, Loader2, RefreshCw
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

type Student = {
  nim: string; nama: string; role: string;
  created_at: string; enrolled?: boolean; total_photos?: number;
};

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function fetchStudents(token: string): Promise<Student[]> {
  const res = await fetch(`${BASE}/api/auth/users?role=mahasiswa`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  return res.json();
}

async function deleteUser(nim: string, token: string) {
  await fetch(`${BASE}/api/auth/users/${nim}`, {
    method: "DELETE", headers: { Authorization: `Bearer ${token}` },
  });
}

export default function AdminStudentsPage() {
  const router = useRouter();
  useAuthGuard(["admin"]);

  const [students, setStudents] = useState<Student[]>([]);
  const [search,   setSearch]   = useState("");
  const [loading,  setLoading]  = useState(true);
  const [adding,   setAdding]   = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Add form state
  const [fNim,   setFNim]   = useState("");
  const [fNama,  setFNama]  = useState("");
  const [fPass,  setFPass]  = useState("");
  const [fRole,  setFRole]  = useState<"mahasiswa"|"dosen">("mahasiswa");
  const [fError, setFError] = useState("");

  const token = typeof window !== "undefined" ? localStorage.getItem("jwt") || "" : "";

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchStudents(token);
      setStudents(data);
    } catch { setStudents([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const filtered = students.filter(s =>
    s.nim.toLowerCase().includes(search.toLowerCase()) ||
    s.nama.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fNim || !fNama || !fPass) { setFError("Semua field wajib diisi"); return; }
    setAdding(true); setFError("");
    try {
      await api.register(fNim, fNama, fPass, fRole);
      setFNim(""); setFNama(""); setFPass(""); setShowForm(false);
      await load();
    } catch (e: unknown) {
      setFError(e instanceof Error ? e.message : "Gagal menambah user");
    } finally { setAdding(false); }
  };

  const handleDelete = async (nim: string, nama: string) => {
    if (!confirm(`Hapus akun ${nama} (${nim})?`)) return;
    await deleteUser(nim, token);
    await load();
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
          <button onClick={() => router.push("/admin")} style={{ color: "#6f8791" }}>
            <ChevronLeft className="w-5 h-5" />
          </button>
          <Users className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>
            Manajemen Pengguna
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="p-2 rounded-lg border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={() => logout(router)} className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1"
            style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <LogOut className="w-3 h-3" /> Keluar
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#4a6370" }} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Cari NIM atau nama..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.09)", color: "#eef8f6" }} />
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold"
            style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
            <Plus className="w-4 h-4" /> Tambah User
          </button>
        </div>

        {/* Add form */}
        {showForm && (
          <form onSubmit={handleAdd} className="rounded-2xl p-6 border mb-5 space-y-4"
            style={{ background: "rgba(112,215,199,.04)", borderColor: "rgba(112,215,199,.15)" }}>
            <h3 className="font-bold text-sm" style={{ color: "#a3efe2" }}>Tambah User Baru</h3>
            {fError && (
              <p className="text-xs px-3 py-2 rounded-lg" style={{ background: "rgba(255,142,142,.1)", color: "#ffb3b3" }}>{fError}</p>
            )}
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { label: "NIM / ID", val: fNim, set: setFNim, ph: "3012210001" },
                { label: "Nama Lengkap", val: fNama, set: setFNama, ph: "Nama Mahasiswa" },
                { label: "Password", val: fPass, set: setFPass, ph: "Min 8 karakter", type: "password" },
              ].map(f => (
                <div key={f.label}>
                  <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "#6f8791" }}>{f.label}</label>
                  <input value={f.val} onChange={e => f.set(e.target.value)}
                    placeholder={f.ph} type={f.type || "text"}
                    className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                    style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }} />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "#6f8791" }}>Role</label>
                <select value={fRole} onChange={e => setFRole(e.target.value as "mahasiswa"|"dosen")}
                  className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }}>
                  <option value="mahasiswa">Mahasiswa</option>
                  <option value="dosen">Dosen</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={adding}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
                {adding && <Loader2 className="w-4 h-4 animate-spin" />}
                {adding ? "Menyimpan..." : "Simpan"}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="px-5 py-2.5 rounded-xl text-sm border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
                Batal
              </button>
            </div>
          </form>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: "Total User", value: students.length },
            { label: "Mahasiswa", value: students.filter(s => s.role === "mahasiswa").length },
            { label: "Dosen / Admin", value: students.filter(s => s.role !== "mahasiswa").length },
          ].map(s => (
            <div key={s.label} className="rounded-xl p-4 text-center border"
              style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.08)" }}>
              <p className="text-2xl font-bold" style={{ color: "#f4efe5" }}>{s.value}</p>
              <p className="text-xs mt-0.5" style={{ color: "#6f8791" }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="rounded-2xl border overflow-hidden"
          style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="p-5 border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
            <h2 className="font-bold text-sm" style={{ color: "#eef8f6" }}>
              Daftar Pengguna
              <span className="ml-2 text-xs font-normal" style={{ color: "#4a6370" }}>
                ({filtered.length} ditampilkan)
              </span>
            </h2>
          </div>

          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2" style={{ color: "#4a6370" }}>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm">Memuat data...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm" style={{ color: "#4a6370" }}>
              {search ? "Tidak ada hasil pencarian" : "Belum ada pengguna terdaftar"}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left" style={{ minWidth: 560 }}>
                <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                  <tr>
                    {["NIM","Nama","Role","Enrollment","Terdaftar","Aksi"].map(h => (
                      <th key={h} className="px-5 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(s => (
                    <tr key={s.nim} className="border-b transition-colors"
                      style={{ borderColor: "rgba(255,255,255,.05)" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,.03)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "")}>
                      <td className="px-5 py-3 text-sm font-mono font-bold" style={{ color: "#a3efe2" }}>{s.nim}</td>
                      <td className="px-5 py-3 text-sm" style={{ color: "#eef8f6" }}>{s.nama}</td>
                      <td className="px-5 py-3">
                        <span className="text-[10px] font-bold px-2 py-1 rounded-full uppercase"
                          style={{
                            background: s.role === "admin" ? "rgba(246,193,119,.1)" : s.role === "dosen" ? "rgba(107,182,255,.1)" : "rgba(112,215,199,.1)",
                            color:      s.role === "admin" ? "#f6c177"              : s.role === "dosen" ? "#9fd3ff"             : "#70d7c7",
                          }}>
                          {s.role}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {s.enrolled
                          ? <CheckCircle2 className="w-4 h-4" style={{ color: "#70d7c7" }} />
                          : <XCircle      className="w-4 h-4" style={{ color: "#4a6370" }} />}
                      </td>
                      <td className="px-5 py-3 text-xs" style={{ color: "#4a6370" }}>
                        {s.created_at ? new Date(s.created_at).toLocaleDateString("id-ID") : "—"}
                      </td>
                      <td className="px-5 py-3">
                        <button onClick={() => handleDelete(s.nim, s.nama)}
                          className="p-1.5 rounded-lg border transition-colors"
                          style={{ borderColor: "rgba(255,142,142,.2)", color: "#ff8e8e" }}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
