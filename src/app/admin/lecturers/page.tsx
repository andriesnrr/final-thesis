"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, Plus, Trash2, ChevronLeft, Search, LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";

type Dosen = { nim: string; nama: string; role: string };

export default function AdminLecturersPage() {
  const router      = useRouter();
  const currentUser = useAuthGuard(["admin"]);

  const [dosens,   setDosens]   = useState<Dosen[]>([]);
  const [search,   setSearch]   = useState("");
  const [loading,  setLoading]  = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [nim,    setNim]    = useState("");
  const [nama,   setNama]   = useState("");
  const [pass,   setPass]   = useState("");

  const load = async () => {
    const data = await api.listUsers("dosen");
    setDosens(data);
  };

  useEffect(() => { load(); }, []);

  const filtered = dosens.filter(d =>
    d.nim.toLowerCase().includes(search.toLowerCase()) ||
    d.nama.toLowerCase().includes(search.toLowerCase())
  );

  const add = async () => {
    if (!nim || !nama || !pass) { alert("Lengkapi semua field"); return; }
    setLoading(true);
    try {
      await api.registerUser(nim, nama, pass, "dosen");
      setNim(""); setNama(""); setPass(""); setShowForm(false);
      await load();
    } catch (e: unknown) { alert(e instanceof Error ? e.message : "Gagal tambah dosen"); }
    finally { setLoading(false); }
  };

  const del = async (nim: string, nama: string) => {
    if (!confirm(`Hapus dosen ${nama}?`)) return;
    await api.deleteUser(nim);
    await load();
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
          <button onClick={() => router.push("/admin")}
            className="p-2 rounded-lg border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <GraduationCap className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Kelola Dosen</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs" style={{ color: "#6f8791" }}>{currentUser?.nama}</span>
          <button onClick={() => logout(router)} className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1"
            style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
            <LogOut className="w-3 h-3" /> Keluar
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">
        {/* Actions */}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#4a6370" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari NIP atau nama..."
              className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }} />
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2"
            style={{ background: showForm ? "rgba(255,255,255,.07)" : "linear-gradient(135deg,#70d7c7,#1f8f84)", color: showForm ? "#6f8791" : "#07151f" }}>
            <Plus className="w-4 h-4" /> Tambah Dosen
          </button>
        </div>

        {/* Add form */}
        {showForm && (
          <div className="rounded-2xl p-5 border space-y-4" style={{ background: "rgba(112,215,199,.05)", borderColor: "rgba(112,215,199,.15)" }}>
            <p className="text-sm font-bold" style={{ color: "#a3efe2" }}>Tambah Dosen Baru</p>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "NIP / ID Dosen", val: nim, set: setNim, ph: "Contoh: D001" },
                { label: "Nama Lengkap", val: nama, set: setNama, ph: "Nama dosen" },
              ].map(f => (
                <div key={f.label}>
                  <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "#6f8791" }}>{f.label}</label>
                  <input value={f.val} onChange={e => f.set(e.target.value)} placeholder={f.ph}
                    className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                    style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }} />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "#6f8791" }}>Password Awal</label>
              <input value={pass} onChange={e => setPass(e.target.value)} placeholder="Password login dosen"
                type="password" className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }} />
            </div>
            <div className="flex gap-3">
              <button onClick={add} disabled={loading}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm"
                style={{ background: "linear-gradient(135deg,#70d7c7,#1f8f84)", color: "#07151f" }}>
                {loading ? "Menyimpan..." : "Simpan"}
              </button>
              <button onClick={() => setShowForm(false)}
                className="px-5 py-2.5 rounded-xl text-sm border" style={{ borderColor: "rgba(255,255,255,.1)", color: "#6f8791" }}>
                Batal
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: "rgba(255,255,255,.07)" }}>
            <span className="font-bold text-sm" style={{ color: "#eef8f6" }}>Daftar Dosen</span>
            <span className="text-xs px-2 py-1 rounded-full" style={{ background: "rgba(112,215,199,.1)", color: "#70d7c7" }}>
              {filtered.length} dosen
            </span>
          </div>
          {filtered.length === 0
            ? <div className="p-8 text-center text-sm" style={{ color: "#4a6370" }}>Belum ada dosen terdaftar</div>
            : (
              <table className="w-full text-left">
                <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                  <tr>{["No","NIP / ID","Nama Lengkap","Aksi"].map(h => (
                    <th key={h} className="px-5 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {filtered.map((d, i) => (
                    <tr key={d.nim} className="border-b hover:bg-white/[.02]" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                      <td className="px-5 py-3 text-sm" style={{ color: "#4a6370" }}>{i + 1}</td>
                      <td className="px-5 py-3 text-sm font-mono font-bold" style={{ color: "#a3efe2" }}>{d.nim}</td>
                      <td className="px-5 py-3 text-sm" style={{ color: "#eef8f6" }}>{d.nama}</td>
                      <td className="px-5 py-3">
                        <button onClick={() => del(d.nim, d.nama)}
                          className="p-2 rounded-lg border" style={{ borderColor: "rgba(255,142,142,.2)", color: "#ff8e8e" }}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          }
        </div>
      </div>
    </div>
  );
}
