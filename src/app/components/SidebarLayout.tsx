"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

interface SidebarLayoutProps {
  children: React.ReactNode;
  userName?: string;
}

export default function SidebarLayout({ children, userName = "Andries Nauvalentin Roestam" }: SidebarLayoutProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    const update = () => setCurrentDate(
      new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    );
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen flex">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`
          fixed lg:relative z-40
          w-[200px] min-h-screen flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        style={{ backgroundColor: '#1a2942' }}
      >
        {/* Logo Header */}
        <div className="px-3 py-4 flex items-center gap-2">
          <div className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#dc2626' }}>
            <span className="text-white text-xs font-bold">UISI</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] text-gray-400 truncate">UNIVERSITAS</div>
            <div className="text-[10px] text-gray-400 truncate">SEMEN INDONESIA</div>
          </div>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="text-gray-500 hover:text-white lg:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </button>
        </div>

        {/* Dashboard Menu Item */}
        <Link
          href="/dashboard"
          onClick={() => setSidebarOpen(false)}
          className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${
            pathname === '/dashboard' ? 'text-[#60a5fa]' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
            <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
          </svg>
          <span className="truncate">Dashboard</span>
        </Link>

        {/* MENU Label */}
        <div className="px-4 py-2 text-[10px] text-gray-500 uppercase tracking-wider">
          Menu
        </div>

        {/* Presensi - Face Recognition */}
        <Link
          href="/attendance"
          onClick={() => setSidebarOpen(false)}
          className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${
            pathname === '/attendance' ? 'text-[#60a5fa]' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
            <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/>
          </svg>
          <span className="truncate">Presensi</span>
        </Link>

        {/* Enrollment - Face Capture */}
        <Link
          href="/enrollment"
          onClick={() => setSidebarOpen(false)}
          className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${
            pathname === '/enrollment' ? 'text-[#60a5fa]' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
            <path d="M9 11.75c-.69 0-1.25.56-1.25 1.25s.56 1.25 1.25 1.25 1.25-.56 1.25-1.25-.56-1.25-1.25-1.25zm6 0c-.69 0-1.25.56-1.25 1.25s.56 1.25 1.25 1.25 1.25-.56 1.25-1.25-.56-1.25-1.25-1.25zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8 0-.29.02-.58.05-.86 2.36-1.05 4.23-2.98 5.21-5.37C11.07 8.33 14.05 10 17.42 10c.78 0 1.53-.09 2.25-.26.21.71.33 1.47.33 2.26 0 4.41-3.59 8-8 8z"/>
          </svg>
          <span className="truncate">Enrollment</span>
        </Link>

        {/* Rekap Kehadiran */}
        <Link
          href="/rekap"
          onClick={() => setSidebarOpen(false)}
          className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${
            pathname === '/rekap' ? 'text-[#60a5fa]' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2zm0-4H7V7h10v2z"/>
          </svg>
          <span className="truncate">Rekap</span>
        </Link>

        {/* Model Monitoring */}
        <Link
          href="/model"
          onClick={() => setSidebarOpen(false)}
          className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${
            pathname === '/model' ? 'text-[#60a5fa]' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
          </svg>
          <span className="truncate">Model</span>
        </Link>

        {/* Dispensasi */}
        <Link
          href="/dispensasi"
          onClick={() => setSidebarOpen(false)}
          className={`flex items-center gap-3 px-4 py-2.5 text-[13px] ${
            pathname === '/dispensasi' ? 'text-[#60a5fa]' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
            <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm-1 7V3.5L18.5 9H13z"/>
          </svg>
          <span className="truncate">Dispensasi</span>
        </Link>

        {/* Logout */}
        <Link
          href="/"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 px-4 py-2.5 text-[13px] text-gray-400 hover:text-gray-200"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
            <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
          </svg>
          <span className="truncate">Logout</span>
        </Link>

        {/* Footer */}
        <div className="mt-auto px-4 py-4 text-[10px] text-gray-500">
          2026 © <span className="text-[#60a5fa]">UISI</span>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0" style={{ backgroundColor: '#e8eef3' }}>
        {/* Header */}
        <header className="bg-white px-4 lg:px-6 py-3 flex items-center justify-between lg:justify-end shadow-sm sticky top-0 z-20">
          {/* Mobile Menu Button */}
          <button 
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#374151">
              <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
            </svg>
          </button>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-[13px] text-gray-700">
                Hi, <span className="font-semibold">{userName}</span>
              </div>
              <div className="text-[11px] text-gray-400">{currentDate}</div>
            </div>
            <div 
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0"
              style={{ backgroundColor: '#dc2626' }}
            >
              {userName.charAt(0)}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-5 overflow-x-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
