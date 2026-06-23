# =============================================================================
# KAGGLE NOTEBOOK - Face Recognition Presensi Mahasiswa UISI
# Judul : Optimasi Hyperparameter ANN dengan Random Search berbasis
#         MobileFaceNet untuk Sistem Presensi Mahasiswa
# Nama  : Andries Nauvalentin Roestam | NIM: 3012210008
# Univ  : Universitas Internasional Semen Indonesia
# Framework: TensorFlow 2.x (murni - tanpa PyTorch)
# Evaluasi : Stratified 5-Fold Cross-Validation
# =============================================================================

# ==== CELL 1: Install Dependencies ====
# !pip install mtcnn insightface onnx onnxruntime tf2onnx \
#              opencv-python scikit-learn matplotlib seaborn tqdm -q

# ==== CELL 2: Import Libraries ====
import os, time, random, warnings, pickle
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from PIL import Image, ImageEnhance
from tqdm import tqdm
from pathlib import Path
import cv2

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers, callbacks, optimizers

from mtcnn import MTCNN as MTCNN_TF
from insightface.app import FaceAnalysis

from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import StratifiedKFold
from sklearn.metrics import (accuracy_score, precision_score,
                              recall_score, f1_score,
                              confusion_matrix, classification_report)
from sklearn.manifold import TSNE

import onnx, onnxruntime as ort
import tf2onnx

warnings.filterwarnings('ignore')
SEED = 42
random.seed(SEED); np.random.seed(SEED); tf.random.set_seed(SEED)

gpus = tf.config.list_physical_devices('GPU')
if gpus:
    for gpu in gpus:
        tf.config.experimental.set_memory_growth(gpu, True)

print(f"TensorFlow : {tf.__version__}")
print(f"GPU        : {len(gpus)} device(s)")

# ==== CELL 3: Konfigurasi ====
OUTPUT_PATH    = "/kaggle/working"
EMBED_PATH     = os.path.join(OUTPUT_PATH, "embeddings_original.npz")
AUG_EMBED_PATH = os.path.join(OUTPUT_PATH, "embeddings_augmented.npz")
CSV_PATH       = os.path.join(OUTPUT_PATH, "dataset_metadata.csv")
MODEL_PATH     = os.path.join(OUTPUT_PATH, "best_ann_model.keras")
ONNX_PATH      = os.path.join(OUTPUT_PATH, "face_ann_model.onnx")
LE_PATH        = os.path.join(OUTPUT_PATH, "label_encoder.pkl")

IMG_SIZE        = 112
EMBED_DIM       = 128        # akan di-update otomatis setelah model init
N_FOLDS         = 5
AUG_PER_IMG     = 2
TARGET_ACC      = 0.95
TARGET_INFER    = 1000
FORCE_REEXTRACT = False      # Set True untuk paksa ekstraksi ulang (hapus cache lama)

# Auto-detect DATASET_PATH dari /kaggle/input/ (rekursif)
def find_dataset_path():
    """Cari folder yang langsung berisi subfolder NIM (10 digit)."""
    kaggle_input = Path("/kaggle/input")
    if not kaggle_input.exists():
        return None
    # Cari semua folder yang isinya adalah folder NIM (10 digit angka)
    for dirpath in sorted(kaggle_input.rglob("*")):
        if not dirpath.is_dir():
            continue
        try:
            subdirs = [d for d in dirpath.iterdir() if d.is_dir()]
            nim_dirs = [d for d in subdirs
                        if d.name.isdigit() and len(d.name) == 10]
            if len(nim_dirs) >= 5:   # minimal 5 folder NIM ditemukan
                print(f"Dataset ditemukan: {dirpath}")
                print(f"Jumlah NIM folder: {len(subdirs)}")
                return str(dirpath)
        except PermissionError:
            continue
    return None

