from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from app.database import get_db
from app.auth.utils import require_role
import csv, io

router = APIRouter()

@router.get("/session/{session_id}/csv")
def export_session_csv(
    session_id: str,
    user=Depends(require_role("dosen", "admin")),
):
    """Export daftar hadir satu sesi ke CSV."""
    db  = get_db()
    res = (
        db.table("attendance")
        .select("nim, status, confidence, timestamp, mode")
        .eq("session_id", session_id)
        .order("timestamp")
        .execute()
    )

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=["nim","status","confidence","timestamp","mode"])
    writer.writeheader()
    writer.writerows(res.data)

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=absensi_{session_id}.csv"},
    )

@router.get("/summary")
def get_summary(user=Depends(require_role("admin"))):
    """Ringkasan statistik untuk admin dashboard."""
    db = get_db()
    students  = db.table("users").select("nim", count="exact").eq("role", "mahasiswa").execute()
    lecturers = db.table("users").select("nim", count="exact").eq("role", "dosen").execute()
    sessions  = db.table("sessions").select("id", count="exact").execute()
    attendance= db.table("attendance").select("id", count="exact").execute()

    return {
        "total_students":   students.count  or 0,
        "total_lecturers":  lecturers.count or 0,
        "total_sessions":   sessions.count  or 0,
        "total_attendance": attendance.count or 0,
    }
