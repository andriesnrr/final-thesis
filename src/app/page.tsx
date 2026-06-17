"use client";

import { useEffect, useRef, useState } from "react";
import {
  Landmark,
  Globe,
  ChevronDown,
  Sun,
  Moon,
  ScanFace,
  School,
  BrainCircuit,
  BarChart3,
} from "lucide-react";

// ─── Translations ────────────────────────────────────────────────────────────
const t = {
  en: {
    universityName: "NUSANTARA UNIVERSITY",
    department: "School of Computing & Intelligent Systems",
    navOverview: "Overview",
    navFeatures: "Features",
    navWorkflow: "Workflow",
    eyebrow: "SMART CAMPUS INFRASTRUCTURE",
    heroTitle: "Face Recognition Attendance System",
    heroSubtitle: "Lecture Attendance Using Optimized Transfer Learning",
    heroDesc:
      "A secure academic platform that automates attendance verification, reduces manual administration, and transforms classroom participation data into meaningful institutional insight.",
    btnStudent: "Student Portal",
    btnLecturer: "Lecturer Portal",
    btnAdmin: "Administrator Portal",
    metric1: "98.7%",
    metric1Label: "Recognition Accuracy",
    metric2: "< 2 sec",
    metric2Label: "Average Verification",
    metric3: "24/7",
    metric3Label: "Attendance Insight",
    featuresEyebrow: "SYSTEM CAPABILITIES",
    featuresTitle: "Designed for a more accountable classroom.",
    featuresDesc:
      "From the moment a lecture begins to the final attendance report, the system brings speed, reliability, and intelligence into every academic session.",
    feat1Title: "Face Recognition Attendance",
    feat1Desc:
      "Automated student identification with fast, contactless check-in at lecture entry.",
    feat1Meta: "Biometric capture",
    feat2Title: "Classroom Verification",
    feat2Desc:
      "Session-based validation ensures students are matched to the correct room and lecture.",
    feat2Meta: "Session integrity",
    feat3Title: "AI-Powered Recognition",
    feat3Desc:
      "Optimized transfer learning models improve recognition precision across real classroom conditions.",
    feat3Meta: "Adaptive intelligence",
    feat4Title: "Attendance Analytics",
    feat4Desc:
      "Transform attendance records into timely trends, reports, and decision-ready insights.",
    feat4Meta: "Actionable reports",
    workflowEyebrow: "HOW IT WORKS",
    workflowTitle: "Simple for students. Powerful for institutions.",
    workflowCopy:
      "The platform streamlines attendance without disrupting the lecture experience.",
    step1Title: "Capture",
    step1Desc: "Student faces are detected upon classroom entry.",
    step2Title: "Verify",
    step2Desc: "The model matches identities against enrolled records.",
    step3Title: "Record",
    step3Desc: "Attendance is logged instantly for academic reporting.",
    verificationLabel: "LIVE VERIFICATION",
    verificationTitle: "Attendance Confirmed",
    verificationRoom: "Room B204",
    footerNote: "Secure attendance intelligence for the connected campus.",
    footerCopy: "© 2026 Nusantara University. Academic Technology Initiative.",
    portalStudent: "Student portal selected — secure attendance access ready.",
    portalLecturer: "Lecturer portal selected — live session controls ready.",
    portalAdmin: "Administrator portal selected — analytics workspace ready.",
  },
  id: {
    universityName: "UNIVERSITAS NUSANTARA",
    department: "Sekolah Komputasi & Sistem Cerdas",
    navOverview: "Ikhtisar",
    navFeatures: "Fitur",
    navWorkflow: "Alur Kerja",
    eyebrow: "INFRASTRUKTUR KAMPUS CERDAS",
    heroTitle: "Sistem Presensi Pengenalan Wajah",
    heroSubtitle: "Kehadiran Kuliah dengan Transfer Learning Teroptimasi",
    heroDesc:
      "Platform akademik aman yang mengotomatiskan verifikasi kehadiran, mengurangi administrasi manual, dan mengubah data partisipasi kelas menjadi wawasan institusional.",
    btnStudent: "Portal Mahasiswa",
    btnLecturer: "Portal Dosen",
    btnAdmin: "Portal Administrator",
    metric1: "98,7%",
    metric1Label: "Akurasi Pengenalan",
    metric2: "< 2 det",
    metric2Label: "Rata-rata Verifikasi",
    metric3: "24/7",
    metric3Label: "Wawasan Kehadiran",
    featuresEyebrow: "KEMAMPUAN SISTEM",
    featuresTitle: "Dirancang untuk kelas yang lebih akuntabel.",
    featuresDesc:
      "Dari saat kuliah dimulai hingga laporan kehadiran akhir, sistem menghadirkan kecepatan, keandalan, dan kecerdasan di setiap sesi akademik.",
    feat1Title: "Presensi Pengenalan Wajah",
    feat1Desc:
      "Identifikasi mahasiswa otomatis dengan check-in cepat dan tanpa kontak saat masuk kelas.",
    feat1Meta: "Tangkapan biometrik",
    feat2Title: "Verifikasi Kelas",
    feat2Desc:
      "Validasi berbasis sesi memastikan mahasiswa sesuai dengan ruang dan kuliah yang benar.",
    feat2Meta: "Integritas sesi",
    feat3Title: "Pengenalan Berbasis AI",
    feat3Desc:
      "Model transfer learning teroptimasi meningkatkan presisi pengenalan di kondisi kelas nyata.",
    feat3Meta: "Kecerdasan adaptif",
    feat4Title: "Analitik Kehadiran",
    feat4Desc:
      "Ubah catatan kehadiran menjadi tren, laporan, dan wawasan siap pakai.",
    feat4Meta: "Laporan aksi nyata",
    workflowEyebrow: "CARA KERJANYA",
    workflowTitle: "Sederhana bagi mahasiswa. Canggih bagi institusi.",
    workflowCopy:
      "Platform ini memperlancar kehadiran tanpa mengganggu pengalaman perkuliahan.",
    step1Title: "Tangkap",
    step1Desc: "Wajah mahasiswa terdeteksi saat memasuki ruang kelas.",
    step2Title: "Verifikasi",
    step2Desc: "Model mencocokkan identitas dengan data terdaftar.",
    step3Title: "Catat",
    step3Desc: "Kehadiran dicatat instan untuk pelaporan akademik.",
    verificationLabel: "VERIFIKASI LANGSUNG",
    verificationTitle: "Kehadiran Terkonfirmasi",
    verificationRoom: "Ruang B204",
    footerNote: "Kecerdasan kehadiran aman untuk kampus terhubung.",
    footerCopy: "© 2026 Universitas Nusantara. Inisiatif Teknologi Akademik.",
    portalStudent: "Portal mahasiswa dipilih — akses kehadiran aman siap.",
    portalLecturer: "Portal dosen dipilih — kontrol sesi langsung siap.",
    portalAdmin: "Portal administrator dipilih — ruang kerja analitik siap.",
  },
} as const;