DATASET_PATH = find_dataset_path()
if DATASET_PATH is None:
    print("Dataset TIDAK ditemukan! Isi /kaggle/input/:")
    for p in sorted(Path("/kaggle/input").rglob("*"))[:40]:
        print(f"  {p}")
    raise FileNotFoundError("Tambahkan dataset ke notebook via Settings -> Add Data")
else:
    print(f"DATASET_PATH : {DATASET_PATH}")



# ==== CELL 4: Eksplorasi Dataset ====
class_dirs   = sorted([d for d in Path(DATASET_PATH).iterdir() if d.is_dir()])
photo_counts = {d.name: len(list(d.glob("*.jpg"))) for d in class_dirs}

print(f"Total kelas  : {len(class_dirs)} mahasiswa")
print(f"Total foto   : {sum(photo_counts.values())}")
print(f"Foto/orang   : min={min(photo_counts.values())}, "
      f"max={max(photo_counts.values())}, "
      f"mean={np.mean(list(photo_counts.values())):.1f}")

fig, ax = plt.subplots(figsize=(14, 4))
ax.bar(range(len(photo_counts)), list(photo_counts.values()), color='steelblue')
ax.axhline(30, color='red', linestyle='--', label='Target 30 foto')
ax.set_title("Distribusi Foto per Mahasiswa")
ax.set_xlabel("Mahasiswa (index)"); ax.set_ylabel("Jumlah Foto")
ax.legend(); plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/distribusi_dataset.png", dpi=150); plt.show()

fig, axes = plt.subplots(2, 5, figsize=(15, 6))
for i, ax in enumerate(axes.flatten()):
    if i >= len(class_dirs): ax.axis('off'); continue
    img = Image.open(sorted(class_dirs[i].glob("*.jpg"))[0])
    ax.imshow(img); ax.set_title(class_dirs[i].name, fontsize=7); ax.axis('off')
plt.suptitle("Sample Foto per Mahasiswa"); plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/sample_dataset.png", dpi=150); plt.show()

# ==== CELL 5: Inisialisasi MTCNN + MobileFaceNet ====
mtcnn_det = MTCNN_TF()
print("MTCNN (TF)     : ready")

fa = FaceAnalysis(name='buffalo_sc',
                  providers=['CUDAExecutionProvider', 'CPUExecutionProvider'])
fa.prepare(ctx_id=0 if len(gpus) > 0 else -1, det_size=(640, 640))
rec_model = fa.models['recognition']

# Deteksi EMBED_DIM otomatis dari model (bisa 128 atau 512)
_dummy = np.zeros((IMG_SIZE, IMG_SIZE, 3), dtype=np.uint8)
EMBED_DIM = int(rec_model.get_feat(_dummy[:, :, ::-1]).squeeze().shape[0])
print(f"MobileFaceNet  : ready (embedding {EMBED_DIM}-dim)")


def crop_align(img_rgb, margin_ratio=0.1):
    """
    MTCNN detect -> align (eye keypoints) -> crop -> resize 112x112.
    Return: uint8 RGB (0-255). Normalisasi dilakukan INTERNAL oleh insightface.
    """
    results = mtcnn_det.detect_faces(img_rgb)
    if not results:
        return None
    det = max(results, key=lambda x: x['confidence'])
    x, y, w, h = det['box']
    kp = det['keypoints']
    left_eye  = np.array(kp['left_eye'],  dtype=np.float32)
    right_eye = np.array(kp['right_eye'], dtype=np.float32)
    angle  = np.degrees(np.arctan2(right_eye[1]-left_eye[1],
                                   right_eye[0]-left_eye[0]))
    center = (int((left_eye[0] + right_eye[0]) / 2),
              int((left_eye[1] + right_eye[1]) / 2))
    M      = cv2.getRotationMatrix2D(center, angle, 1.0)
    aligned = cv2.warpAffine(img_rgb, M, (img_rgb.shape[1], img_rgb.shape[0]))
    margin = int(max(w, h) * margin_ratio)
    x1, y1 = max(0, x-margin), max(0, y-margin)
    x2, y2 = min(aligned.shape[1], x+w+margin), min(aligned.shape[0], y+h+margin)
    face = aligned[y1:y2, x1:x2]
    if face.size == 0:
        return None
    return cv2.resize(face, (IMG_SIZE, IMG_SIZE))   # uint8 RGB (0-255)

