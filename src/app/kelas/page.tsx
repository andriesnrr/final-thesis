"use client";

import SidebarLayout from "../components/SidebarLayout";
import Link from "next/link";

export default function KelasPage() {
  const kelasList = [
    { no: 1, kode: "IF13T53", matakuliah: "Internet of Things", prodi: "Informatika", kelas: "IF-7A dan IF-7B" },
    { no: 2, kode: "IF13MP12", matakuliah: "Metodologi Penelitian", prodi: "Informatika", kelas: "IF-7A dan IF-7B" },
    { no: 3, kode: "IF13Y53", matakuliah: "Pemodelan dan Simulasi", prodi: "Informatika", kelas: "IF-7A dan IF-7B" },
    { no: 4, kode: "IF13DL53", matakuliah: "Deep Learning", prodi: "Informatika", kelas: "IF-7A dan IF-7B" },
    { no: 5, kode: "IS13PD23", matakuliah: "Penambangan Data", prodi: "Sistem Informasi", kelas: "SI-5A" },
    { no: 6, kode: "IS13LI32", matakuliah: "Bahasa Indonesia", prodi: "Informatika", kelas: "IF-7A" },
    { no: 7, kode: "IS13VA33", matakuliah: "Visualisasi dan Analisis Data", prodi: "Sistem Informasi", kelas: "SI-3B" },
  ];

  return (
    <SidebarLayout>
      <div className="space-y-4">
        {/* Page Title */}
        <div>
          <h1 className="text-[18px] font-bold text-gray-800">Daftar Kelas</h1>
          <p className="text-[13px]" style={{ color: '#f87171' }}>Daftar kelas yang tersedia</p>
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-lg overflow-hidden" style={{ border: '1px solid #e5e7eb' }}>
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <th className="text-left py-3 px-4 text-[13px] font-semibold text-gray-700">No.</th>
                <th className="text-left py-3 px-4 text-[13px] font-semibold text-gray-700">Kode</th>
                <th className="text-left py-3 px-4 text-[13px] font-semibold text-gray-700">Matakuliah</th>
                <th className="text-left py-3 px-4 text-[13px] font-semibold text-gray-700">Programstudi</th>
                <th className="text-left py-3 px-4 text-[13px] font-semibold text-gray-700">Kelas</th>
                <th className="text-left py-3 px-4 text-[13px] font-semibold text-gray-700">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {kelasList.map((kelas) => (
                <tr key={kelas.no} className="hover:bg-gray-50" style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td className="py-3 px-4 text-[13px] text-gray-600">{kelas.no}</td>
                  <td className="py-3 px-4 text-[13px]" style={{ color: '#3b82f6' }}>{kelas.kode}</td>
                  <td className="py-3 px-4 text-[13px] text-gray-700">{kelas.matakuliah}</td>
                  <td className="py-3 px-4 text-[13px]" style={{ color: '#3b82f6' }}>{kelas.prodi}</td>
                  <td className="py-3 px-4 text-[13px] text-gray-600">{kelas.kelas}</td>
                  <td className="py-3 px-4">
                    <Link 
                      href={`/kelas/${kelas.kode}`}
                      className="inline-block px-3 py-1.5 text-white text-[12px] font-medium rounded transition-colors"
                      style={{ backgroundColor: '#f87171' }}
                    >
                      Daftar Pertemuan
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SidebarLayout>
  );
}
