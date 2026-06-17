from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from app.database import get_db
from app.auth.utils import get_current_user, require_role
import uuid
from datetime import datetime

router = APIRouter()

class SessionCreate(BaseModel):
    mata_kuliah: str
    ruangan: str
    kode_presensi: str   # kode unik yang dibagikan dosen ke mahasiswa

# ─── Buat sesi presensi baru (dosen/admin) ───────────────────────────────────
@router.post("/session", status_code=201)
def create_session(
    body: SessionCreate,
    user=Depends(require_role("dosen", "admin")),
):
    db  = get_db()
    sid = str(uuid.uuid4())
    db.table("sessions").insert({
        "id": sid,
        "mata_kuliah": body.mata_kuliah,
        "ruangan": body.ruangan,
        "kode_presensi": body.kode_presensi,
        "nim_dosen": user["nim"],
        "created_at": datetime.utcnow().isoformat(),
        "aktif": True,
    }).execute()
    return {"session_id": sid, "kode_presensi": body.kode_presensi}

# ─── Tutup sesi (dosen/admin) ─────────────────────────────────────────────────
@router.patch("/session/{session_id}/close")
def close_session(
    session_id: str,
    user=Depends(require_role("dosen", "admin")),
):
    db = get_db()
    db.table("sessions").update({"aktif": False}).eq("id", session_id).execute()
    return {"message": "Sesi ditutup", "session_id": session_id}

# ─── List semua sesi (dosen/admin) ────────────────────────────────────────────
@router.get("/sessions")
def list_sessions(user=Depends(require_role("dosen", "admin"))):
    db  = get_db()
    res = (
        db.table("sessions")
        .select("id, mata_kuliah, ruangan, kode_presensi, created_at, aktif, nim_dosen")
        .order("created_at", desc=True)
        .execute()
    )
    return res.data

# ─── Ambil daftar hadir satu sesi ────────────────────────────────────────────
@router.get("/session/{session_id}")
def get_session_attendance(
    session_id: str,
    user=Depends(get_current_user),
):
    db  = get_db()
    res = (
        db.table("attendance")
        .select("nim, confidence, status, timestamp, mode")
        .eq("session_id", session_id)
        .order("timestamp")
        .execute()
    )
    return {"session_id": session_id, "total": len(res.data), "data": res.data}

# ─── Rekap kehadiran per mahasiswa ────────────────────────────────────────────
@router.get("/student/{nim}")
def get_student_attendance(
    nim: str,
    user=Depends(get_current_user),
):
    # Mahasiswa hanya bisa lihat rekapnya sendiri
    if user["role"] == "mahasiswa" and user["nim"] != nim:
        raise HTTPException(status_code=403, detail="Akses ditolak")

    db  = get_db()
    res = (
        db.table("attendance")
        .select("session_id, status, confidence, timestamp")
        .eq("nim", nim)
        .order("timestamp", desc=True)
        .execute()
    )
    total      = len(res.data)
    hadir      = sum(1 for r in res.data if r["status"] == "HADIR")
    persentase = round(hadir / total * 100, 1) if total else 0

    return {
        "nim": nim,
        "total_sesi": total,
        "hadir": hadir,
        "persentase": persentase,
        "data": res.data,
    }

# ─── Verifikasi Dua Tingkat (NOVELTY) ────────────────────────────────────────
@router.get("/session/{session_id}/verification")
def get_session_verification(
    session_id: str,
    user=Depends(require_role("dosen", "admin")),
):
    """
    Membandingkan hasil presensi mandiri mahasiswa (mode=mahasiswa)
    dengan hasil foto kelas (mode=dosen).

    Status 3 Level:
    - PRESENT           : presensi mandiri ✓ & terdeteksi di foto kelas ✓
    - PERLU_VERIFIKASI  : salah satu tidak ada (titip absen / lupa scan)
    - TIDAK_HADIR       : tidak presensi & tidak terdeteksi di foto kelas
    """
    db = get_db()

    # Ambil semua rekaman untuk sesi ini
    res = (
        db.table("attendance")
        .select("nim, mode, confidence, timestamp")
        .eq("session_id", session_id)
        .execute()
    )

    # Kelompokkan per NIM
    by_nim: dict[str, dict] = {}
    for row in res.data:
        nim = row["nim"]
        if nim not in by_nim:
            by_nim[nim] = {"nim": nim, "scan_mandiri": False,
                           "foto_kelas": False, "confidence_scan": None,
                           "confidence_foto": None, "timestamp": None}
        if row["mode"] == "mahasiswa":
            by_nim[nim]["scan_mandiri"]     = True
            by_nim[nim]["confidence_scan"]  = row["confidence"]
            by_nim[nim]["timestamp"]        = row["timestamp"]
        elif row["mode"] == "dosen":
            by_nim[nim]["foto_kelas"]       = True
            by_nim[nim]["confidence_foto"]  = row["confidence"]

    # Hitung status 3 level
    results = []
    for nim, data in by_nim.items():
        scan  = data["scan_mandiri"]
        foto  = data["foto_kelas"]

        if scan and foto:
            status = "PRESENT"
        elif scan and not foto:
            status = "PERLU_VERIFIKASI"   # scan tapi tidak muncul di foto kelas → curiga titip absen
        elif not scan and foto:
            status = "PERLU_VERIFIKASI"   # di foto kelas tapi tidak scan → mungkin lupa
        else:
            status = "TIDAK_HADIR"

        results.append({
            "nim":              nim,
            "status":           status,
            "scan_mandiri":     scan,
            "foto_kelas":       foto,
            "confidence_scan":  data["confidence_scan"],
            "confidence_foto":  data["confidence_foto"],
            "timestamp":        data["timestamp"],
        })

    # Urutkan: PRESENT → PERLU_VERIFIKASI → TIDAK_HADIR
    order = {"PRESENT": 0, "PERLU_VERIFIKASI": 1, "TIDAK_HADIR": 2}
    results.sort(key=lambda x: order[x["status"]])

    total        = len(results)
    present      = sum(1 for r in results if r["status"] == "PRESENT")
    perlu_ver    = sum(1 for r in results if r["status"] == "PERLU_VERIFIKASI")
    tidak_hadir  = sum(1 for r in results if r["status"] == "TIDAK_HADIR")

    return {
        "session_id":       session_id,
        "summary": {
            "total":           total,
            "present":         present,
            "perlu_verifikasi": perlu_ver,
            "tidak_hadir":     tidak_hadir,
        },
        "data": results,
    }
