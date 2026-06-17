"use client";

import SidebarLayout from "../components/SidebarLayout";
import { useState } from "react";

export default function DispensasiPage() {
  const [showForm, setShowForm] = useState(false);

  const dispensasiList = [
    { no: 1, matakuliah: "Internet of Things", pertemuan: 7, alasan: "Izin sakit", status: "Approved", tanggal: "2025-12-01" },
  ];

  return (
    <SidebarLayout>
      <div className="space-y-4">
        {/* Page Title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Dispensasi</h1>
            <p className="text-sm text-gray-500">Daftar pengajuan dispensasi</p>
          </div>
          <button 
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            + Ajukan Dispensasi
          </button>
        </div>

        {/* Form (Hidden by default) */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Form Pengajuan Dispensasi</h2>
            <form className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Matakuliah</label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent">
                    <option>Pilih Matakuliah</option>
                    <option>Internet of Things</option>
                    <option>Deep Learning</option>
                    <option>Metodologi Penelitian</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pertemuan Ke-</label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent">
                    <option>Pilih Pertemuan</option>
                    {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n}>{n}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alasan</label>
                <textarea 
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" 
                  rows={3}
                  placeholder="Jelaskan alasan dispensasi..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Upload Bukti (Foto)</label>
                <input 
                  type="file" 
                  accept="image/*"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors">
                  Kirim Pengajuan
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors">
                  Batal
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Table Card */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">No.</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Matakuliah</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Pertemuan</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Alasan</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Tanggal</th>
                </tr>
              </thead>
              <tbody>
                {dispensasiList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400 text-sm">
                      Belum ada pengajuan dispensasi
                    </td>
                  </tr>
                ) : (
                  dispensasiList.map((item) => (
                    <tr key={item.no} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-600">{item.no}</td>
                      <td className="py-3 px-4 text-sm text-gray-800">{item.matakuliah}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">{item.pertemuan}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">{item.alasan}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          item.status === 'Approved' 
                            ? 'bg-green-100 text-green-700' 
                            : item.status === 'Pending' 
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">{item.tanggal}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
