"use client";

import SidebarLayout from "../../components/SidebarLayout";
import Link from "next/link";

export default function PertemuanPage({ params }: { params: { kode: string } }) {
  const pertemuanList = [
    { no: 1, pertemuan: 1, waktu: "2025-10-01 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-10-01 17:43:59", status: "Sudah selesai" },
    { no: 2, pertemuan: 2, waktu: "2025-10-08 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-10-08 17:47:10", status: "Sudah selesai" },
    { no: 3, pertemuan: 3, waktu: "2025-10-15 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-10-15 17:45:43", status: "Sudah selesai" },
    { no: 4, pertemuan: 4, waktu: "2025-10-29 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-10-29 17:52:02", status: "Sudah selesai" },
    { no: 5, pertemuan: 5, waktu: "2025-11-05 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-11-05 17:51:37", status: "Sudah selesai" },
    { no: 6, pertemuan: 6, waktu: "2025-11-12 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-11-12 18:03:07", status: "Sudah selesai" },
    { no: 7, pertemuan: 7, waktu: "2025-11-19 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Dispensasi", tanggal: "2025-12-01 10:08:33", status: "Sudah selesai", dispensasi: true, alasan: "ijin" },
    { no: 8, pertemuan: 8, waktu: "2025-11-26 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-11-26 18:42:13", status: "Sudah selesai" },
    { no: 9, pertemuan: 9, waktu: "2025-12-03 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-12-03 17:33:41", status: "Sudah selesai" },
    { no: 10, pertemuan: 10, waktu: "2025-12-10 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-12-10 18:00:50", status: "Sudah selesai" },
    { no: 11, pertemuan: 11, waktu: "2025-12-17 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2025-12-17 18:02:38", status: "Sudah selesai" },
    { no: 12, pertemuan: 12, waktu: "2026-01-07 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2026-01-07 17:51:23", status: "Sudah selesai" },
    { no: 13, pertemuan: 13, waktu: "2026-01-14 15:30:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2026-01-14 17:04:41", status: "Sudah selesai" },
    { no: 14, pertemuan: 14, waktu: "2026-01-22 08:00:00", dosen: "Yohanes Indra Riskajaya, S.Kom., M.Kom., MTA, MCE", kehadiran: "Hadir", tanggal: "2026-01-22 10:45:25", status: "Sudah selesai" },
  ];

  return (
    <SidebarLayout>
      <div className="space-y-4">
        {/* Back Link & Title */}
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>{params.kode} - Internet of Things (IF-7A dan IF-7B)</span>
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">No.</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Pertemuan Ke-</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Waktu</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Dosen</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Kehadiran</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status Sesi</th>
                </tr>
              </thead>
              <tbody>
                {pertemuanList.map((item) => (
                  <tr key={item.no} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-600">{item.no}</td>
                    <td className="py-3 px-4 text-gray-600">{item.pertemuan}</td>
                    <td className="py-3 px-4 text-blue-600">{item.waktu}</td>
                    <td className="py-3 px-4 text-blue-600">{item.dosen}</td>
                    <td className="py-3 px-4">
                      {item.dispensasi ? (
                        <div>
                          <span className="text-orange-500 font-medium">Dispensasi</span>
                          <span className="text-gray-400 text-xs block">{item.alasan},</span>
                          <span className="text-gray-400 text-xs">Approved at ({item.tanggal})</span>
                        </div>
                      ) : (
                        <div>
                          <span className="text-green-600 font-medium">{item.kehadiran}</span>
                          <span className="text-gray-400 text-xs block">({item.tanggal})</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-blue-600">{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
