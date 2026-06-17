// ─── API Base URL ─────────────────────────────────────────────────────────────
const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ─── Auth token helpers ───────────────────────────────────────────────────────
export const token = {
  get: () => (typeof window !== "undefined" ? localStorage.getItem("jwt") : null),
  set: (t: string) => localStorage.setItem("jwt", t),
  clear: () => { localStorage.removeItem("jwt"); localStorage.removeItem("user"); },
};

export const user = {
  get: (): { nim: string; nama: string; role: string } | null => {
    if (typeof window === "undefined") return null;
    const s = localStorage.getItem("user");
    return s ? JSON.parse(s) : null;
  },
  set: (u: { nim: string; nama: string; role: string }) =>
    localStorage.setItem("user", JSON.stringify(u)),
};

// ─── Fetch wrapper ────────────────────────────────────────────────────────────
async function req<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const jwt = token.get();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (jwt) headers["Authorization"] = `Bearer ${jwt}`;
  if (!(options.body instanceof FormData) && !(options.body instanceof URLSearchParams)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request gagal");
  }
  return res.json();
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const api = {
  login: (nim: string, password: string) => {
    const body = new URLSearchParams({ username: nim, password });
    return req<{ access_token: string; role: string; nama: string }>(
      "/api/auth/login",
      { method: "POST", body, headers: {} }
    );
  },
  register: (nim: string, nama: string, password: string, role = "mahasiswa") =>
    req("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ nim, nama, password, role }),
    }),

  // Enrollment
  enrollFace: (file: Blob) => {
    const fd = new FormData();
    fd.append("file", file, "face.jpg");
    return req<{ total_photos: number; message: string }>("/api/enroll/", {
      method: "POST", body: fd,
    });
  },
  enrollStatus: () => req<{ total_photos: number; ready: boolean }>("/api/enroll/status"),
  enrollReset: () => req("/api/enroll/reset", { method: "DELETE" }),

  // Recognize
  recognizeStudent: (file: Blob, sessionId: string) => {
    const fd = new FormData();
    fd.append("file", file, "face.jpg");
    return req<{ status: string; nim?: string; confidence?: number; pesan?: string }>(
      `/api/recognize/student?session_id=${sessionId}`,
      { method: "POST", body: fd }
    );
  },
  recognizeLecturer: (file: Blob, sessionId: string) => {
    const fd = new FormData();
    fd.append("file", file, "face.jpg");
    return req<{ total_wajah_terdeteksi: number; total_hadir_baru: number; detail: unknown[] }>(
      `/api/recognize/lecturer?session_id=${sessionId}`,
      { method: "POST", body: fd }
    );
  },

  // Sessions
  createSession: (mata_kuliah: string, ruangan: string, kode_presensi: string) =>
    req<{ session_id: string; kode_presensi: string }>("/api/attendance/session", {
      method: "POST",
      body: JSON.stringify({ mata_kuliah, ruangan, kode_presensi }),
    }),
  closeSession: (id: string) =>
    req(`/api/attendance/session/${id}/close`, { method: "PATCH" }),
  getSession: (id: string) =>
    req<{ total: number; data: unknown[] }>(`/api/attendance/session/${id}`),
  getVerification: (id: string) =>
    req<{
      session_id: string;
      summary: { total: number; present: number; perlu_verifikasi: number; tidak_hadir: number };
      data: { nim: string; status: string; scan_mandiri: boolean; foto_kelas: boolean; confidence_scan: number | null; confidence_foto: number | null; timestamp: string }[];
    }>(`/api/attendance/session/${id}/verification`),
  getStudentAttendance: (nim: string) =>
    req<{ total_sesi: number; hadir: number; persentase: number; data: unknown[] }>(
      `/api/attendance/student/${nim}`
    ),

  // Reports
  getSummary: () =>
    req<{ total_students: number; total_lecturers: number; total_sessions: number; total_attendance: number }>(
      "/api/report/summary"
    ),
  exportCsv: (sessionId: string) =>
    `${BASE}/api/report/session/${sessionId}/csv`,

  // Health
  health: () => req<{ status: string; threshold: number }>("/health"),

  // Admin config
  getConfig: () => req<{ threshold: number; model_loaded: boolean }>("/api/admin/config/"),
  updateThreshold: (threshold: number) =>
    req<{ message: string; threshold: number }>("/api/admin/config/threshold", {
      method: "PATCH",
      body: JSON.stringify({ threshold }),
    }),

  // Mata kuliah
  listMatkul: () => req<{ id: string; kode: string; nama: string; sks: number; semester: number; nim_dosen: string | null }[]>("/api/matkul/"),
  createMatkul: (kode: string, nama: string, sks: number, semester: number, nim_dosen?: string) =>
    req("/api/matkul/", { method: "POST", body: JSON.stringify({ kode, nama, sks, semester, nim_dosen }) }),
  deleteMatkul: (kode: string) =>
    req(`/api/matkul/${kode}`, { method: "DELETE" }),

  // Users by role
  listUsers: (role?: string) =>
    req<{ nim: string; nama: string; role: string }[]>(`/api/auth/users${role ? `?role=${role}` : ""}`),
  deleteUser: (nim: string) =>
    req(`/api/auth/users/${nim}`, { method: "DELETE" }),
  registerUser: (nim: string, nama: string, password: string, role: string) =>
    req("/api/auth/register", { method: "POST", body: JSON.stringify({ nim, nama, password, role }) }),
};
