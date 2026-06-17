"""
Pipeline inferensi wajah — BENAR menggunakan InsightFace untuk embedding 512-dim
yang konsisten dengan proses training di Kaggle.

Alur:
  bytes gambar
    → MTCNN / InsightFace detect wajah
    → InsightFace ArcFace → embedding 512-dim
    → ANN ONNX classifier → prediksi NIM + confidence
"""
import io
from app.config import settings

# ─── Optional ML imports ──────────────────────────────────────────────────────
try:
    import pickle
    import numpy as np
    import cv2
    import onnxruntime as ort
    from PIL import Image
    ML_AVAILABLE = True
except ImportError as _e:
    ML_AVAILABLE = False
    _MISSING = str(_e)

# ─── Singleton models ─────────────────────────────────────────────────────────
_ort_sess      = None   # ANN ONNX classifier
_label_encoder = None   # LabelEncoder sklearn
_face_app      = None   # InsightFace FaceAnalysis (ArcFace feature extractor)

def _load_models():
    global _ort_sess, _label_encoder, _face_app
    if not ML_AVAILABLE:
        return

    import os

    # 1) ANN ONNX classifier
    if os.path.exists(settings.ONNX_MODEL_PATH):
        _ort_sess = ort.InferenceSession(
            settings.ONNX_MODEL_PATH,
            providers=["CPUExecutionProvider"],
        )
        print(f"[ML] ANN model loaded: {settings.ONNX_MODEL_PATH}")

    # 2) Label encoder
    if os.path.exists(settings.LABEL_ENCODER_PATH):
        with open(settings.LABEL_ENCODER_PATH, "rb") as f:
            _label_encoder = pickle.load(f)
        print(f"[ML] Label encoder: {len(_label_encoder.classes_)} kelas")

    # 3) InsightFace — sama persis dengan training di Kaggle
    try:
        from insightface.app import FaceAnalysis
        _face_app = FaceAnalysis(
            name="buffalo_sc",          # model ringan: SCRFD det + MobileFaceNet rec
            providers=["CPUExecutionProvider"],
        )
        _face_app.prepare(ctx_id=0, det_size=(640, 640))
        print("[ML] InsightFace (buffalo_sc) loaded — embedding 512-dim siap")
    except Exception as e:
        _face_app = None
        print(f"[ML] InsightFace tidak tersedia: {e}")
        print("[ML] Fallback: embedding dummy (prediksi tidak akurat)")

_load_models()

# ─── Helpers ──────────────────────────────────────────────────────────────────
def _bytes_to_bgr(image_bytes: bytes) -> np.ndarray:
    """Konversi bytes → BGR numpy array (format InsightFace)."""
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    arr = np.array(img, dtype=np.uint8)
    return cv2.cvtColor(arr, cv2.COLOR_RGB2BGR)

def _extract_embedding_insightface(img_bgr: np.ndarray) -> tuple[np.ndarray | None, list]:
    """
    InsightFace → detect + embedding 512-dim.
    Return: (embedding_512dim, list_of_all_faces)
    Pilih wajah dengan det_score tertinggi (wajah paling depan/jelas).
    """
    faces = _face_app.get(img_bgr)
    if not faces:
        return None, []
    # Pilih wajah confidence tertinggi
    best = max(faces, key=lambda f: f.det_score)
    # PENTING: pakai raw embedding (norm ~18), bukan normed_embedding (norm=1.0)
    # Training di Kaggle menggunakan face.embedding, bukan face.normed_embedding
    emb  = best.embedding.astype(np.float32).reshape(1, -1)  # (1, 512)
    return emb, faces

def _extract_embedding_fallback(img_bgr: np.ndarray) -> np.ndarray | None:
    """
    Fallback bila InsightFace tidak tersedia.
    Center-crop + resize 112×112 → flatten → pad ke 512-dim.
    PERHATIAN: hasil prediksi tidak akurat, hanya untuk demo UI.
    """
    h, w = img_bgr.shape[:2]
    side  = min(h, w)
    y0    = (h - side) // 2
    x0    = (w - side) // 2
    face  = img_bgr[y0:y0+side, x0:x0+side]
    face  = cv2.resize(face, (112, 112)).astype(np.float32)
    face  = (face - 127.5) / 128.0
    flat  = face.flatten()[:512]
    if len(flat) < 512:
        flat = np.pad(flat, (0, 512 - len(flat)))
    return flat.reshape(1, 512)

