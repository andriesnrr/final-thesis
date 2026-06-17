from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from app.database import get_db
from app.auth.utils import get_current_user
from app.ml.pipeline import extract_embedding

router = APIRouter()

@router.post("/")
async def enroll_face(
    file: UploadFile = File(...),
    user=Depends(get_current_user),
):
    """
    Upload foto wajah → ekstrak embedding → simpan ke Supabase.
    Bisa dipanggil berkali-kali (rata-rata embedding di sisi DB).
    Hanya mahasiswa yang bisa enroll dirinya sendiri.
    Admin bisa enroll siapapun.
    """
    db  = get_db()
    nim = user["nim"]

    image_bytes = await file.read()
    if len(image_bytes) == 0:
        raise HTTPException(status_code=400, detail="File gambar kosong")

    emb = extract_embedding(image_bytes)
    if emb is None:
        raise HTTPException(status_code=422, detail="Wajah tidak terdeteksi dalam gambar")

    # Simpan embedding ke tabel embeddings
    db.table("embeddings").insert({
        "nim": nim,
        "embedding": emb.tolist()[0],   # array 128 float
    }).execute()

    # Hitung berapa foto sudah di-enroll
    count_res = db.table("embeddings").select("id", count="exact").eq("nim", nim).execute()
    total = count_res.count or 0

    return {
        "message": "Embedding berhasil disimpan",
        "nim": nim,
        "total_photos": total,
    }

@router.delete("/reset")
def reset_enrollment(user=Depends(get_current_user)):
    """Hapus semua embedding milik user ini."""
    db  = get_db()
    nim = user["nim"]
    db.table("embeddings").delete().eq("nim", nim).execute()
    return {"message": f"Semua embedding untuk NIM {nim} telah dihapus"}

@router.get("/status")
def enrollment_status(user=Depends(get_current_user)):
    """Cek sudah berapa foto yang di-enroll."""
    db  = get_db()
    nim = user["nim"]
    res = db.table("embeddings").select("id", count="exact").eq("nim", nim).execute()
    return {"nim": nim, "total_photos": res.count or 0, "ready": (res.count or 0) >= 5}