def get_embedding(face_uint8_rgb):
    """
    MobileFaceNet via insightface.
    Input : uint8 RGB (0-255), shape (112, 112, 3)
    Output: EMBED_DIM-dim embedding float32
    insightface get_feat() melakukan normalisasi internal: (x-127.5)/127.5
    """
    face_bgr = face_uint8_rgb[:, :, ::-1].copy()  # RGB -> BGR, uint8
    emb = rec_model.get_feat(face_bgr)             # insightface normalize sendiri
    return emb.squeeze().astype(np.float32)

def extract_from_path(img_path, verbose=False):
    """
    Full pipeline dengan 3-lapis fallback. TIDAK pernah return None.
    Fallback 1: MTCNN + align + MobileFaceNet  (ideal)
    Fallback 2: cv2 read + resize langsung     (jika PIL/MTCNN gagal)
    Fallback 3: PIL crop tengah + resize        (jika cv2 gagal)
    """
    img_path = str(img_path)

    # === Fallback 1: Pipeline lengkap (MTCNN + crop_align) ===
    try:
        img_rgb = np.array(Image.open(img_path).convert('RGB'))
        face    = crop_align(img_rgb)
        if face is None:
            face = cv2.resize(img_rgb, (IMG_SIZE, IMG_SIZE))
        return get_embedding(face)
    except Exception as e1:
        if verbose:
            print(f"  [F1-fail] {Path(img_path).name}: {type(e1).__name__}: {e1}")

    # === Fallback 2: OpenCV direct read + resize (bypass PIL) ===
    try:
        img_bgr = cv2.imread(img_path)
        if img_bgr is not None:
            img_rgb2 = cv2.resize(img_bgr, (IMG_SIZE, IMG_SIZE))[:, :, ::-1]
            return get_embedding(img_rgb2.copy())
        raise ValueError("cv2.imread returned None")
    except Exception as e2:
        if verbose:
            print(f"  [F2-fail] {Path(img_path).name}: {type(e2).__name__}: {e2}")

    # === Fallback 3: PIL center crop (abaikan MTCNN sepenuhnya) ===
    try:
        pil_img = Image.open(img_path).convert('RGB')
        w, h    = pil_img.size
        side    = min(w, h)
        left    = (w - side) // 2
        top     = (h - side) // 2
        cropped = pil_img.crop((left, top, left+side, top+side))
        face    = np.array(cropped.resize((IMG_SIZE, IMG_SIZE)))
        return get_embedding(face)
    except Exception as e3:
        if verbose:
            print(f"  [F3-fail] {Path(img_path).name}: {type(e3).__name__}: {e3}")

    # Tidak seharusnya sampai sini, tapi biarkan di-skip daripada crash
    print(f"  [ALL-FAIL] {Path(img_path).name} — file mungkin corrupt")
    return None


# ==== CELL 5b: Debug - Test 1 Gambar ====
test_img = sorted(class_dirs[0].glob("*.jpg"))[0] if class_dirs else None
if test_img:
    print(f"Test gambar : {test_img}")
    emb_test = extract_from_path(str(test_img), verbose=True)
    if emb_test is not None:
        print(f"[OK] Embedding shape={emb_test.shape}, mean={emb_test.mean():.4f}")
    else:
        print("[GAGAL] Ada error di step-by-step:")
        try:
            img_rgb = np.array(Image.open(test_img).convert('RGB'))
            print(f"  PIL OK       : {img_rgb.shape} dtype={img_rgb.dtype}")
            faces = mtcnn_det.detect_faces(img_rgb)
            print(f"  MTCNN OK     : {len(faces)} wajah")
            face  = crop_align(img_rgb)
            print(f"  crop_align   : {face.shape if face is not None else None}")
            if face is None:
                face = cv2.resize(img_rgb, (IMG_SIZE, IMG_SIZE))
            emb = get_embedding(face)
            print(f"  get_embedding : {emb.shape}")
        except Exception as e:
            import traceback; traceback.print_exc()