type Lang = keyof typeof t;

// ─── Feature card data ────────────────────────────────────────────────────────
const featureIcons = [ScanFace, School, BrainCircuit, BarChart3];

// ─── Main Component ───────────────────────────────────────────────────────────
export default function LandingPage() {
  const [lang, setLang] = useState<Lang>("en");
  const [dark, setDark] = useState(true);
  const [langOpen, setLangOpen] = useState(false);
  const [portalStatus, setPortalStatus] = useState("");
  const [time, setTime] = useState("");
  const langRef = useRef<HTMLDivElement>(null);

  const tx = t[lang];

  // Load preferences
  useEffect(() => {
    const savedLang = (localStorage.getItem("preferredLanguage") as Lang) || "en";
    const savedTheme = localStorage.getItem("preferredTheme") || "dark";
    setLang(savedLang);
    setDark(savedTheme === "dark");
  }, []);

  // Apply theme to <body>
  useEffect(() => {
    if (dark) {
      document.body.classList.remove("light-theme");
    } else {
      document.body.classList.add("light-theme");
    }
  }, [dark]);

  // Live clock for verification card
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  // Close lang dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("preferredTheme", next ? "dark" : "light");
  }

  function switchLang(l: Lang) {
    setLang(l);
    setLangOpen(false);
    localStorage.setItem("preferredLanguage", l);
  }

  const features = [
    { title: tx.feat1Title, desc: tx.feat1Desc, meta: tx.feat1Meta },
    { title: tx.feat2Title, desc: tx.feat2Desc, meta: tx.feat2Meta },
    { title: tx.feat3Title, desc: tx.feat3Desc, meta: tx.feat3Meta },
    { title: tx.feat4Title, desc: tx.feat4Desc, meta: tx.feat4Meta },
  ];

  return (
    <div className="page-shell">
      {/* ── Header ── */}
      <header className="site-header">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-5 flex items-center justify-between gap-6">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center border"
              style={{
                background: "rgba(112,215,199,.098)",
                borderColor: "rgba(163,239,226,.4)",
              }}
            >
              <Landmark className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <p
                className="text-sm font-bold tracking-widest uppercase"
                style={{ color: "#ecfbf7", fontSize: 13 }}
              >
                {tx.universityName}
              </p>
              <p className="text-xs mt-0.5 tracking-wide" style={{ color: "#9fb3bd" }}>
                {tx.department}
              </p>
            </div>
          </div>

          {/* Nav */}
          <nav className="hidden md:flex items-center gap-8 text-sm">
            <a href="#overview" className="nav-link">{tx.navOverview}</a>
            <a href="#features" className="nav-link">{tx.navFeatures}</a>
            <a href="#workflow" className="nav-link">{tx.navWorkflow}</a>
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-3 ml-auto">
            {/* Language */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm hover:bg-white/10 transition-colors border border-white/20 nav-link"
                aria-label="Select language"
              >
                <Globe className="w-4 h-4" />
                <span className="hidden sm:inline font-medium">{lang.toUpperCase()}</span>
                <ChevronDown className="w-3 h-3 opacity-50" />
              </button>
              <div className={`lang-menu ${langOpen ? "open" : ""}`}>
                <button
                  className={`lang-item ${lang === "en" ? "active" : ""}`}
                  onClick={() => switchLang("en")}
                >
                  English
                </button>
                <button
                  className={`lang-item ${lang === "id" ? "active" : ""}`}
                  onClick={() => switchLang("id")}
                >
                  Bahasa Indonesia
                </button>
              </div>
            </div>

            {/* Theme toggle */}
            <button onClick={toggleTheme} className="theme-btn" aria-label="Toggle theme">
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ── */}
        <section
          id="overview"
          className="max-w-7xl mx-auto px-6 lg:px-8 pt-16 lg:pt-24 pb-16 lg:pb-24"
        >
          <div className="grid lg:grid-cols-[1.04fr_.96fr] gap-12 lg:gap-16 items-center">
            {/* Left */}
            <div>
              <div
                className="reveal inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs uppercase tracking-widest font-bold"
                style={{
                  background: "rgba(112,215,199,.098)",
                  borderColor: "rgba(163,239,226,.2)",
                  color: "#a3efe2",
                  letterSpacing: "0.18rem",
                }}
              >
                {tx.eyebrow}
              </div>

              <h1
                className="serif reveal delay-1 mt-6 leading-[1.08]"
                style={{ color: "#f4efe5", fontSize: 48, fontWeight: 700 }}
              >
                {tx.heroTitle}
              </h1>

              <p
                className="reveal delay-2 mt-6 text-lg leading-8 font-medium"
                style={{ color: "#d4e4e4", fontSize: 20 }}
              >
                {tx.heroSubtitle}
              </p>

              <p
                className="reveal delay-3 mt-5 leading-7"
                style={{ color: "#9fb3bd", fontSize: 16 }}
              >
                {tx.heroDesc}
              </p>

              {/* Portal buttons */}
              <div className="reveal delay-4 mt-9 flex flex-col sm:flex-row gap-3 flex-wrap">
                <button
                  className="btn-primary rounded-xl px-5 py-3 font-bold text-sm inline-flex items-center justify-center gap-2"
                  style={{ background: "#a3efe2", color: "#0a2730" }}
                  onClick={() => setPortalStatus(tx.portalStudent)}
                >
                  {tx.btnStudent}
                </button>
                <button
                  className="btn-secondary rounded-xl px-5 py-3 font-bold text-sm inline-flex items-center justify-center gap-2 border"
                  style={{ background: "rgba(255,255,255,.04)", color: "#edf8f6", borderColor: "rgba(255,255,255,.15)" }}
                  onClick={() => setPortalStatus(tx.portalLecturer)}
                >
                  {tx.btnLecturer}
                </button>
                <button
                  className="btn-secondary rounded-xl px-5 py-3 font-bold text-sm inline-flex items-center justify-center gap-2 border"
                  style={{ background: "rgba(255,255,255,.04)", color: "#edf8f6", borderColor: "rgba(255,255,255,.15)" }}
                  onClick={() => setPortalStatus(tx.portalAdmin)}
                >
                  {tx.btnAdmin}
                </button>
              </div>

              {/* Portal status */}
              <p
                className="mt-4 text-sm min-h-[20px] transition-all duration-300"
                style={{ color: "rgba(236,251,247,.8)" }}
                aria-live="polite"
              >
                {portalStatus}
              </p>

              {/* Metrics */}
              <div
                className="mt-14 grid sm:grid-cols-3 gap-6 border-t pt-7"
                style={{ borderColor: "rgba(255,255,255,.1)" }}
              >
                {[
                  { val: tx.metric1, label: tx.metric1Label },
                  { val: tx.metric2, label: tx.metric2Label },
                  { val: tx.metric3, label: tx.metric3Label },
                ].map((m) => (
                  <div key={m.label}>
                    <p className="text-2xl font-bold" style={{ color: "#f4efe5" }}>
                      {m.val}
                    </p>
                    <p
                      className="text-xs uppercase tracking-widest mt-1 font-bold"
                      style={{ color: "#8fa6af", letterSpacing: "0.14rem" }}
                    >
                      {m.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — hero image */}
            <div className="relative reveal delay-2">
              <div className="hero-image-wrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.pexels.com/photos/8197508/pexels-photo-8197508.jpeg"
                  alt="Diverse students interact and study in a university lecture hall."
                  className="w-full h-full object-cover absolute inset-0"
                  loading="lazy"
                />
                <div className="scan-overlay" />
                <div className="scan-line" />
              </div>

              {/* Verification card */}
              <div
                className="soft-card absolute left-4 sm:left-8 bottom-4 sm:bottom-8 z-10 rounded-2xl p-4 w-[245px]"
                style={{ background: "rgba(8,25,35,.85)" }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p
                      className="text-[10px] uppercase tracking-widest font-bold"
                      style={{ color: "#9ec8c5", letterSpacing: "0.16rem" }}
                    >
                      {tx.verificationLabel}
                    </p>
                    <p className="mt-2 font-bold text-[15px]" style={{ color: "#f3fbf8" }}>
                      {tx.verificationTitle}
                    </p>
                  </div>
                  <div className="status-dot" />
                </div>
                <div className="mt-4 h-px" style={{ background: "rgba(255,255,255,.1)" }} />
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span style={{ color: "#b8cbcf" }}>{tx.verificationRoom}</span>
                  <span className="font-bold" style={{ color: "#a3efe2" }}>
                    {time}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section
          id="features"
          className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-20 border-t"
          style={{ borderColor: "rgba(255,255,255,.1)" }}
        >
          <div className="max-w-3xl">
            <p
              className="text-xs uppercase tracking-widest font-bold"
              style={{ color: "#9edfd4", letterSpacing: "0.18rem" }}
            >
              {tx.featuresEyebrow}
            </p>
            <h2
              className="serif mt-4 leading-tight"
              style={{ color: "#f4efe5", fontSize: 34, fontWeight: 700 }}
            >
              {tx.featuresTitle}
            </h2>
            <p className="mt-4 leading-7" style={{ color: "#9fb3bd", fontSize: 16 }}>
              {tx.featuresDesc}
            </p>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-5 mt-12">
            {features.map((f, i) => {
              const Icon = featureIcons[i];
              return (
                <article key={f.title} className="feature-card rounded-2xl p-6">
                  <div
                    className="feature-icon w-11 h-11 rounded-xl flex items-center justify-center"
                    style={{ background: "rgba(112,215,199,.13)" }}
                  >
                    <Icon className="w-5 h-5" style={{ color: "#a3efe2" }} />
                  </div>
                  <h3
                    className="mt-7 font-bold text-lg"
                    style={{ color: "#f0f8f6" }}
                  >
                    {f.title}
                  </h3>
                  <p
                    className="mt-3 leading-6 text-sm"
                    style={{ color: "#9fb3bd" }}
                  >
                    {f.desc}
                  </p>
                  <div className="mt-8 flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ background: "#a3efe2" }}
                    />
                    <span
                      className="text-xs uppercase tracking-widest font-bold"
                      style={{ color: "#9edfd4", letterSpacing: "0.14rem" }}
                    >
                      {f.meta}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* ── Workflow ── */}
        <section id="workflow" className="max-w-7xl mx-auto px-6 lg:px-8 py-16 lg:py-20">
          <div
            className="rounded-[28px] border p-6 md:p-9 lg:p-11"
            style={{
              borderColor: "rgba(255,255,255,.1)",
              background: "rgba(255,255,255,.043)",
            }}
          >
            <div className="grid lg:grid-cols-[.8fr_1.2fr] gap-10 items-center">
              <div>
                <p
                  className="text-xs uppercase tracking-widest font-bold"
                  style={{ color: "#9edfd4", letterSpacing: "0.18rem" }}
                >
                  {tx.workflowEyebrow}
                </p>
                <h2
                  className="serif mt-4 leading-tight"
                  style={{ color: "#f4efe5", fontSize: 30, fontWeight: 700 }}
                >
                  {tx.workflowTitle}
                </h2>
                <p className="mt-4 leading-7 text-[15px]" style={{ color: "#9fb3bd" }}>
                  {tx.workflowCopy}
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-5">
                {[
                  { num: "01", title: tx.step1Title, desc: tx.step1Desc },
                  { num: "02", title: tx.step2Title, desc: tx.step2Desc },
                  { num: "03", title: tx.step3Title, desc: tx.step3Desc },
                ].map((s) => (
                  <div
                    key={s.num}
                    className="pl-5 border-l"
                    style={{ borderColor: "rgba(255,255,255,.15)" }}
                  >
                    <p
                      className="text-[10px] tracking-widest uppercase font-bold"
                      style={{ color: "#9edfd4", letterSpacing: "0.18rem" }}
                    >
                      {s.num}
                    </p>
                    <h3
                      className="mt-4 font-bold text-[17px]"
                      style={{ color: "#eef8f6" }}
                    >
                      {s.title}
                    </h3>
                    <p
                      className="mt-2 leading-6 text-[13px]"
                      style={{ color: "#9fb3bd" }}
                    >
                      {s.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer
        className="border-t"
        style={{
          borderColor: "rgba(255,255,255,.1)",
          background: "rgba(4,14,20,.45)",
        }}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <p className="text-sm" style={{ color: "#b6c8ce" }}>
            {tx.footerNote}
          </p>
          <p className="text-xs" style={{ color: "#7f969f" }}>
            {tx.footerCopy}
          </p>
        </div>
      </footer>
    </div>
  );
}
