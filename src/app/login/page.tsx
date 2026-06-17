"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ScanFace, Eye, EyeOff, Loader2 } from "lucide-react";
import { api, token, user } from "@/lib/api";
import { useRedirectIfLoggedIn } from "@/lib/auth";

const ROLE_HOME: Record<string, string> = {
  admin: "/admin",
  dosen: "/lecturer",
  mahasiswa: "/student",
};

export default function LoginPage() {
  useRedirectIfLoggedIn();
  const router = useRouter();

  const [nim, setNim]         = useState("");
  const [pass, setPass]       = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!nim || !pass) { setError("NIM dan password wajib diisi"); return; }
    setError(""); setLoading(true);
    try {
      const res = await api.login(nim, pass);
      token.set(res.access_token);
      user.set({ nim, nama: res.nama, role: res.role });
      router.replace(ROLE_HOME[res.role] || "/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{
        background: "linear-gradient(135deg,#07151f 0%,#0b1e2b 50%,#07151f 100%)",
      }}>

      {/* Grid background */}
      <div className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(rgba(112,215,199,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(112,215,199,.04) 1px,transparent 1px)",
          backgroundSize: "34px 34px",
        }} />

      {/* Glow */}
      <div className="fixed top-0 left-1/4 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle,rgba(112,215,199,.12),transparent 70%)" }} />

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="rounded-3xl p-8 border"
          style={{ background: "rgba(255,255,255,.045)", borderColor: "rgba(255,255,255,.09)", backdropFilter: "blur(20px)" }}>

          {/* Brand */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center border"
              style={{ background: "rgba(112,215,199,.1)", borderColor: "rgba(163,239,226,.2)" }}>
              <ScanFace className="w-6 h-6" style={{ color: "#a3efe2" }} />
            </div>
            <div>
              <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "#a3efe2", letterSpacing: "0.15rem" }}>
                NUSANTARA AI
              </p>
              <p className="text-[11px]" style={{ color: "#6f8791" }}>Sistem Presensi Wajah</p>
            </div>
          </div>

          {/* Heading */}
          <h1 className="serif text-2xl font-bold mb-1" style={{ color: "#f4efe5" }}>
            Selamat datang
          </h1>
          <p className="text-sm mb-7" style={{ color: "#6f8791" }}>
            Masuk dengan NIM dan password Anda
          </p>

          {/* Error */}
          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl text-sm border"
              style={{ background: "rgba(255,142,142,.08)", borderColor: "rgba(255,142,142,.2)", color: "#ffb3b3" }}>
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* NIM */}
            <div>
              <label className="block text-xs font-semibold mb-2 uppercase tracking-wider"
                style={{ color: "#6f8791" }}>
                NIM / ID
              </label>
              <input
                id="nim"
                type="text"
                autoComplete="username"
                value={nim}
                onChange={e => setNim(e.target.value)}
                placeholder="Contoh: 3012210001"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
                style={{
                  background: "rgba(255,255,255,.06)",
                  border: "1px solid rgba(255,255,255,.1)",
                  color: "#eef8f6",
                }}
                onFocus={e => (e.target.style.borderColor = "rgba(112,215,199,.5)")}
                onBlur={e  => (e.target.style.borderColor = "rgba(255,255,255,.1)")}
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold mb-2 uppercase tracking-wider"
                style={{ color: "#6f8791" }}>
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  value={pass}
                  onChange={e => setPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 pr-11 rounded-xl text-sm outline-none transition-all"
                  style={{
                    background: "rgba(255,255,255,.06)",
                    border: "1px solid rgba(255,255,255,.1)",
                    color: "#eef8f6",
                  }}
                  onFocus={e => (e.target.style.borderColor = "rgba(112,215,199,.5)")}
                  onBlur={e  => (e.target.style.borderColor = "rgba(255,255,255,.1)")}
                />
                <button type="button" tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  onClick={() => setShowPass(!showPass)}>
                  {showPass
                    ? <EyeOff className="w-4 h-4" style={{ color: "#6f8791" }} />
                    : <Eye    className="w-4 h-4" style={{ color: "#6f8791" }} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              id="login-btn"
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all mt-2"
              style={{
                background: loading ? "rgba(112,215,199,.3)" : "linear-gradient(135deg,#70d7c7,#1f8f84)",
                color: loading ? "#6f8791" : "#07151f",
                cursor: loading ? "not-allowed" : "pointer",
                boxShadow: loading ? "none" : "0 0 24px rgba(112,215,199,.3)",
              }}>
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? "Memverifikasi..." : "Masuk"}
            </button>
          </form>

          {/* Footer note */}
          <p className="mt-6 text-center text-xs" style={{ color: "#4a6370" }}>
            Belum punya akun? Hubungi administrator.
          </p>
        </div>

        {/* Bottom tag */}
        <p className="text-center mt-5 text-[11px]" style={{ color: "#2d4a55" }}>
          Universitas Internasional Semen Indonesia · Face Recognition Attendance
        </p>
      </div>
    </div>
  );
}
