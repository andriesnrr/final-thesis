"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthGuard, logout } from "@/lib/auth";
import {
  ScanFace, LayoutDashboard, Users, Presentation, BookOpen,
  School, BrainCircuit, BarChart3, Settings, LogOut,
  Search, Languages, ChevronDown, Sun, Moon, Bell,
  CalendarDays, Activity, MoreHorizontal,
} from "lucide-react";

// ─── Translations ─────────────────────────────────────────────────────────────
const tx = {
  en: {
    brandTitle: "NUSANTARA AI", brandSub: "Attendance Console",
    navDashboard: "Dashboard", navStudents: "Students", navLecturers: "Lecturers",
    navCourses: "Courses", navClasses: "Classes", navModels: "Face Models",
    navReports: "Reports", navSettings: "Settings", navLogout: "Logout",
    sysLabel: "SYSTEM STATUS", sysTitle: "All services online",
    sysCopy: "Recognition engine and attendance sync are operating normally.",
    eyebrow: "ADMIN CONTROL CENTER", heading: "Good morning, Arif.",
    subheading: "Here is today's operational overview for campus attendance intelligence.",
    overviewTitle: "Dashboard Overview",
    overviewCopy: "Live campus metrics for attendance, recognition, and platform activity.",
    stat1Label: "Total Students", stat1Copy: "214 active this morning",
    stat2Label: "Total Lecturers", stat2Copy: "36 teaching today",
    stat3Label: "Total Courses", stat3Copy: "18 courses in progress",
    stat4Label: "Attendance Sessions", stat4Copy: "42 sessions today",
    attendanceTitle: "Attendance Trend",
    attendanceCopy: "Verified attendance performance across the current week.",
    legendPresent: "Present", legendAbsent: "Absent",
    accuracyTitle: "Recognition Accuracy",
    accuracyCopy: "Average across live verification sessions.",
    accuracyBadge: "Excellent", accuracyLabel: "Recognition success rate",
    systemTitle: "System Activity",
    systemCopy: "Realtime platform requests and verifications.",
    systemMeta1: "Peak load 10:30", systemMeta2: "1.8k requests",
    activitiesTitle: "Recent Activities",
    activitiesCopy: "Latest operational events from the attendance ecosystem.",
    activitiesBtn: "View all activity",
    thUser: "User", thActivity: "Activity", thTime: "Timestamp",
    role1: "Student • Informatics", role2: "Administrator",
    role3: "Lecturer • Data Science", role4: "Administrator",
    badge1: "Attendance verified", badge2: "Face model updated",
    badge3: "Session created", badge4: "Report exported",
    notifTitle: "Notifications",
    notif1: "Computer Vision class reached 98.9% recognition accuracy.",
    notif2: "2 face model reviews are pending administrator approval.",
    profileOverview: "Profile overview", profileSettings: "Account settings",
    profileSignout: "Sign out",
    rangeWeek: "Last 7 days", rangeMonth: "Last 30 days",
    rangeSemester: "This semester", rangeCurrent: "This week",
    searchPlaceholder: "Search activity...",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  },
  id: {
    brandTitle: "NUSANTARA AI", brandSub: "Konsol Kehadiran",
    navDashboard: "Dasbor", navStudents: "Mahasiswa", navLecturers: "Dosen",
    navCourses: "Mata Kuliah", navClasses: "Kelas", navModels: "Model Wajah",
    navReports: "Laporan", navSettings: "Pengaturan", navLogout: "Keluar",
    sysLabel: "STATUS SISTEM", sysTitle: "Semua layanan aktif",
    sysCopy: "Mesin pengenalan dan sinkronisasi absensi berjalan normal.",
    eyebrow: "PUSAT KONTROL ADMIN", heading: "Selamat pagi, Arif.",
    subheading: "Berikut ringkasan operasional hari ini untuk intelijen absensi kampus.",
    overviewTitle: "Ringkasan Dasbor",
    overviewCopy: "Metrik kampus langsung untuk absensi, pengenalan, dan aktivitas platform.",
    stat1Label: "Total Mahasiswa", stat1Copy: "214 aktif pagi ini",
    stat2Label: "Total Dosen", stat2Copy: "36 mengajar hari ini",
    stat3Label: "Total Mata Kuliah", stat3Copy: "18 mata kuliah berlangsung",
    stat4Label: "Sesi Absensi", stat4Copy: "42 sesi hari ini",
    attendanceTitle: "Tren Absensi",
    attendanceCopy: "Kinerja absensi terverifikasi sepanjang minggu ini.",
    legendPresent: "Hadir", legendAbsent: "Tidak Hadir",
    accuracyTitle: "Akurasi Pengenalan",
    accuracyCopy: "Rata-rata dari sesi verifikasi langsung.",
    accuracyBadge: "Sangat Baik", accuracyLabel: "Tingkat keberhasilan pengenalan",
    systemTitle: "Aktivitas Sistem",
    systemCopy: "Permintaan dan verifikasi platform secara realtime.",
    systemMeta1: "Beban puncak 10:30", systemMeta2: "1,8 rb permintaan",
    activitiesTitle: "Aktivitas Terbaru",
    activitiesCopy: "Peristiwa operasional terbaru dari ekosistem absensi.",
    activitiesBtn: "Lihat semua aktivitas",
    thUser: "Pengguna", thActivity: "Aktivitas", thTime: "Waktu",
    role1: "Mahasiswa • Informatika", role2: "Administrator",
    role3: "Dosen • Sains Data", role4: "Administrator",
    badge1: "Absensi terverifikasi", badge2: "Model wajah diperbarui",
    badge3: "Sesi dibuat", badge4: "Laporan diekspor",
    notifTitle: "Notifikasi",
    notif1: "Kelas Computer Vision mencapai akurasi pengenalan 98,9%.",
    notif2: "2 tinjauan model wajah menunggu persetujuan administrator.",
    profileOverview: "Ringkasan profil", profileSettings: "Pengaturan akun",
    profileSignout: "Keluar",
    rangeWeek: "7 hari terakhir", rangeMonth: "30 hari terakhir",
    rangeSemester: "Semester ini", rangeCurrent: "Minggu ini",
    searchPlaceholder: "Cari aktivitas...",
    days: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
  },
} as const;

