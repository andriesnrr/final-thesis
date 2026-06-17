# Final Thesis — Sistem Presensi Wajah

**"Aplikasi Pengenalan Wajah untuk Kehadiran Kuliah Menggunakan Transfer Learning Teroptimasi"**

Sistem presensi berbasis wajah menggunakan MobileFaceNet (via InsightFace) + ANN classifier dengan novelty **Verifikasi Dua Tingkat**.

---

## Arsitektur

```
Frontend (Next.js)
    ↓
Backend (FastAPI + Python)
    ↓
MobileFaceNet → embedding 512-dim → ANN (ONNX) → NIM
    ↓
Supabase (PostgreSQL)
```

## Hasil Training

| Metric | Nilai |
|---|---|
| Mean CV Accuracy | 94.52% |
| Best Fold | 96.77% |
| SECURE_THRESHOLD (FP=0) | 0.92 |

## Cara Jalankan

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

### Frontend
```bash
npm install
npm run dev
```

## Catatan Model

Model ONNX tidak disertakan di repo (file besar). Download dari:
- `backend/app/ml/models/face_ann_model.onnx`
- `backend/app/ml/models/label_encoder.pkl`

Letakkan di `backend/app/ml/models/`.
