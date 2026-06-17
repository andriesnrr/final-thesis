from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Query
from app.database import get_db
from app.auth.utils import get_current_user, require_role
from app.ml.pipeline import predict, predict_all_faces
from app.config import settings
import uuid
from datetime import datetime

router = APIRouter()

# ─── Mode Mahasiswa: selfie → prediksi NIM sendiri ───────────────────────────
@router.post("/student")
async def recognize_student(
    file: UploadFile = File(...),
    session_id: str = Query(..., description="ID sesi presensi aktif"),
    user=Depends(get_current_user),
):
    """
    SUDUT PANDANG MAHASISWA:
    Mahasiswa upload selfie → sistem verifikasi identitas → catat presensi.
    """
    db = get_db()
    nim_login = user["nim"]

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="File gambar kosong")

    result = predict(image_bytes, threshold=settings.SECURE_THRESHOLD)

    if result["status"] == "WAJAH_TIDAK_TERDETEKSI":
        raise HTTPException(status_code=422, detail="Wajah tidak terdeteksi")

    # Pastikan wajah yang terdeteksi sesuai dengan NIM yang login
    if result["nim"] != nim_login:
        return {
            "status": "DITOLAK",
            "pesan": "Wajah tidak sesuai dengan akun yang login",
            "confidence": result["confidence"],
        }

    # Cek apakah sudah absen di sesi ini
    existing = (
        db.table("attendance")
        .select("id")
        .eq("session_id", session_id)
        .eq("nim", nim_login)
        .execute()
    )
    if existing.data:
        return {"status": "SUDAH_ABSEN", "pesan": "Anda sudah tercatat hadir di sesi ini"}

    # Simpan presensi
    db.table("attendance").insert({
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "nim": nim_login,
        "confidence": result["confidence"],
        "status": "HADIR",
        "timestamp": datetime.utcnow().isoformat(),
        "mode": "mahasiswa",
    }).execute()

    return {
        "status": "DITERIMA",
        "nim": nim_login,
        "confidence": result["confidence"],
        "pesan": "Presensi berhasil dicatat",
    }

# ─── Mode Dosen: foto kelas → deteksi semua wajah ────────────────────────────
@router.post("/lecturer")
async def recognize_class(
    file: UploadFile = File(...),
    session_id: str = Query(..., description="ID sesi presensi aktif"),
    user=Depends(require_role("dosen", "admin")),
):
    """
    SUDUT PANDANG DOSEN:
    Upload satu foto kelas → deteksi semua wajah → catat hadir otomatis.
    """
    db = get_db()

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="File gambar kosong")

    detections = predict_all_faces(image_bytes, threshold=settings.SECURE_THRESHOLD)

    if not detections:
        raise HTTPException(status_code=422, detail="Tidak ada wajah terdeteksi dalam foto")

    hasil = []
    inserted = 0

    for det in detections:
        if det["status"] != "DITERIMA" or not det["nim"]:
            hasil.append({"nim": None, "status": "TIDAK_DIKENAL",
                          "confidence": det["confidence"]})
            continue

        nim = det["nim"]
        # Cek apakah sudah ada record mode=dosen untuk sesi ini (hindari duplikat foto)
        existing_foto = (
            db.table("attendance")
            .select("id")
            .eq("session_id", session_id)
            .eq("nim", nim)
            .eq("mode", "dosen")
            .execute()
        )
        if existing_foto.data:
            hasil.append({"nim": nim, "status": "SUDAH_TERDETEKSI_DI_FOTO",
                          "confidence": det["confidence"]})
            continue

        # Insert record mode=dosen — dipakai untuk Verifikasi Dua Tingkat
        db.table("attendance").insert({
            "id": str(uuid.uuid4()),
            "session_id": session_id,
            "nim": nim,
            "confidence": det["confidence"],
            "status": "HADIR",
            "timestamp": datetime.utcnow().isoformat(),
            "mode": "dosen",
        }).execute()

        hasil.append({"nim": nim, "status": "HADIR", "confidence": det["confidence"]})
        inserted += 1

    return {
        "total_wajah_terdeteksi": len(detections),
        "total_hadir_baru": inserted,
        "detail": hasil,
    }