type Lang = keyof typeof tx;
type NavKey = "dashboard" | "students" | "lecturers" | "courses" | "classes" | "models" | "reports" | "settings";

const ACTIVITIES = [
  { initials: "SR", color: "rgba(163,239,226,.12)", border: "rgba(163,239,226,.2)", textColor: "#a3efe2",
    name: "Siti Rahma", roleKey: "role1" as const, badgeKey: "badge1" as const,
    badgeBg: "rgba(112,215,199,.1)", badgeColor: "#9fe8dc", time: "08:42 AM",
    search: "siti rahma attendance verified absensi" },
  { initials: "AP", color: "rgba(107,182,255,.1)", border: "rgba(147,210,255,.2)", textColor: "#9fd3ff",
    name: "Aditya Putra", roleKey: "role2" as const, badgeKey: "badge2" as const,
    badgeBg: "rgba(107,182,255,.1)", badgeColor: "#9fd3ff", time: "08:17 AM",
    search: "aditya putra face model updated model wajah" },
  { initials: "NH", color: "rgba(246,193,119,.1)", border: "rgba(246,193,119,.2)", textColor: "#ffd99a",
    name: "Nabila Hasan", roleKey: "role3" as const, badgeKey: "badge3" as const,
    badgeBg: "rgba(246,193,119,.1)", badgeColor: "#ffd99a", time: "07:58 AM",
    search: "nabila hasan session created sesi dibuat" },
  { initials: "BS", color: "rgba(255,142,142,.1)", border: "rgba(255,142,142,.2)", textColor: "#ffc0c0",
    name: "Bima Santoso", roleKey: "role4" as const, badgeKey: "badge4" as const,
    badgeBg: "rgba(255,142,142,.1)", badgeColor: "#ffc0c0", time: "07:41 AM",
    search: "bima santoso report exported laporan diekspor" },
];

const NAV_ITEMS: { key: NavKey; labelKey: keyof typeof tx.en; Icon: React.ElementType }[] = [
  { key: "dashboard",  labelKey: "navDashboard",  Icon: LayoutDashboard },
  { key: "students",   labelKey: "navStudents",   Icon: Users },
  { key: "lecturers",  labelKey: "navLecturers",  Icon: Presentation },
  { key: "courses",    labelKey: "navCourses",    Icon: BookOpen },
  { key: "classes",    labelKey: "navClasses",    Icon: School },
  { key: "models",     labelKey: "navModels",     Icon: BrainCircuit },
  { key: "reports",    labelKey: "navReports",    Icon: BarChart3 },
  { key: "settings",   labelKey: "navSettings",   Icon: Settings },
];