# ==== CELL 6: Ekstraksi Embedding Semua Gambar + CSV Metadata ====

# Hapus cache lama jika FORCE_REEXTRACT = True
if FORCE_REEXTRACT:
    for _f in [EMBED_PATH, CSV_PATH, AUG_EMBED_PATH]:
        if os.path.exists(_f):
            os.remove(_f)
            print(f"[FORCE] Hapus cache: {_f}")

def cache_is_valid():
    """Cek apakah cache tersimpan valid (non-empty) dan tidak di-force reextract."""
    if FORCE_REEXTRACT:
        return False
    if not (os.path.exists(EMBED_PATH) and os.path.exists(CSV_PATH)):
        return False
    try:
        data = np.load(EMBED_PATH, allow_pickle=True)
        if len(data['X']) == 0:
            return False
        df = pd.read_csv(CSV_PATH)
        if df.empty or len(df.columns) == 0:
            return False
        return True
    except Exception:
        return False

if cache_is_valid():
    print("Loading saved embeddings & metadata...")
    data       = np.load(EMBED_PATH, allow_pickle=True)
    X_all      = data['X']
    y_raw_all  = data['y']
    paths_all  = data['paths']
    meta_df    = pd.read_csv(CSV_PATH)
    print(f"Loaded {len(X_all)} embeddings dari cache.")
else:
    # Hapus cache lama yang mungkin rusak/kosong
    for f in [EMBED_PATH, CSV_PATH]:
        if os.path.exists(f):
            os.remove(f)
            print(f"Hapus cache lama: {f}")

    print("Extracting embeddings (MTCNN + MobileFaceNet)...")
    X_list, y_list, path_list, skipped = [], [], [], 0
    rows = []

    for cls_dir in tqdm(class_dirs, desc="Classes"):
        nim = cls_dir.name
        for img_path in sorted(cls_dir.glob("*.jpg")):
            emb = extract_from_path(img_path)
            rel = f"{nim}/{img_path.name}"
            if emb is not None:
                X_list.append(emb)
                y_list.append(nim)
                path_list.append(str(img_path))
                rows.append({'image_path': rel, 'label': nim})
            else:
                skipped += 1
                print(f"  [SKIP] {rel}")

    X_all     = np.array(X_list,    dtype=np.float32)
    y_raw_all = np.array(y_list)
    paths_all = np.array(path_list)
    meta_df   = pd.DataFrame(rows)

    np.savez(EMBED_PATH, X=X_all, y=y_raw_all, paths=paths_all)
    meta_df.to_csv(CSV_PATH, index=False)
    print(f"\nTotal: {len(X_all)} embedding | Skipped: {skipped}")


print(f"Embedding shape : {X_all.shape}")
print(f"\nDataset Metadata (5 baris pertama):")
print(meta_df.head())

# ==== CELL 7: Label Encoding ====
le = LabelEncoder()
y_all       = le.fit_transform(y_raw_all)
NUM_CLASSES = len(le.classes_)
print(f"Jumlah kelas: {NUM_CLASSES}")
print(f"Contoh kelas: {le.classes_[:5].tolist()}")

with open(LE_PATH, 'wb') as f:
    pickle.dump(le, f)
print(f"Label encoder disimpan: {LE_PATH}")

