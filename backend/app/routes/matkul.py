from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.database import get_db
from app.auth.utils import require_role, get_current_user
import uuid
from datetime import datetime

router = APIRouter()

class MatkulCreate(BaseModel):
    kode:       str
    nama:       str
    sks:        int = 3
    semester:   int = 1
    nim_dosen:  str | None = None

# ─── List semua mata kuliah ───────────────────────────────────────────────────
@router.get("/")
def list_matkul(user=Depends(get_current_user)):
    db  = get_db()
    res = db.table("mata_kuliah").select("*").order("nama").execute()
    return res.data

# ─── Tambah mata kuliah ───────────────────────────────────────────────────────
@router.post("/", status_code=201)
def create_matkul(body: MatkulCreate, user=Depends(require_role("admin"))):
    db = get_db()
    existing = db.table("mata_kuliah").select("kode").eq("kode", body.kode).execute()
    if existing.data:
        raise HTTPException(409, "Kode mata kuliah sudah ada")
    db.table("mata_kuliah").insert({
        "id":         str(uuid.uuid4()),
        "kode":       body.kode,
        "nama":       body.nama,
        "sks":        body.sks,
        "semester":   body.semester,
        "nim_dosen":  body.nim_dosen,
        "created_at": datetime.utcnow().isoformat(),
    }).execute()
    return {"message": "Mata kuliah ditambahkan", "kode": body.kode}

# ─── Hapus mata kuliah ────────────────────────────────────────────────────────
@router.delete("/{kode}")
def delete_matkul(kode: str, user=Depends(require_role("admin"))):
    db = get_db()
    db.table("mata_kuliah").delete().eq("kode", kode).execute()
    return {"message": f"Mata kuliah {kode} dihapus"}
