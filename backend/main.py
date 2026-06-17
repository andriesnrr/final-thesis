from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routes import auth, enroll, recognize, attendance, report, admin_config, matkul

app = FastAPI(
    title="Presensi Face Recognition API",
    description="Backend sistem presensi berbasis pengenalan wajah - UISI",
    version="1.0.0",
)

# ─── CORS ────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routers ─────────────────────────────────────────────────────────────────
app.include_router(auth.router,         prefix="/api/auth",         tags=["Auth"])
app.include_router(enroll.router,       prefix="/api/enroll",       tags=["Enrollment"])
app.include_router(recognize.router,    prefix="/api/recognize",    tags=["Recognition"])
app.include_router(attendance.router,   prefix="/api/attendance",   tags=["Attendance"])
app.include_router(report.router,       prefix="/api/report",       tags=["Report"])
app.include_router(admin_config.router, prefix="/api/admin/config", tags=["Admin Config"])
app.include_router(matkul.router,       prefix="/api/matkul",       tags=["Mata Kuliah"])

@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "service": "Presensi Face Recognition API"}

@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy", "threshold": settings.SECURE_THRESHOLD}