# ==== CELL 7b: Augmentasi Pipeline (PIL/NumPy) ====
# Sesuai BAB III 3.5: flip 50%, rotasi +-10deg, jitter +-0.1
# Augmentasi dilakukan PER-FOLD hanya untuk training set

def augment_pil(pil_img):
    """
    Augmentasi sesuai BAB III 3.6:
    - Horizontal flip  : 50%
    - Rotasi           : ±15 derajat
    - Width/Height shift: ±10%
    - Brightness       : ±20% (range [0.8, 1.2])
    - Zoom             : ±10%
    """
    w, h = pil_img.size
    # Horizontal flip 50%
    if random.random() < 0.5:
        pil_img = pil_img.transpose(Image.FLIP_LEFT_RIGHT)
    # Rotasi ±15 derajat
    pil_img = pil_img.rotate(random.uniform(-15, 15), resample=Image.BILINEAR)
    # Width shift ±10%
    dx = int(random.uniform(-0.1, 0.1) * w)
    dy = int(random.uniform(-0.1, 0.1) * h)
    pil_img = pil_img.transform(pil_img.size, Image.AFFINE, (1, 0, dx, 0, 1, dy))
    # Brightness ±20%
    factor = random.uniform(0.8, 1.2)
    pil_img = ImageEnhance.Brightness(pil_img).enhance(factor)
    # Zoom ±10%
    zoom = random.uniform(0.9, 1.1)
    new_w, new_h = int(w * zoom), int(h * zoom)
    pil_img = pil_img.resize((new_w, new_h), Image.BILINEAR)
    # Crop atau pad kembali ke ukuran asli
    if zoom > 1:
        left = (new_w - w) // 2
        top  = (new_h - h) // 2
        pil_img = pil_img.crop((left, top, left + w, top + h))
    else:
        canvas = Image.new('RGB', (w, h), (0, 0, 0))
        left = (w - new_w) // 2
        top  = (h - new_h) // 2
        canvas.paste(pil_img, (left, top))
        pil_img = canvas
    return pil_img

def augment_embeddings(train_paths, n_aug=AUG_PER_IMG):
    """
    Generate augmented embeddings untuk training fold.
    Hanya dipanggil untuk training set, bukan validation.
    """
    X_aug, y_aug = [], []
    for img_path in train_paths:
        nim = Path(img_path).parent.name
        try:
            orig_img = Image.open(img_path).convert('RGB')
            for _ in range(n_aug):
                aug_img = augment_pil(orig_img)
                img_rgb = np.array(aug_img)
                face    = crop_align(img_rgb)          # uint8 RGB
                if face is None:
                    face = cv2.resize(img_rgb, (IMG_SIZE, IMG_SIZE))
                emb = get_embedding(face)
                X_aug.append(emb)
                y_aug.append(le.transform([nim])[0])
        except Exception:
            pass
    return (np.array(X_aug, dtype=np.float32),
            np.array(y_aug, dtype=np.int32))

# ==== CELL 7c: t-SNE Visualization Embedding ====
print("\nt-SNE visualization...")
tsne   = TSNE(n_components=2, random_state=SEED, perplexity=30, n_iter=1000)
n_viz  = min(len(X_all), 500)
X_tsne = tsne.fit_transform(X_all[:n_viz])

fig, ax = plt.subplots(figsize=(12, 9))
sc = ax.scatter(X_tsne[:, 0], X_tsne[:, 1],
                c=y_all[:n_viz], cmap='tab20', alpha=0.7, s=30)
ax.set_title(f"t-SNE Embedding MobileFaceNet ({EMBED_DIM}-dim)\nSetiap warna = 1 mahasiswa")
ax.set_xlabel("t-SNE Dim 1"); ax.set_ylabel("t-SNE Dim 2")
plt.colorbar(sc, ax=ax, label='Class index')
plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/tsne_embedding.png", dpi=150); plt.show()

print("\nPart 1 selesai. Lanjutkan ke Part 2.")
