"use client";

import SidebarLayout from "../components/SidebarLayout";

export default function DashboardPage() {
  return (
    <SidebarLayout>
      <div className="space-y-5">
        {/* Page Title */}
        <h1 className="text-[18px] font-bold text-gray-800">Dashboard</h1>

        {/* Welcome Card */}
        <div className="bg-white rounded-lg p-5" style={{ border: '1px solid #e5e7eb' }}>
          <h2 className="text-[15px] font-semibold text-gray-800 mb-4">
            Selamat datang di aplikasi Presensi Perkuliahan UISI
          </h2>
          
          <div className="pt-4" style={{ borderTop: '1px solid #f3f4f6' }}>
            <h3 className="text-[14px] font-medium text-gray-700 mb-3">Pertemuan hari ini</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <div>
                  <p className="text-[13px] font-medium text-gray-800">Internet of Things</p>
                  <p className="text-[11px] text-gray-500">08:00 - 10:30 · IF-7A · Ruang 3.01</p>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full text-green-700" style={{ backgroundColor: '#dcfce7' }}>Hadir</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: '#fefce8', border: '1px solid #fef08a' }}>
                <div>
                  <p className="text-[13px] font-medium text-gray-800">Metodologi Penelitian</p>
                  <p className="text-[11px] text-gray-500">13:00 - 15:30 · IF-7A · Ruang 2.05</p>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full text-yellow-700" style={{ backgroundColor: '#fef9c3' }}>Belum Presensi</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div>
                  <p className="text-[13px] font-medium text-gray-800">Deep Learning</p>
                  <p className="text-[11px] text-gray-500">16:00 - 18:30 · IF-7A · Ruang 3.02</p>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full text-gray-500" style={{ backgroundColor: '#f1f5f9' }}>Mendatang</span>
              </div>
            </div>
          </div>
        </div>

        {/* ML Model Stats Card */}
        <div className="bg-white rounded-lg p-5" style={{ border: '1px solid #e5e7eb' }}>
          <h3 className="text-[14px] font-bold text-gray-800 mb-4 flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#3b82f6"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>
            Ringkasan Model Machine Learning
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-lg p-4 text-center" style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <p className="text-2xl font-bold text-blue-600">96.8%</p>
              <p className="text-[11px] text-gray-500 mt-1">Akurasi Model</p>
            </div>
            <div className="rounded-lg p-4 text-center" style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <p className="text-2xl font-bold text-green-600">0.7</p>
              <p className="text-[11px] text-gray-500 mt-1">Threshold Confidence</p>
            </div>
            <div className="rounded-lg p-4 text-center" style={{ backgroundColor: '#faf5ff', border: '1px solid #e9d5ff' }}>
              <p className="text-2xl font-bold text-purple-600">900</p>
              <p className="text-[11px] text-gray-500 mt-1">Citra Training</p>
            </div>
            <div className="rounded-lg p-4 text-center" style={{ backgroundColor: '#fff7ed', border: '1px solid #fed7aa' }}>
              <p className="text-2xl font-bold text-orange-600">30</p>
              <p className="text-[11px] text-gray-500 mt-1">Subjek (Mahasiswa)</p>
            </div>
          </div>
        </div>

        {/* Guidelines Card */}
        <div className="rounded-lg p-5" style={{ backgroundColor: '#e0f2fe', border: '1px solid #bae6fd' }}>
          <h3 className="text-[13px] font-bold text-gray-700 mb-3 uppercase">Panduan Presensi Mahasiswa</h3>
          <ul className="space-y-2 text-[13px] text-gray-600">
            <li className="flex gap-2">
              <span className="text-gray-400">•</span>
              <span>Absensi hanya dapat dilakukan melalui <span className="text-blue-600 underline cursor-pointer">smartphone</span>.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-gray-400">•</span>
              <span>Pastikan izin kamera sudah aktif sebelum melakukan presensi.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-gray-400">•</span>
              <span>Kode presensi yang dimasukkan harus sesuai dan belum kadaluwarsa.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-gray-400">•</span>
              <span>Presensi menggunakan pengenalan wajah — wajah harus terlihat jelas.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-gray-400">•</span>
              <span>Jika confidence score &lt; 0.7, sistem akan menolak dan menampilkan &quot;Tidak Dikenali&quot;.</span>
            </li>
          </ul>
        </div>
      </div>
    </SidebarLayout>
  );
}
