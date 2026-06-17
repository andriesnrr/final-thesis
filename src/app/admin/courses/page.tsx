"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Plus, Trash2, ChevronLeft, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuthGuard } from "@/lib/auth";

type Matkul = { id: string; kode: string; nama: string; sks: number; semester: number; nim_dosen: string | null };

export default function AdminCoursesPage() {
  const router      = useRouter();
  const currentUser = useAuthGuard(["admin"]);

  const [courses,  setCourses]  = useState<Matkul[]>([]);
  const [search,   setSearch]   = useState("");
  const [loading,  setLoading]  = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [kode,     setKode]     = useState("");
  const [nama,     setNama]     = useState("");
  const [sks,      setSks]      = useState(3);
  const [semester, setSemester] = useState(1);
  const [nimDosen, setNimDosen] = useState("");

  const load = async () => { const d = await api.listMatkul(); setCourses(d); };
  useEffect(() => { load(); }, []);

  const filtered = courses.filter(c =>
    c.kode.toLowerCase().includes(search.toLowerCase()) ||
    c.nama.toLowerCase().includes(search.toLowerCase())
  );

  const add = async () => {
    if (!kode || !nama) { alert("Kode dan nama wajib diisi"); return; }
    setLoading(true);
    try {
      await api.createMatkul(kode, nama, sks, semester, nimDosen || undefined);
      setKode(""); setNama(""); setSks(3); setSemester(1); setNimDosen(""); setShowForm(false);
      await load();
    } catch (e: unknown) { alert(e instanceof Error ? e.message : "Gagal tambah matkul"); }
    finally { setLoading(false); }
  };

  const del = async (kode: string, nama: string) => {
    if (!confirm(`Hapus ${nama}?`)) return;
    await api.deleteMatkul(kode);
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
          <BookOpen className="w-5 h-5" style={{ color: "#70d7c7" }} />
          <span className="font-bold text-sm tracking-wider uppercase" style={{ color: "#a3efe2" }}>Kelola Mata Kuliah</span>
        </div>
        <span className="text-xs" style={{ color: "#6f8791" }}>{currentUser?.nama}</span>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#4a6370" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari kode atau nama..."
              className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }} />
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2"
            style={{ background: showForm ? "rgba(255,255,255,.07)" : "linear-gradient(135deg,#70d7c7,#1f8f84)", color: showForm ? "#6f8791" : "#07151f" }}>
            <Plus className="w-4 h-4" /> Tambah Matkul
          </button>
        </div>

        {showForm && (
          <div className="rounded-2xl p-5 border space-y-4" style={{ background: "rgba(112,215,199,.05)", borderColor: "rgba(112,215,199,.15)" }}>
            <p className="text-sm font-bold" style={{ color: "#a3efe2" }}>Tambah Mata Kuliah</p>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Kode Matkul", val: kode, set: setKode, ph: "Contoh: IF301" },
                { label: "Nama Mata Kuliah", val: nama, set: setNama, ph: "Contoh: Computer Vision" },
              ].map(f => (
                <div key={f.label}>
                  <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "#6f8791" }}>{f.label}</label>
                  <input value={f.val} onChange={e => f.set(e.target.value)} placeholder={f.ph}
                    className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                    style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }} />
                </div>
              ))}
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "#6f8791" }}>SKS</label>
                <select value={sks} onChange={e => setSks(parseInt(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }}>
                  {[1,2,3,4,5,6].map(n => <option key={n} value={n} style={{ background: "#0b1e2b" }}>{n} SKS</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "#6f8791" }}>Semester</label>
                <select value={semester} onChange={e => setSemester(parseInt(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }}>
                  {[1,2,3,4,5,6,7,8].map(n => <option key={n} value={n} style={{ background: "#0b1e2b" }}>Semester {n}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "#6f8791" }}>NIP Dosen (opsional)</label>
                <input value={nimDosen} onChange={e => setNimDosen(e.target.value)} placeholder="NIP dosen pengampu"
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", color: "#eef8f6" }} />
              </div>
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

        <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,.04)", borderColor: "rgba(255,255,255,.09)" }}>
          <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: "rgba(255,255,255,.07)" }}>
            <span className="font-bold text-sm" style={{ color: "#eef8f6" }}>Daftar Mata Kuliah</span>
            <span className="text-xs px-2 py-1 rounded-full" style={{ background: "rgba(112,215,199,.1)", color: "#70d7c7" }}>
              {filtered.length} matkul
            </span>
          </div>
          {filtered.length === 0
            ? <div className="p-8 text-center text-sm" style={{ color: "#4a6370" }}>Belum ada mata kuliah. Tambah menggunakan tombol di atas.</div>
            : (
              <table className="w-full text-left">
                <thead className="border-b" style={{ borderColor: "rgba(255,255,255,.07)" }}>
                  <tr>{["Kode","Nama","SKS","Semester","Dosen","Aksi"].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "#4a6370" }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr key={c.kode} className="border-b hover:bg-white/[.02]" style={{ borderColor: "rgba(255,255,255,.05)" }}>
                      <td className="px-4 py-3 text-sm font-mono font-bold" style={{ color: "#a3efe2" }}>{c.kode}</td>
                      <td className="px-4 py-3 text-sm" style={{ color: "#eef8f6" }}>{c.nama}</td>
                      <td className="px-4 py-3 text-sm" style={{ color: "#6f8791" }}>{c.sks}</td>
                      <td className="px-4 py-3 text-sm" style={{ color: "#6f8791" }}>{c.semester}</td>
                      <td className="px-4 py-3 text-xs font-mono" style={{ color: "#4a6370" }}>{c.nim_dosen || "—"}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => del(c.kode, c.nama)}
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