# ─── Public API ───────────────────────────────────────────────────────────────
def extract_embedding(image_bytes: bytes) -> np.ndarray | None:
    """
    Bytes gambar → embedding 512-dim.
    Return None jika wajah tidak terdeteksi.
    """
    if not ML_AVAILABLE or _ort_sess is None:
        return None
    img_bgr = _bytes_to_bgr(image_bytes)
    if _face_app is not None:
        emb, _ = _extract_embedding_insightface(img_bgr)
        return emb
    else:
        return _extract_embedding_fallback(img_bgr)


def predict(image_bytes: bytes, threshold: float | None = None) -> dict:
    """
    Pipeline lengkap (mode mahasiswa): bytes → NIM + confidence + status.

    Returns:
        {
            "nim":        str | None,
            "confidence": float,
            "status":     "DITERIMA" | "DITOLAK" | "WAJAH_TIDAK_TERDETEKSI" | "MODEL_TIDAK_TERSEDIA",
            "all_proba":  list[float],
        }
    """
    if not ML_AVAILABLE or _ort_sess is None or _label_encoder is None:
        return {"nim": None, "confidence": 0.0,
                "status": "MODEL_TIDAK_TERSEDIA", "all_proba": []}

    thr     = threshold if threshold is not None else settings.SECURE_THRESHOLD
    img_bgr = _bytes_to_bgr(image_bytes)

    # Embedding
    if _face_app is not None:
        emb, faces = _extract_embedding_insightface(img_bgr)
        if emb is None:
            return {"nim": None, "confidence": 0.0,
                    "status": "WAJAH_TIDAK_TERDETEKSI", "all_proba": []}
    else:
        emb = _extract_embedding_fallback(img_bgr)

    # ANN inference
    input_name = _ort_sess.get_inputs()[0].name
    proba      = _ort_sess.run(None, {input_name: emb})[0][0]  # (31,)

    confidence = float(np.max(proba))
    pred_idx   = int(np.argmax(proba))
    pred_nim   = str(_label_encoder.classes_[pred_idx])

    if confidence >= thr:
        return {"nim": pred_nim, "confidence": confidence,
                "status": "DITERIMA", "all_proba": proba.tolist()}
    else:
        return {"nim": None, "confidence": confidence,
                "status": "DITOLAK", "all_proba": proba.tolist()}


def predict_all_faces(image_bytes: bytes, threshold: float | None = None) -> list[dict]:
    """
    Mode DOSEN: foto kelas → deteksi SEMUA wajah → daftar NIM hadir.
    Tiap wajah diproses independen dengan embedding InsightFace 512-dim.
    """
    if not ML_AVAILABLE or _ort_sess is None or _label_encoder is None:
        return []

    thr     = threshold if threshold is not None else settings.SECURE_THRESHOLD
    img_bgr = _bytes_to_bgr(image_bytes)

    if _face_app is not None:
        faces = _face_app.get(img_bgr)
    else:
        # Fallback: proses sebagai satu wajah
        single = predict(image_bytes, thr)
        return [single] if single["status"] == "DITERIMA" else []

    if not faces:
        return []

    results    = []
    input_name = _ort_sess.get_inputs()[0].name

    for face in faces:
        # Raw embedding — konsisten dengan training
        emb  = face.embedding.astype(np.float32).reshape(1, -1)
        proba = _ort_sess.run(None, {input_name: emb})[0][0]

        confidence = float(np.max(proba))
        pred_idx   = int(np.argmax(proba))
        pred_nim   = str(_label_encoder.classes_[pred_idx])
        bbox       = face.bbox.astype(int).tolist()  # [x1,y1,x2,y2]

        results.append({
            "nim":        pred_nim if confidence >= thr else None,
            "confidence": confidence,
            "status":     "DITERIMA" if confidence >= thr else "DITOLAK",
            "bbox":       bbox,
            "det_score":  float(face.det_score),
        })

    return results