// ─── Dropdown Hook ────────────────────────────────────────────────────────────
function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  return { open, setOpen, ref };
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const router    = useRouter();
  const currentUser = useAuthGuard(["admin"]);

  const [lang, setLang] = useState<Lang>("id");
  const [dark, setDark] = useState(true);
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<"rangeCurrent" | "rangeWeek" | "rangeMonth" | "rangeSemester">("rangeCurrent");

  // Real stats from API
  const [stats, setStats] = useState({ total_students: 0, total_lecturers: 0, total_sessions: 0, total_attendance: 0 });
  const [statsLoading, setStatsLoading] = useState(true);

  const langDD    = useDropdown();
  const notifDD   = useDropdown();
  const profileDD = useDropdown();
  const rangeDD   = useDropdown();

  const t = tx[lang];

  // Load prefs
  useEffect(() => {
    const l = (localStorage.getItem("dash-lang") as Lang) || "id";
    const th = localStorage.getItem("dash-theme") || "dark";
    setLang(l);
    setDark(th === "dark");
  }, []);

  // Load real stats
  useEffect(() => {
    api.getSummary()
      .then(s => setStats(s))
      .catch(() => {})
      .finally(() => setStatsLoading(false));
  }, []);

  function switchLang(l: Lang) {
    setLang(l); langDD.setOpen(false);
    localStorage.setItem("dash-lang", l);
  }
  function toggleTheme() {
    const next = !dark; setDark(next);
    localStorage.setItem("dash-theme", next ? "dark" : "light");
  }

  const filtered = ACTIVITIES.filter(a =>
    !search || a.search.toLowerCase().includes(search.toLowerCase()) ||
    a.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`dash-shell${dark ? "" : " dash-light"}`}>

      {/* ── Sidebar ── */}
      <aside className="dash-sidebar px-4 py-5">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2 pb-7">
          <div className="w-11 h-11 rounded-full flex items-center justify-center border"
            style={{ background: "rgba(112,215,199,.1)", borderColor: "rgba(163,239,226,.25)" }}>
            <ScanFace className="w-5 h-5" style={{ color: "#a3efe2" }} />
          </div>
          <div>
            <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "#ecfbf7", letterSpacing: "0.12rem" }}>
              {t.brandTitle}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "#8fa6af" }}>{t.brandSub}</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="space-y-1">
          {NAV_ITEMS.map(({ key, labelKey, Icon }) => {
            const href: Record<NavKey, string> = {
              dashboard: "/admin",
              students:  "/admin/students",
              lecturers: "/admin/lecturers",
              courses:   "/admin/courses",
              classes:   "/lecturer",
              models:    "/model",
              reports:   "/laporan",
              settings:  "/admin/config",
            };
            return (
              <button key={key} type="button"
                className={`d-nav-item${activeNav === key ? " active" : ""}`}
                onClick={() => { setActiveNav(key); if (href[key] !== "/admin") router.push(href[key]); }}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="d-nav-label text-sm font-medium">{t[labelKey]}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="dash-footer-nav mt-auto pt-6">
          <button type="button" className="d-nav-item" onClick={() => logout(router)}>
            <LogOut className="w-4 h-4 flex-shrink-0" />
            <span className="d-nav-label text-sm font-medium">{t.navLogout}</span>
          </button>

          {/* System status card */}
          <div className="mt-5 rounded-2xl p-4 border" style={{ background: "rgba(255,255,255,.035)", borderColor: "rgba(255,255,255,.1)" }}>
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#8fa6af", letterSpacing: "0.14rem" }}>
                {t.sysLabel}
              </p>
              <span className="w-2 h-2 rounded-full" style={{ background: "#6ee7b7", boxShadow: "0 0 0 5px rgba(110,231,183,.12)" }} />
            </div>
            <p className="mt-3 font-bold text-sm" style={{ color: "#eef8f6" }}>{t.sysTitle}</p>
            <p className="mt-1 text-xs leading-5" style={{ color: "#8fa6af" }}>{t.sysCopy}</p>
          </div>
        </div>
      </aside>

      {/* ── Main area ── */}
      <main className="min-w-0 flex-1 px-6 lg:px-7 py-6 pb-10">

        {/* Top header */}
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-7">
          <div>
            <p className="text-[11px] uppercase tracking-widest font-bold" style={{ color: "#9edfd4", letterSpacing: "0.18rem" }}>
              {t.eyebrow}
            </p>
            <h1 className="serif mt-2 leading-tight" style={{ color: "#f4efe5", fontSize: 34, fontWeight: 700 }}>
              {t.heading}
            </h1>
            <p className="mt-2 text-sm" style={{ color: "#9fb3bd" }}>{t.subheading}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <label className="relative block">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#6f8791" }} />
              <input
                className="d-search w-[220px] text-sm pl-9 pr-3 py-2.5"
                placeholder={t.searchPlaceholder}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </label>

            {/* Language dropdown */}
            <div className="relative" ref={langDD.ref}>
              <button className="d-util-btn h-10 px-3 flex items-center gap-2"
                onClick={() => langDD.setOpen(!langDD.open)}>
                <Languages className="w-4 h-4" style={{ color: "#9fb3bd" }} />
                <span className="text-sm font-semibold" style={{ color: "#dceaeb" }}>{lang.toUpperCase()}</span>
                <ChevronDown className="w-4 h-4" style={{ color: "#6f8791" }} />
              </button>
              {langDD.open && (
                <div className="d-menu">
                  {(["en", "id"] as Lang[]).map(l => (
                    <button key={l} className="d-menu-item" onClick={() => switchLang(l)}>
                      {l === "en" ? "English" : "Bahasa Indonesia"}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button className="d-util-btn w-10 h-10 flex items-center justify-center" onClick={toggleTheme} aria-label="Toggle theme">
              {dark
                ? <Moon className="w-4 h-4" style={{ color: "#9fb3bd" }} />
                : <Sun className="w-4 h-4" style={{ color: "#9fb3bd" }} />
              }
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifDD.ref}>
              <button className="d-util-btn w-10 h-10 flex items-center justify-center relative"
                onClick={() => notifDD.setOpen(!notifDD.open)}>
                <Bell className="w-4 h-4" style={{ color: "#9fb3bd" }} />
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full" style={{ background: "#6ee7b7" }} />
              </button>
              {notifDD.open && (
                <div className="d-menu" style={{ minWidth: 260 }}>
                  <p className="text-sm font-bold px-1 mb-3" style={{ color: "#eef8f6" }}>{t.notifTitle}</p>
                  <div className="space-y-3">
                    {[t.notif1, t.notif2].map((n, i) => (
                      <div key={i} className="flex gap-3">
                        <span className="mt-1 w-2 h-2 rounded-full flex-shrink-0"
                          style={{ background: i === 0 ? "#6ee7b7" : "#fcd34d" }} />
                        <p className="text-xs leading-5" style={{ color: "#aebfc5" }}>{n}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative" ref={profileDD.ref}>
              <button className="d-util-btn flex items-center gap-3 px-2.5 py-1.5"
                onClick={() => profileDD.setOpen(!profileDD.open)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="https://images.pexels.com/photos/9301461/pexels-photo-9301461.jpeg?auto=compress&cs=tinysrgb&w=100"
                  alt="Admin avatar" className="w-8 h-8 rounded-lg object-cover" />
                <span className="text-left hidden sm:block">
                  <span className="block text-xs font-bold" style={{ color: "#f0f8f6" }}>Arif Pratama</span>
                  <span className="block text-[10px]" style={{ color: "#8fa6af" }}>System Admin</span>
                </span>
                <ChevronDown className="w-4 h-4" style={{ color: "#6f8791" }} />
              </button>
              {profileDD.open && (
                <div className="d-menu">
                  <button className="d-menu-item">{t.profileOverview}</button>
                  <button className="d-menu-item">{t.profileSettings}</button>
                  <button className="d-menu-item" style={{ color: "#ffc0c0" }}>{t.profileSignout}</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Overview header row */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-bold" style={{ color: "#edf8f6" }}>{t.overviewTitle}</h2>
            <p className="text-sm mt-1" style={{ color: "#8fa6af" }}>{t.overviewCopy}</p>
          </div>
          <div className="relative" ref={rangeDD.ref}>
            <button className="d-util-btn inline-flex items-center gap-2 px-3 py-2 text-sm"
              onClick={() => rangeDD.setOpen(!rangeDD.open)}>
              <CalendarDays className="w-4 h-4" style={{ color: "#a3efe2" }} />
              <span className="font-medium" style={{ color: "#dceaeb" }}>{t[range]}</span>
              <ChevronDown className="w-4 h-4" style={{ color: "#6f8791" }} />
            </button>
            {rangeDD.open && (
              <div className="d-menu">
                {(["rangeWeek", "rangeMonth", "rangeSemester"] as const).map(r => (
                  <button key={r} className="d-menu-item" onClick={() => { setRange(r); rangeDD.setOpen(false); }}>
                    {t[r]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── Stat cards ── */}
        <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
          {[
            { Icon: Users,        value: statsLoading ? "…" : stats.total_students.toString(),   trend: "Live", label: t.stat1Label, copy: t.stat1Copy },
            { Icon: Presentation, value: statsLoading ? "…" : stats.total_lecturers.toString(),  trend: "Live", label: t.stat2Label, copy: t.stat2Copy },
            { Icon: BookOpen,     value: statsLoading ? "…" : stats.total_sessions.toString(),   trend: "Live", label: t.stat3Label, copy: t.stat3Copy },
            { Icon: ScanFace,     value: statsLoading ? "…" : stats.total_attendance.toString(), trend: "Live", label: t.stat4Label, copy: t.stat4Copy },
          ].map((s) => (
            <article key={s.label} className="d-stat-card">
              <div className="flex items-start justify-between">
                <div className="d-icon-wrap"><s.Icon className="w-4 h-4" /></div>
                <p className="text-xs font-bold" style={{ color: "#8fe0c0" }}>{s.trend}</p>
              </div>
              <p className="mt-5 text-2xl font-bold" style={{ color: "#f4efe5", fontSize: 26 }}>{s.value}</p>
              <p className="mt-1 text-sm font-medium" style={{ color: "#d7e5e3" }}>{s.label}</p>
              <p className="mt-4 text-xs" style={{ color: "#91a7b0" }}>{s.copy}</p>
            </article>
          ))}
        </section>

        {/* ── Charts row ── */}
        <section className="grid xl:grid-cols-[1.55fr_.85fr] gap-5 mb-5">

          {/* Attendance Trend */}
          <article className="d-glass rounded-2xl p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-bold" style={{ color: "#eef8f6", fontSize: 16 }}>{t.attendanceTitle}</h2>
                <p className="mt-1 text-xs" style={{ color: "#8fa6af" }}>{t.attendanceCopy}</p>
              </div>
              <div className="flex items-center gap-4 text-xs shrink-0">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: "#6ee7b7" }} />
                  <span style={{ color: "#aebfc5" }}>{t.legendPresent}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: "#5b7380" }} />
                  <span style={{ color: "#aebfc5" }}>{t.legendAbsent}</span>
                </span>
              </div>
            </div>
            <div className="mt-7">
              <svg viewBox="0 0 760 260" className="w-full h-auto">
                <g className="d-chart-grid">
                  {[25,75,125,175,225].map(y => <line key={y} x1="50" y1={y} x2="735" y2={y} />)}
                </g>
                <g className="d-chart-axis">
                  {[["16","29","100"],["22","79","80"],["22","129","60"],["22","179","40"],["22","229","20"]].map(([x,y,v]) => (
                    <text key={v} x={x} y={y}>{v}</text>
                  ))}
                  {[50,160,270,380,490,600,735].map((x, i) => (
                    <text key={i} x={x} y="252">{t.days[i]}</text>
                  ))}
                </g>
                <path d="M50 175 C95 155,110 145,160 150 S230 115,270 122 S345 98,380 105 S455 92,490 96 S565 78,600 82 S680 66,735 72"
                  fill="none" stroke="#70d7c7" strokeWidth="4" strokeLinecap="round" />
                <path d="M50 196 C95 190,120 182,160 185 S230 164,270 168 S340 156,380 161 S450 145,490 148 S560 137,600 140 S675 128,735 132"
                  fill="none" stroke="#5b7380" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 8" />
                <g fill="#a3efe2">
                  {[50,160,270,380,490,600,735].map((cx, i) => (
                    <circle key={i} cx={cx} cy={[175,150,122,105,96,82,72][i]} r="4" />
                  ))}
                </g>
              </svg>
            </div>
          </article>

          {/* Right column */}
          <div className="grid gap-5">
            {/* Recognition accuracy */}
            <article className="d-glass rounded-2xl p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-bold" style={{ color: "#eef8f6", fontSize: 16 }}>{t.accuracyTitle}</h2>
                  <p className="mt-1 text-xs" style={{ color: "#8fa6af" }}>{t.accuracyCopy}</p>
                </div>
                <span className="rounded-full px-2.5 py-1 text-[10px] font-bold"
                  style={{ background: "rgba(112,215,199,.1)", color: "#9fe8dc" }}>
                  {t.accuracyBadge}
                </span>
              </div>
              <div className="flex items-center justify-between mt-6">
                <div>
                  <p className="text-3xl font-bold" style={{ color: "#f4efe5" }}>98.4%</p>
                  <p className="text-xs mt-1" style={{ color: "#8fa6af" }}>{t.accuracyLabel}</p>
                </div>
                <div className="w-28 h-28 rounded-full flex items-center justify-center"
                  style={{ background: "conic-gradient(#70d7c7 0deg 354deg, rgba(255,255,255,.08) 354deg 360deg)" }}>
                  <div className="w-20 h-20 rounded-full flex items-center justify-center"
                    style={{ background: "var(--d-navy-2, #0b1e2b)" }}>
                    <ScanFace className="w-7 h-7" style={{ color: "#a3efe2" }} />
                  </div>
                </div>
              </div>
            </article>

            {/* System activity */}
            <article className="d-glass rounded-2xl p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-bold" style={{ color: "#eef8f6", fontSize: 16 }}>{t.systemTitle}</h2>
                  <p className="mt-1 text-xs" style={{ color: "#8fa6af" }}>{t.systemCopy}</p>
                </div>
                <Activity className="w-5 h-5" style={{ color: "#a3efe2" }} />
              </div>
              <svg viewBox="0 0 300 120" className="w-full mt-5">
                <g className="d-chart-grid">
                  {[30,65,100].map(y => <line key={y} x1="0" y1={y} x2="300" y2={y} />)}
                </g>
                <path d="M0 88 C18 75,28 79,42 70 S70 58,88 63 S110 42,130 47 S155 74,170 59 S193 34,210 40 S240 50,252 35 S280 25,300 30"
                  fill="none" stroke="#70d7c7" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <div className="flex items-center justify-between mt-3 text-xs">
                <span style={{ color: "#8fa6af" }}>{t.systemMeta1}</span>
                <span className="font-bold" style={{ color: "#9fe8dc" }}>{t.systemMeta2}</span>
              </div>
            </article>
          </div>
        </section>

        {/* ── Recent Activities ── */}
        <section className="d-glass rounded-2xl overflow-hidden">
          <div className="p-5 flex items-center justify-between">
            <div>
              <h2 className="font-bold" style={{ color: "#eef8f6", fontSize: 16 }}>{t.activitiesTitle}</h2>
              <p className="mt-1 text-xs" style={{ color: "#8fa6af" }}>{t.activitiesCopy}</p>
            </div>
            <button className="rounded-lg border px-3 py-2 text-xs font-bold hover:opacity-80 transition-opacity"
              style={{ borderColor: "rgba(255,255,255,.1)", color: "#a3efe2" }}>
              {t.activitiesBtn}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left" style={{ minWidth: 680 }}>
              <thead>
                <tr className="border-y text-xs uppercase font-bold tracking-widest"
                  style={{ borderColor: "rgba(255,255,255,.08)", color: "#6f8791", letterSpacing: "0.12rem" }}>
                  <th className="px-5 py-3">{t.thUser}</th>
                  <th className="px-5 py-3">{t.thActivity}</th>
                  <th className="px-5 py-3">{t.thTime}</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.name} className="d-activity-row border-b"
                    style={{ borderColor: "rgba(255,255,255,.07)" }}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border"
                          style={{ background: a.color, borderColor: a.border, color: a.textColor }}>
                          {a.initials}
                        </div>
                        <div>
                          <p className="text-sm font-semibold" style={{ color: "#edf8f6" }}>{a.name}</p>
                          <p className="text-xs mt-0.5" style={{ color: "#7f969f" }}>{t[a.roleKey]}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full px-2.5 py-1 text-[10px] font-bold"
                        style={{ background: a.badgeBg, color: a.badgeColor }}>
                        {t[a.badgeKey]}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm" style={{ color: "#aebfc5" }}>{a.time}</td>
                    <td className="px-5 py-4 text-right">
                      <MoreHorizontal className="w-4 h-4 inline-block" style={{ color: "#5b7380" }} />
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-sm" style={{ color: "#6f8791" }}>
                      No activities match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
