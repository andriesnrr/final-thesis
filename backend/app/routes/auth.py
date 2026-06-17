from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from app.database import get_db
from app.auth.utils import verify_password, hash_password, create_access_token, require_role, get_current_user

router = APIRouter()

class RegisterRequest(BaseModel):
    nim: str
    nama: str
    password: str
    role: str = "mahasiswa"   # mahasiswa | dosen | admin

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    nama: str

# ─── Login ────────────────────────────────────────────────────────────────────
@router.post("/login", response_model=TokenResponse)
def login(form: OAuth2PasswordRequestForm = Depends()):
    db = get_db()
    res = db.table("users").select("*").eq("nim", form.username).single().execute()

    if not res.data:
        raise HTTPException(status_code=401, detail="NIM atau password salah")

    user = res.data
    if not verify_password(form.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="NIM atau password salah")

    token = create_access_token({"sub": user["nim"], "role": user["role"]})
    return TokenResponse(access_token=token, role=user["role"], nama=user["nama"])

# ─── Register ─────────────────────────────────────────────────────────────────
@router.post("/register", status_code=201)
def register(body: RegisterRequest):
    db = get_db()
    # Cek duplikat
    existing = db.table("users").select("nim").eq("nim", body.nim).execute()
    if existing.data:
        raise HTTPException(status_code=409, detail="NIM sudah terdaftar")

    db.table("users").insert({
        "nim": body.nim,
        "nama": body.nama,
        "password_hash": hash_password(body.password),
        "role": body.role,
    }).execute()

    return {"message": "Registrasi berhasil", "nim": body.nim}

# ─── Admin: list semua user ───────────────────────────────────────────────────
@router.get("/users")
def list_users(
    role: str | None = Query(None, description="Filter by role"),
    user=Depends(require_role("admin")),
):
    db = get_db()
    q  = db.table("users").select("nim,nama,role,created_at")
    if role:
        q = q.eq("role", role)
    res = q.order("created_at", desc=True).execute()
    return res.data

# ─── Admin: hapus user ────────────────────────────────────────────────────────
@router.delete("/users/{nim}")
def delete_user(nim: str, user=Depends(require_role("admin"))):
    db = get_db()
    db.table("users").delete().eq("nim", nim).execute()
    return {"message": f"User {nim} dihapus"}

# ─── Profil diri sendiri ──────────────────────────────────────────────────────
@router.get("/me")
def get_me(user=Depends(get_current_user)):
    db  = get_db()
    res = db.table("users").select("nim,nama,role,created_at").eq("nim", user["nim"]).single().execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="User tidak ditemukan")
    return res.data
