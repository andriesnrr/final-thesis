from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.database import get_db
from app.auth.utils import require_role
from app.config import settings

router = APIRouter()

class ConfigUpdate(BaseModel):
    threshold: float | None = None

# ─── Ambil konfigurasi sistem ─────────────────────────────────────────────────
@router.get("/")
def get_config(user=Depends(require_role("admin"))):
    return {
        "threshold":    settings.SECURE_THRESHOLD,
        "model_loaded": True,
        "version":      "1.0.0",
    }

# ─── Update threshold ─────────────────────────────────────────────────────────
@router.patch("/threshold")
def update_threshold(body: ConfigUpdate, user=Depends(require_role("admin"))):
    if body.threshold is None:
        raise HTTPException(400, "threshold wajib diisi")
    if not 0.0 <= body.threshold <= 1.0:
        raise HTTPException(400, "threshold harus antara 0.0 – 1.0")
    settings.SECURE_THRESHOLD = body.threshold
    return {"message": "Threshold diperbarui", "threshold": body.threshold}
