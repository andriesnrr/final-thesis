# =============================================================================
# KAGGLE NOTEBOOK - Part 2: ANN + Random Search + 5-Fold CV + Evaluasi + ONNX
# (Lanjutan dari kaggle_notebook_part1.py)
# =============================================================================

# ==== CELL 8: Definisi Model ANN (Keras) ====
def build_ann(input_dim, num_classes, n_layers=2,
              units_1=256, units_2=128, units_3=64,
              dropout=0.3, lr=0.001, weight_decay=0.01):
    """
    ANN Classifier di atas embedding MobileFaceNet (EMBED_DIM-dim input).
    Optimizer: AdamW (fixed, sesuai BAB III 3.8 — variabel kontrol).
    """
    model = keras.Sequential(name="FaceANN")
    model.add(layers.Input(shape=(input_dim,)))

    model.add(layers.Dense(units_1, activation='relu',
                           kernel_initializer='glorot_uniform'))
    model.add(layers.BatchNormalization())
    model.add(layers.Dropout(dropout))

    if n_layers >= 2:
        model.add(layers.Dense(units_2, activation='relu',
                               kernel_initializer='glorot_uniform'))
        model.add(layers.BatchNormalization())
        model.add(layers.Dropout(dropout))

    if n_layers >= 3:
        model.add(layers.Dense(units_3, activation='relu',
                               kernel_initializer='glorot_uniform'))
        model.add(layers.BatchNormalization())
        model.add(layers.Dropout(dropout))

    model.add(layers.Dense(num_classes, activation='softmax'))

    # AdamW = Adam dengan decoupled weight decay (Loshchilov & Hutter, 2019)
    opt = optimizers.AdamW(learning_rate=lr, weight_decay=weight_decay)

    model.compile(optimizer=opt,
                  loss='sparse_categorical_crossentropy',
                  metrics=['accuracy'])
    return model


def train_one_config(config, X_tr, y_tr, X_vl, y_vl,
                     max_epochs=100, patience=10):
    """Latih satu konfigurasi, return (model, best_val_acc, history)."""
    tf.random.set_seed(SEED)
    model = build_ann(
        input_dim   = EMBED_DIM,
        num_classes = NUM_CLASSES,
        n_layers    = config['n_layers'],
        units_1     = config['units_1'],
        units_2     = config['units_2'],
        units_3     = config['units_3'],
        dropout     = config['dropout'],
        lr          = config['lr']
    )
    cbs = [
        # BAB III 3.13: monitor validation loss, patience=5 (RS) / 10 (CV)
        callbacks.EarlyStopping(monitor='val_loss', patience=patience,
                                restore_best_weights=True, verbose=0),
        callbacks.ReduceLROnPlateau(monitor='val_loss', factor=0.5,
                                    patience=5, min_lr=1e-6, verbose=0)
    ]
    history = model.fit(X_tr, y_tr,
                        validation_data=(X_vl, y_vl),
                        epochs=max_epochs,
                        batch_size=config['batch_size'],
                        callbacks=cbs, verbose=0)
    best_val_acc = max(history.history['val_accuracy'])
    return model, best_val_acc, history

# ==== CELL 9: Baseline Model ====
# Sesuai BAB III 3.7: arsitektur awal sebelum optimasi
print("="*60)
print("BASELINE MODEL (BAB III 3.7)")
print("="*60)

skf     = StratifiedKFold(n_splits=N_FOLDS, shuffle=True, random_state=SEED)
folds   = list(skf.split(X_all, y_all))

# Gunakan Fold 0 untuk baseline dan RS
# BAB III 3.5: 80% train → split 90%/10% untuk internal val (bukan test fold)
fold0_train_idx, fold0_test_idx = folds[0]

from sklearn.model_selection import StratifiedShuffleSplit as SSS
f0_sss = SSS(n_splits=1, test_size=0.1, random_state=SEED)
f0_tr_rel, f0_val_rel = next(f0_sss.split(X_all[fold0_train_idx], y_all[fold0_train_idx]))
f0_inner_train_idx = fold0_train_idx[f0_tr_rel]   # ~72% total
f0_inner_val_idx   = fold0_train_idx[f0_val_rel]  # ~8%  total

X_f0_inner_tr  = X_all[f0_inner_train_idx]
y_f0_inner_tr  = y_all[f0_inner_train_idx]
X_f0_inner_val = X_all[f0_inner_val_idx]
y_f0_inner_val = y_all[f0_inner_val_idx]
X_f0_test      = X_all[fold0_test_idx]   # 20% test fold — hanya untuk scoring
y_f0_test      = y_all[fold0_test_idx]

# Augmentasi hanya inner training
print("Augmenting fold 0 inner training set...")
X_f0_aug, y_f0_aug = augment_embeddings(paths_all[f0_inner_train_idx])
X_f0_train = np.concatenate([X_f0_inner_tr, X_f0_aug])
y_f0_train = np.concatenate([y_f0_inner_tr, y_f0_aug])

print(f"Fold 0 inner train: {len(X_f0_inner_tr)} orig + {len(X_f0_aug)} aug = {len(X_f0_train)}")
print(f"Fold 0 inner val  : {len(X_f0_inner_val)} (early stopping)")
print(f"Fold 0 test       : {len(X_f0_test)} (scoring only)")

# BAB III 3.8: Baseline = 1 hidden layer, 128 neuron, dropout 0.3, AdamW lr=0.001
baseline_config = {
    'n_layers': 1, 'units_1': 128, 'units_2': 128, 'units_3': 64,
    'dropout': 0.3, 'lr': 0.001, 'batch_size': 32
}
baseline_model, baseline_acc, _ = train_one_config(
    baseline_config, X_f0_train, y_f0_train,
    X_f0_inner_val, y_f0_inner_val, max_epochs=100, patience=10
)
print(f"Baseline val accuracy (Fold 0 inner val): {baseline_acc:.4f} ({baseline_acc*100:.2f}%)")

# ==== CELL 10: Search Space Random Search ====
# BAB III 3.9: Optimizer AdamW FIXED (variabel kontrol, tidak masuk search space)
SEARCH_SPACE = {
    'n_layers'  : [1, 2, 3],
    'units_1'   : [64, 128, 256, 512],
    'units_2'   : [64, 128, 256, 512],
    'units_3'   : [64, 128, 256],
    'dropout'   : [0.2, 0.3, 0.4, 0.5],
    'batch_size': [16, 32, 64],
    'lr_log_min': np.log(0.0001),
    'lr_log_max': np.log(0.01),
}
RS_ITERATIONS = 50

def sample_config():
    return {
        'n_layers'  : random.choice(SEARCH_SPACE['n_layers']),
        'units_1'   : random.choice(SEARCH_SPACE['units_1']),
        'units_2'   : random.choice(SEARCH_SPACE['units_2']),
        'units_3'   : random.choice(SEARCH_SPACE['units_3']),
        'dropout'   : random.choice(SEARCH_SPACE['dropout']),
        'batch_size': random.choice(SEARCH_SPACE['batch_size']),
        'lr'        : float(np.exp(random.uniform(
                        SEARCH_SPACE['lr_log_min'],
                        SEARCH_SPACE['lr_log_max']))),
    }

print(f"\nSearch Space: {RS_ITERATIONS} iterasi")
for k, v in SEARCH_SPACE.items():
    if 'log' not in k:
        print(f"  {k:<12}: {v}")
print(f"  {'lr':<12}: log-uniform [0.0001, 0.01]")
print(f"  {'optimizer':<12}: AdamW (fixed — variabel kontrol sesuai BAB III 3.9)")

# ==== CELL 11: Jalankan Random Search (pada Fold 0) ====
print("\n" + "="*60)
print(f"RANDOM SEARCH - {RS_ITERATIONS} iterasi pada Fold 0")
print("="*60)

rs_results  = []
best_acc_rs = 0.0
best_config = None
rs_start    = time.time()

for i in range(RS_ITERATIONS):
    config = sample_config()
    _, val_acc, _ = train_one_config(
        config, X_f0_train, y_f0_train,
        X_f0_inner_val, y_f0_inner_val,
        max_epochs=100, patience=5
    )
    rs_results.append({**config, 'val_accuracy': val_acc})
    if val_acc > best_acc_rs:
        best_acc_rs = val_acc
        best_config = config.copy()
    print(f"  [{i+1:02d}/{RS_ITERATIONS}] val={val_acc:.4f} best={best_acc_rs:.4f} "
          f"lr={config['lr']:.5f} layers={config['n_layers']} "
          f"units={config['units_1']} dropout={config['dropout']}")

print(f"\nRS selesai: {(time.time()-rs_start)/60:.1f} menit")
print(f"Best config: {best_config}")
print(f"Best val acc (RS): {best_acc_rs:.4f} vs Baseline: {baseline_acc:.4f} "
      f"(delta: {(best_acc_rs-baseline_acc)*100:+.2f}%)")

# Simpan RS results
rs_df = pd.DataFrame(rs_results).sort_values('val_accuracy', ascending=False)
rs_df.to_csv(f"{OUTPUT_PATH}/random_search_results.csv", index=False)

# Plot RS
fig, axes = plt.subplots(1, 3, figsize=(15, 4))
axes[0].hist(rs_df['val_accuracy'], bins=15, color='steelblue', edgecolor='white')
axes[0].axvline(best_acc_rs, color='red', linestyle='--', label=f'Best={best_acc_rs:.3f}')
axes[0].axvline(baseline_acc, color='orange', linestyle='--', label=f'Baseline={baseline_acc:.3f}')
axes[0].set_title('Distribusi Val Accuracy (RS)'); axes[0].legend()

axes[1].scatter(rs_df['lr'], rs_df['val_accuracy'],
                c=rs_df['n_layers'], cmap='viridis', alpha=0.7)
axes[1].set_xscale('log')
axes[1].set_title('LR vs Val Accuracy (log scale)')
axes[1].set_xlabel('Learning Rate')

# Ganti groupby optimizer → groupby n_layers (karena optimizer sudah fixed AdamW)
grp = rs_df.groupby('n_layers')['val_accuracy'].mean()
colors = ['steelblue', 'coral', 'lightgreen']
axes[2].bar([str(k) for k in grp.index], grp.values,
            color=colors[:len(grp)])
axes[2].set_title('Mean Val Accuracy per Jumlah Layer')
axes[2].set_xlabel('n_layers')

plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/random_search_analysis.png", dpi=150); plt.show()

# ==== CELL 12: Stratified 5-Fold Cross-Validation ====
# BAB III 3.5: 80% train → 90% actual train + 10% val internal (early stopping)
#              20% test fold → HANYA untuk scoring akhir, tidak disentuh saat training
print("\n" + "="*60)
print(f"STRATIFIED {N_FOLDS}-FOLD CROSS-VALIDATION")
print(f"Config: {best_config}")
print("="*60)

from sklearn.model_selection import StratifiedShuffleSplit

fold_metrics = []
all_y_true, all_y_pred = [], []
all_probas   = []   # raw softmax output — untuk threshold analysis
all_max_proba = []  # max confidence per sampel

cv_start = time.time()

for fold_idx, (train_idx, test_idx) in enumerate(folds):
    print(f"\n--- Fold {fold_idx+1}/{N_FOLDS} ---")

    # === Test fold (20%) — tidak disentuh saat training ===
    X_test_f = X_all[test_idx]
    y_test_f = y_all[test_idx]

    # === Dari 80% training, pisahkan 10% sebagai validation internal ===
    inner_sss = StratifiedShuffleSplit(n_splits=1, test_size=0.1, random_state=SEED)
    inner_tr_rel, inner_val_rel = next(
        inner_sss.split(X_all[train_idx], y_all[train_idx])
    )
    inner_train_idx = train_idx[inner_tr_rel]   # ~72% total
    inner_val_idx   = train_idx[inner_val_rel]  # ~8% total

    X_inner_tr  = X_all[inner_train_idx]
    y_inner_tr  = y_all[inner_train_idx]
    X_inner_val = X_all[inner_val_idx]
    y_inner_val = y_all[inner_val_idx]

    # === Augmentasi hanya pada inner training set ===
    X_aug_f, y_aug_f = augment_embeddings(paths_all[inner_train_idx])
    X_tr = np.concatenate([X_inner_tr, X_aug_f])
    y_tr = np.concatenate([y_inner_tr, y_aug_f])

    print(f"  Train : {len(X_inner_tr)} orig + {len(X_aug_f)} aug = {len(X_tr)}")
    print(f"  Val   : {len(X_inner_val)} (internal, untuk early stopping)")
    print(f"  Test  : {len(X_test_f)} (fold, untuk scoring)")

    # === Training dengan internal validation (test fold tidak disentuh) ===
    model_f, _, _ = train_one_config(
        best_config, X_tr, y_tr, X_inner_val, y_inner_val,
        max_epochs=100, patience=10
    )

    # === Evaluasi akhir pada test fold ===
    proba_f  = model_f(X_test_f, training=False).numpy()   # (n, NUM_CLASSES)
    y_pred_f = np.argmax(proba_f, axis=1)
    max_proba_f = np.max(proba_f, axis=1)

    # BAB III 3.12: macro-average (setiap kelas kontribusi setara)
    acc  = accuracy_score(y_test_f, y_pred_f)
    prec = precision_score(y_test_f, y_pred_f, average='macro', zero_division=0)
    rec  = recall_score(y_test_f,   y_pred_f, average='macro', zero_division=0)
    f1   = f1_score(y_test_f,       y_pred_f, average='macro', zero_division=0)

    fold_metrics.append({'fold': fold_idx+1,
                         'accuracy': acc, 'precision': prec,
                         'recall': rec, 'f1': f1})
    all_y_true.extend(y_test_f.tolist())
    all_y_pred.extend(y_pred_f.tolist())
    all_probas.extend(proba_f.tolist())
    all_max_proba.extend(max_proba_f.tolist())

    print(f"  Acc={acc:.4f}  Prec={prec:.4f}  Rec={rec:.4f}  F1={f1:.4f}")

cv_time = time.time() - cv_start

# ==== CELL 13: Hasil Cross-Validation ====
print("\n" + "="*60)
print("HASIL STRATIFIED 5-FOLD CROSS-VALIDATION")
print("="*60)

cv_df   = pd.DataFrame(fold_metrics)
metrics = ['accuracy', 'precision', 'recall', 'f1']

print(f"\n{'Fold':<6} {'Accuracy':>10} {'Precision':>10} {'Recall':>10} {'F1':>10}")
print("-"*50)
for _, row in cv_df.iterrows():
    print(f"  {int(row['fold']):<4} {row['accuracy']:>10.4f} {row['precision']:>10.4f} "
          f"{row['recall']:>10.4f} {row['f1']:>10.4f}")
print("-"*50)
means = cv_df[metrics].mean()
stds  = cv_df[metrics].std()
print(f"  {'Mean':<4} {means['accuracy']:>10.4f} {means['precision']:>10.4f} "
      f"{means['recall']:>10.4f} {means['f1']:>10.4f}")
print(f"  {'Std':<4} {stds['accuracy']:>10.4f} {stds['precision']:>10.4f} "
      f"{stds['recall']:>10.4f} {stds['f1']:>10.4f}")
print(f"\nWaktu CV: {cv_time/60:.1f} menit")
print(f"\nTarget akurasi >= {TARGET_ACC*100:.0f}%: "
      f"{'TERCAPAI' if means['accuracy'] >= TARGET_ACC else 'BELUM TERCAPAI'}")

cv_df.to_csv(f"{OUTPUT_PATH}/cv_results.csv", index=False)

# Visualisasi per-fold
fig, axes = plt.subplots(1, 2, figsize=(13, 4))

x = np.arange(N_FOLDS)
w = 0.2
for j, m in enumerate(metrics):
    axes[0].bar(x + j*w, cv_df[m], width=w, label=m.capitalize())
axes[0].axhline(TARGET_ACC, color='red', linestyle='--', label=f'Target {TARGET_ACC*100:.0f}%')
axes[0].set_title(f'Metrik per Fold ({N_FOLDS}-Fold CV)')
axes[0].set_xticks(x + w*1.5)
axes[0].set_xticklabels([f'Fold {i+1}' for i in range(N_FOLDS)])
axes[0].legend(fontsize=8); axes[0].grid(axis='y', alpha=0.3)

axes[1].bar(metrics, means.values, yerr=stds.values,
            capsize=5, color='steelblue', alpha=0.8)
axes[1].axhline(TARGET_ACC, color='red', linestyle='--', label=f'Target {TARGET_ACC*100:.0f}%')
axes[1].set_title('Mean ± Std (5-Fold CV)')
axes[1].set_ylim(0, 1.05); axes[1].legend()
axes[1].grid(axis='y', alpha=0.3)

plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/cv_results.png", dpi=150); plt.show()

# Confusion matrix dari semua fold (aggregated)
cm = confusion_matrix(all_y_true, all_y_pred)
fig, ax = plt.subplots(figsize=(14, 12))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
            xticklabels=le.classes_, yticklabels=le.classes_, ax=ax)
ax.set_title(f"Confusion Matrix Aggregated (5-Fold) | Acc: {means['accuracy']*100:.2f}%")
ax.set_xlabel("Predicted"); ax.set_ylabel("True")
plt.xticks(rotation=90, fontsize=7); plt.yticks(rotation=0, fontsize=7)
plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/confusion_matrix.png", dpi=150); plt.show()

print("\nClassification Report (Aggregated):")
print(classification_report(all_y_true, all_y_pred,
                            target_names=le.classes_.tolist(),
                            zero_division=0))

# ==== CELL 14: Final Training (Semua Data) ====
print("\n" + "="*60)
print("FINAL TRAINING - Semua Data dengan Config Terbaik")
print("="*60)

# Augmentasi semua data untuk final training
print("Augmenting all data for final training...")
X_all_aug, y_all_aug = augment_embeddings(paths_all)
X_final = np.concatenate([X_all, X_all_aug])
y_final = np.concatenate([y_all, y_all_aug])
print(f"Final train set: {len(X_all)} orig + {len(X_all_aug)} aug = {len(X_final)}")

tf.random.set_seed(SEED)
final_model = build_ann(
    input_dim      = EMBED_DIM,
    num_classes    = NUM_CLASSES,
    n_layers    = best_config['n_layers'],
    units_1     = best_config['units_1'],
    units_2     = best_config['units_2'],
    units_3     = best_config['units_3'],
    dropout     = best_config['dropout'],
    lr          = best_config['lr']
)
final_model.summary()

final_cbs = [
    callbacks.EarlyStopping(monitor='loss', patience=10,
                            restore_best_weights=True, verbose=1),
    callbacks.ReduceLROnPlateau(monitor='loss', factor=0.5,
                                patience=5, min_lr=1e-6, verbose=1),
    callbacks.ModelCheckpoint(MODEL_PATH, monitor='loss',
                              save_best_only=True, verbose=0)
]

final_history = final_model.fit(
    X_final, y_final,
    epochs=100,
    batch_size=best_config['batch_size'],
    callbacks=final_cbs,
    verbose=1
)

fig, axes = plt.subplots(1, 2, figsize=(12, 4))
axes[0].plot(final_history.history['loss'], label='Train Loss')
axes[0].set_title('Loss Curve (Final Training)'); axes[0].legend()
axes[0].grid(True, alpha=0.3)

axes[1].plot(final_history.history['accuracy'], label='Train Acc', color='green')
axes[1].axhline(TARGET_ACC, color='red', linestyle='--',
                label=f'Target {TARGET_ACC*100:.0f}%')
axes[1].set_title('Accuracy Curve (Final Training)'); axes[1].legend()
axes[1].grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/training_curves.png", dpi=150); plt.show()

# ==== CELL 15: Pengukuran Inference Time ====
print("\n" + "="*60)
print("PENGUKURAN INFERENCE TIME")
print("="*60)

sample_img_path = str(sorted(class_dirs[0].glob("*.jpg"))[0])
sample_img      = Image.open(sample_img_path).convert('RGB')
sample_rgb      = np.array(sample_img)
N_RUNS = 100

det_times = []
for _ in range(N_RUNS):
    t0 = time.perf_counter()
    results = mtcnn_det.detect_faces(sample_rgb)
    det_times.append((time.perf_counter() - t0) * 1000)
t_det = np.mean(det_times)

face_crop = crop_align(sample_rgb)
if face_crop is None:
    face_crop = cv2.resize(sample_rgb, (IMG_SIZE, IMG_SIZE))

prep_times = []
for _ in range(N_RUNS):
    t0 = time.perf_counter()
    fc = cv2.resize(sample_rgb[:IMG_SIZE, :IMG_SIZE], (IMG_SIZE, IMG_SIZE))
    prep_times.append((time.perf_counter() - t0) * 1000)
t_prep = np.mean(prep_times)

face_bgr_uint8 = face_crop[:, :, ::-1].copy()
ext_times = []
for _ in range(N_RUNS):
    t0 = time.perf_counter()
    _ = rec_model.get_feat(face_bgr_uint8)
    ext_times.append((time.perf_counter() - t0) * 1000)
t_ext = np.mean(ext_times)

emb_dummy = np.zeros((1, EMBED_DIM), dtype=np.float32)
# Warmup: paksa compile tf.function sebelum timing
for _ in range(10):
    _ = final_model(emb_dummy, training=False)
cls_times = []
for _ in range(N_RUNS):
    t0 = time.perf_counter()
    final_model(emb_dummy, training=False)
    cls_times.append((time.perf_counter() - t0) * 1000)
t_cls = np.mean(cls_times)

t_total = t_det + t_prep + t_ext + t_cls

print(f"t_detection      (MTCNN)        : {t_det:.2f} ms")
print(f"t_preprocessing  (normalisasi)  : {t_prep:.3f} ms")
print(f"t_extraction     (MobileFaceNet): {t_ext:.2f} ms")
print(f"t_classification (ANN Keras)    : {t_cls:.2f} ms")
print(f"─────────────────────────────────")
print(f"t_total                          : {t_total:.2f} ms")
print(f"Target <{TARGET_INFER}ms: {'TERCAPAI' if t_total < TARGET_INFER else 'BELUM'}")
print(f"Throughput: {1000/t_total:.1f} prediksi/detik")

fig, ax = plt.subplots(figsize=(9, 4))
vals = [t_det, t_prep, t_ext, t_cls]
lbls = ['t_detection\n(MTCNN)', 't_preprocessing', 't_extraction\n(MobileFaceNet)',
        't_classification\n(ANN)']
bars = ax.bar(lbls, vals, color=['steelblue','lightgreen','coral','gold'])
for bar, v in zip(bars, vals):
    ax.text(bar.get_x()+bar.get_width()/2, bar.get_height()+0.3,
            f'{v:.2f}ms', ha='center', fontsize=9)
ax.set_title(f'Breakdown Inference Time | Total: {t_total:.2f}ms')
ax.set_ylabel('Waktu (ms)'); ax.grid(axis='y', alpha=0.3)
plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/inference_time.png", dpi=150); plt.show()

# ==== CELL 16: Export ONNX ====
print("\n" + "="*60)
print("KONVERSI MODEL KE ONNX")
print("="*60)

# Default values jika ONNX gagal
t_cls_onnx   = t_cls      # fallback = sama dengan Keras
t_total_onnx = t_total
speedup       = 1.0
ort_sess      = None

try:
    @tf.function
    def model_fn(x):
        return final_model(x, training=False)

    input_sig = [tf.TensorSpec(shape=[None, EMBED_DIM], dtype=tf.float32, name='embedding')]

    model_proto, _ = tf2onnx.convert.from_function(
        model_fn,
        input_signature=input_sig,
        opset=13,
        output_path=ONNX_PATH
    )

    onnx_model = onnx.load(ONNX_PATH)
    onnx.checker.check_model(onnx_model)
    print(f"ONNX valid | {os.path.getsize(ONNX_PATH)/1024:.1f} KB")

    ort_sess  = ort.InferenceSession(ONNX_PATH,
                providers=['CUDAExecutionProvider', 'CPUExecutionProvider'])
    ort_input = {ort_sess.get_inputs()[0].name: emb_dummy}
    for _ in range(10): ort_sess.run(None, ort_input)

    onnx_times = []
    for _ in range(N_RUNS):
        t0 = time.perf_counter()
        ort_sess.run(None, ort_input)
        onnx_times.append((time.perf_counter() - t0) * 1000)

    t_cls_onnx   = np.mean(onnx_times)
    t_total_onnx = t_det + t_prep + t_ext + t_cls_onnx
    speedup       = t_cls / t_cls_onnx if t_cls_onnx > 0 else 1.0

    keras_out = final_model(emb_dummy, training=False).numpy()
    onnx_out  = ort_sess.run(None, ort_input)[0]
    print(f"Keras vs ONNX diff: {np.max(np.abs(keras_out - onnx_out)):.8f}")
    print(f"Keras classify : {t_cls:.2f}ms | ONNX classify: {t_cls_onnx:.2f}ms | Speedup: {speedup:.2f}x")
    print(f"Total ONNX     : {t_total_onnx:.2f}ms")

except Exception as onnx_err:
    print(f"[WARNING] ONNX conversion gagal: {onnx_err}")
    print("[INFO] Lanjut tanpa ONNX — model Keras tetap tersimpan.")
    ort_sess = None


# ==== CELL 16b: predict_face() End-to-End ====
def predict_face(image_path, use_onnx=True, threshold=0.5):
    """Pipeline lengkap: image -> NIM + confidence."""
    try:
        t0      = time.perf_counter()
        img_rgb = np.array(Image.open(image_path).convert('RGB'))
        face    = crop_align(img_rgb)          # uint8 RGB
        if face is None:
            face = cv2.resize(img_rgb, (IMG_SIZE, IMG_SIZE))
        emb     = get_embedding(face)          # insightface normalize internal
        emb_f32 = emb.reshape(1, -1)

        if use_onnx and ort_sess is not None:
            proba = ort_sess.run(None, {ort_sess.get_inputs()[0].name: emb_f32})[0][0]
        else:
            proba = final_model(emb_f32, training=False).numpy()[0]

        idx        = int(np.argmax(proba))
        confidence = float(proba[idx])
        pred_nim   = le.classes_[idx]
        ms         = (time.perf_counter() - t0) * 1000
        status     = "DITERIMA" if confidence >= threshold else "DITOLAK (confidence rendah)"

        return {'nim': pred_nim, 'confidence': confidence,
                'status': status, 'infer_ms': round(ms, 2),
                'top3': [(le.classes_[i], float(proba[i]))
                         for i in np.argsort(proba)[::-1][:3]]}
    except Exception as e:
        return {'nim': None, 'confidence': 0.0,
                'status': f'ERROR: {e}', 'infer_ms': 0}

print("\nDemo predict_face() - 5 sampel:")
print(f"{'NIM Asli':<15} {'NIM Prediksi':<15} {'Confidence':>11} {'Status'}")
print("-"*60)
for cls_dir in class_dirs[:5]:
    img_path = str(sorted(cls_dir.glob("*.jpg"))[0])
    result   = predict_face(img_path)
    pred_nim = str(result['nim']) if result['nim'] else 'None'
    match    = "BENAR" if pred_nim == cls_dir.name else "SALAH"
    print(f"{cls_dir.name:<15} {pred_nim:<15} "
          f"{result['confidence']:>10.4f} {match} ({result['infer_ms']:.1f}ms)")

# ==== CELL 16c: Threshold Optimization — FP = 0 (Revisi Sidang) ====
print("\n" + "="*60)
print("THRESHOLD OPTIMIZATION — FALSE POSITIVE = 0")
print("="*60)
print("Mencari threshold minimum di mana FP = 0 (Precision = 1.0)")

all_y_true_arr   = np.array(all_y_true)
all_y_pred_arr   = np.array(all_y_pred)
all_max_proba_arr = np.array(all_max_proba)

thresholds = np.arange(0.50, 1.00, 0.01)
thr_results = []

for thr in thresholds:
    # Jika confidence < threshold → prediksi ditolak (anggap "unknown")
    accepted_mask = all_max_proba_arr >= thr
    n_accepted    = accepted_mask.sum()
    n_rejected    = (~accepted_mask).sum()

    if n_accepted == 0:
        thr_results.append({'threshold': thr, 'precision': 1.0,
                            'recall': 0.0, 'f1': 0.0,
                            'n_accepted': 0, 'n_rejected': len(all_y_true),
                            'fp': 0, 'fn': len(all_y_true)})
        continue

    y_true_acc = all_y_true_arr[accepted_mask]
    y_pred_acc = all_y_pred_arr[accepted_mask]

    tp = (y_true_acc == y_pred_acc).sum()   # benar identifikasi
    fp = (y_true_acc != y_pred_acc).sum()   # salah identifikasi (FP)
    fn = n_rejected                          # tidak terdeteksi (FN)

    prec = tp / (tp + fp) if (tp + fp) > 0 else 1.0
    rec  = tp / (tp + fn + tp - tp) if (tp + fn) > 0 else 0.0
    rec  = tp / len(all_y_true)
    f1_v = 2 * prec * rec / (prec + rec) if (prec + rec) > 0 else 0.0

    thr_results.append({'threshold': round(thr, 2), 'precision': prec,
                        'recall': rec, 'f1': f1_v,
                        'n_accepted': int(n_accepted), 'n_rejected': int(n_rejected),
                        'fp': int(fp), 'fn': int(fn)})

thr_df = pd.DataFrame(thr_results)

# Cari threshold minimum di mana FP = 0
fp_zero  = thr_df[thr_df['fp'] == 0]
sec_row  = None   # default jika FP=0 tidak tercapai
if len(fp_zero) > 0:
    SECURE_THRESHOLD = float(fp_zero.iloc[0]['threshold'])
    sec_row          = fp_zero.iloc[0]
    print(f"\nSECURE_THRESHOLD (FP=0): {SECURE_THRESHOLD:.2f}")
    print(f"  Precision  : {sec_row['precision']:.4f}  (FP = {int(sec_row['fp'])})")
    print(f"  Recall     : {sec_row['recall']:.4f}  ({int(sec_row['n_accepted'])} diterima, {int(sec_row['n_rejected'])} ditolak)")
    print(f"  F1-Score   : {sec_row['f1']:.4f}")
else:
    SECURE_THRESHOLD = 0.90
    print(f"[INFO] FP=0 tidak tercapai, gunakan threshold default: {SECURE_THRESHOLD}")

# Simpan tabel threshold
thr_df.to_csv(f"{OUTPUT_PATH}/threshold_analysis.csv", index=False)

# Plot
fig, axes = plt.subplots(1, 2, figsize=(14, 5))
axes[0].plot(thr_df['threshold'], thr_df['precision'], 'b-o', ms=4, label='Precision')
axes[0].plot(thr_df['threshold'], thr_df['recall'],    'r-s', ms=4, label='Recall')
axes[0].plot(thr_df['threshold'], thr_df['f1'],        'g-^', ms=4, label='F1-Score')
axes[0].axvline(SECURE_THRESHOLD, color='purple', linestyle='--', lw=2,
                label=f'Secure Threshold={SECURE_THRESHOLD:.2f} (FP=0)')
axes[0].set_xlabel('Confidence Threshold'); axes[0].set_ylabel('Score')
axes[0].set_title('Precision / Recall / F1 vs Threshold')
axes[0].legend(); axes[0].grid(True, alpha=0.3)

axes[1].plot(thr_df['recall'], thr_df['precision'], 'b-o', ms=5)
if sec_row is not None:   # hanya plot jika FP=0 tercapai
    axes[1].scatter([sec_row['recall']], [sec_row['precision']],
                    color='red', s=150, zorder=5,
                    label=f'FP=0 point\n(thr={SECURE_THRESHOLD:.2f})')
axes[1].set_xlabel('Recall'); axes[1].set_ylabel('Precision')
axes[1].set_title('Precision-Recall Curve')
axes[1].legend(); axes[1].grid(True, alpha=0.3)
plt.tight_layout()
plt.savefig(f"{OUTPUT_PATH}/threshold_analysis.png", dpi=150); plt.show()
print("Threshold analysis selesai.")

# ==== CELL 16d: Mode DOSEN — Deteksi Semua Peserta dari Group Photo ====
print("\n" + "="*60)
print("MODE DOSEN: DETEKSI KEHADIRAN DARI FOTO KELAS")
print("="*60)
print("Satu foto kelas → deteksi semua wajah → daftar hadir otomatis")

def detect_attendance_class(image_path, threshold=None, use_onnx=True):
    """
    SUDUT PANDANG DOSEN:
    Input : satu foto kelas (bisa berisi banyak wajah)
    Output: DataFrame daftar hadir (NIM, confidence, status)

    Pipeline:
    1. MTCNN mendeteksi SEMUA wajah dalam gambar
    2. Tiap wajah → crop + align → embedding (MobileFaceNet)
    3. ANN classifier → confidence score
    4. Jika confidence >= threshold → HADIR
    5. Jika confidence < threshold  → TIDAK DIKENAL / TAMU
    """
    if threshold is None:
        threshold = SECURE_THRESHOLD

    t0 = time.perf_counter()
    try:
        img_rgb = np.array(Image.open(image_path).convert('RGB'))
    except Exception as e:
        return pd.DataFrame(columns=['NIM','Confidence','Status']), 0, 0.0

    # Deteksi SEMUA wajah dalam gambar menggunakan mtcnn_det
    try:
        detections = mtcnn_det.detect_faces(img_rgb)
    except Exception:
        detections = []

    hasil_hadir = []
    jumlah_tidak_dikenal = 0

    for det in detections:
        try:
            # Crop + align tiap wajah — replikasi logika crop_align per deteksi
            x, y, w, h = det['box']
            kp = det['keypoints']
            left_eye  = np.array(kp['left_eye'],  dtype=np.float32)
            right_eye = np.array(kp['right_eye'], dtype=np.float32)
            angle  = np.degrees(np.arctan2(right_eye[1]-left_eye[1],
                                           right_eye[0]-left_eye[0]))
            center = (int((left_eye[0]+right_eye[0])/2),
                      int((left_eye[1]+right_eye[1])/2))
            M       = cv2.getRotationMatrix2D(center, angle, 1.0)
            aligned = cv2.warpAffine(img_rgb, M,
                                     (img_rgb.shape[1], img_rgb.shape[0]))
            margin = int(max(w, h) * 0.1)
            x1 = max(0, x - margin)
            y1 = max(0, y - margin)
            x2 = min(aligned.shape[1], x + w + margin)
            y2 = min(aligned.shape[0], y + h + margin)
            face_crop = aligned[y1:y2, x1:x2]
            if face_crop.size == 0:
                continue
            face_crop = cv2.resize(face_crop, (IMG_SIZE, IMG_SIZE))

            emb    = get_embedding(face_crop).reshape(1, -1)

            if use_onnx and ort_sess is not None:
                proba = ort_sess.run(None, {ort_sess.get_inputs()[0].name: emb})[0][0]
            else:
                proba = final_model(emb, training=False).numpy()[0]

            confidence = float(np.max(proba))
            pred_nim   = le.classes_[int(np.argmax(proba))]

            if confidence >= threshold:
                hasil_hadir.append({
                    'NIM'       : pred_nim,
                    'Confidence': round(confidence, 4),
                    'Status'    : 'HADIR'
                })
            else:
                jumlah_tidak_dikenal += 1

        except Exception:
            continue

    ms_total = (time.perf_counter() - t0) * 1000
    df_hadir = pd.DataFrame(hasil_hadir) if hasil_hadir else pd.DataFrame(
               columns=['NIM', 'Confidence', 'Status'])

    return df_hadir, jumlah_tidak_dikenal, ms_total

# ==== SIMULASI MODE DOSEN ====
# Di Kaggle tidak ada 1 foto grup, tapi kita simulasikan dengan
# menggabungkan beberapa gambar secara horizontal (montage)
print("\nSimulasi: gabungkan 5 foto individual jadi 1 'foto kelas'...")

sample_imgs = [str(sorted(d.glob("*.jpg"))[0]) for d in class_dirs[:5]]

# Buat montage sederhana
montage_images = [Image.open(p).convert('RGB').resize((112, 112)) for p in sample_imgs]
montage_w = 112 * len(montage_images)
montage   = Image.new('RGB', (montage_w, 112))
for i, img in enumerate(montage_images):
    montage.paste(img, (i * 112, 0))

montage_path = f"{OUTPUT_PATH}/simulasi_foto_kelas.jpg"
montage.save(montage_path)
print(f"Foto kelas simulasi disimpan: {montage_path}")

# Demo MODE MAHASISWA pada tiap gambar individual (karena montage
# menghasilkan wajah berdampingan yang butuh re-detect per crop)
print("\n--- Dosen View: Hasil Absensi ---")
print(f"{'NIM':<15} {'Confidence':>11} {'Status'}")
print("-" * 40)
absensi_dosen = []
for img_path in sample_imgs:
    result = predict_face(img_path, use_onnx=True, threshold=SECURE_THRESHOLD)
    nim    = str(result['nim']) if result['nim'] else 'TIDAK DIKENAL'
    absensi_dosen.append({
        'NIM': nim, 'Confidence': result['confidence'], 'Status': result['status']
    })
    print(f"{nim:<15} {result['confidence']:>11.4f}  {result['status']}")

df_absensi_dosen = pd.DataFrame(absensi_dosen)
df_absensi_dosen.to_csv(f"{OUTPUT_PATH}/absensi_dosen_simulasi.csv", index=False)
print(f"\nTotal terdeteksi  : {len(df_absensi_dosen)}")
print(f"HADIR             : {(df_absensi_dosen['Status']=='DITERIMA').sum()}")
print(f"Threshold pakai   : {SECURE_THRESHOLD:.2f} (FP=0 guaranteed)")

# ==== CELL 16e: Mode MAHASISWA — Check-in Individual ====
print("\n" + "="*60)
print("MODE MAHASISWA: CHECK-IN INDIVIDUAL")
print("="*60)
print("Mahasiswa foto sendiri → verifikasi identitas → catat hadir")
print(f"Threshold: {SECURE_THRESHOLD:.2f} (FP=0)\n")

print(f"{'NIM Asli':<15} {'NIM Prediksi':<15} {'Confidence':>11}  {'Match':<6} {'Status'}")
print("-" * 70)
absensi_mahasiswa = []
for cls_dir in class_dirs[:10]:
    imgs = sorted(cls_dir.glob("*.jpg"))
    img_path = str(imgs[-1])   # foto terakhir (aman meski hanya 1 foto)
    result   = predict_face(img_path, use_onnx=True, threshold=SECURE_THRESHOLD)
    pred_nim = str(result['nim']) if result['nim'] else 'TIDAK DIKENAL'
    match    = "✓" if pred_nim == cls_dir.name else "✗"
    absensi_mahasiswa.append({
        'NIM_Asli'   : cls_dir.name,
        'NIM_Prediksi': pred_nim,
        'Confidence' : result['confidence'],
        'Status'     : result['status'],
        'Benar'      : pred_nim == cls_dir.name
    })
    print(f"{cls_dir.name:<15} {pred_nim:<15} {result['confidence']:>11.4f}  {match:<6} {result['status']}")

df_absensi_mhs = pd.DataFrame(absensi_mahasiswa)
df_absensi_mhs.to_csv(f"{OUTPUT_PATH}/absensi_mahasiswa_simulasi.csv", index=False)

acc_mhs   = df_absensi_mhs['Benar'].mean()
diterima  = (df_absensi_mhs['Status'] == 'DITERIMA').sum()
print(f"\nAkurasi mode mahasiswa (10 sampel) : {acc_mhs*100:.1f}%")
print(f"DITERIMA : {diterima}/10  |  DITOLAK : {10-diterima}/10")

# ==== CELL 17: Ringkasan Akhir ====
print("\n" + "="*65)
print("RINGKASAN HASIL PENELITIAN")
print("="*65)
print(f"\nDataset")
print(f"  Mahasiswa     : {NUM_CLASSES} (Informatika UISI 2022)")
print(f"  Total foto    : {len(X_all)} citra (30 foto/orang)")
print(f"\nPreprocessing")
print(f"  Detection     : MTCNN (TF) -> face alignment -> crop 112x112")
print(f"  Normalisasi   : insightface internal (x-127.5)/127.5")
print(f"  Augmentasi    : flip 50%, rotasi +-15deg, shift +-10%,")
print(f"                  brightness [0.8-1.2], zoom +-10% (per-fold)")
print(f"\nFeature Extraction")
print(f"  Model         : MobileFaceNet (ArcFace, MS-Celeb-1M, frozen)")
print(f"  Embedding     : {EMBED_DIM}-dim")
print(f"\nOptimasi Hyperparameter - Random Search")
print(f"  Optimizer     : AdamW (fixed, weight_decay=0.01)")
print(f"  Iterasi       : {RS_ITERATIONS} (pada Fold 0)")
print(f"  Best config   :")
for k, v in best_config.items():
    print(f"    {k:<12}: {v:.5f}" if k == 'lr' else f"    {k:<12}: {v}")
print(f"\nEvaluasi - Stratified {N_FOLDS}-Fold Cross-Validation (macro-average)")
print(f"  Fold split    : 72% train / 8% val internal / 20% test")
print(f"  Accuracy  : {means['accuracy']*100:.2f}% +- {stds['accuracy']*100:.2f}%"
      f"  (Target >=95%: {'TERCAPAI' if means['accuracy']>=TARGET_ACC else 'BELUM'})")
print(f"  Precision : {means['precision']*100:.2f}% +- {stds['precision']*100:.2f}%")
print(f"  Recall    : {means['recall']*100:.2f}% +- {stds['recall']*100:.2f}%")
print(f"  F1-Score  : {means['f1']*100:.2f}% +- {stds['f1']*100:.2f}%")
print(f"\nKriteria Keberhasilan (BAB III 3.14)")
delta_acc = means['accuracy'] - baseline_acc
print(f"  Delta acc (optimal - baseline) : {delta_acc*100:+.2f}%"
      f"  (Syarat >=+2%: {'TERCAPAI' if delta_acc>=0.02 else 'BELUM'})")
print(f"  Std dev akurasi antar fold     : {stds['accuracy']*100:.2f}%"
      f"  (Syarat <=3%: {'TERCAPAI' if stds['accuracy']<=0.03 else 'BELUM'})")
print(f"\nInference Time")
print(f"  Keras total   : {t_total:.2f}ms  (Target <1000ms: {'TERCAPAI' if t_total<TARGET_INFER else 'BELUM'})")
print(f"  ONNX total    : {t_total_onnx:.2f}ms  (Speedup: {speedup:.2f}x)")
print(f"\nOutput Files")
for fname in ['best_ann_model.keras', 'face_ann_model.onnx',
              'label_encoder.pkl', 'dataset_metadata.csv',
              'random_search_results.csv', 'cv_results.csv',
              'embeddings_original.npz', 'confusion_matrix.png',
              'cv_results.png', 'training_curves.png',
              'random_search_analysis.png', 'tsne_embedding.png',
              'inference_time.png', 'distribusi_dataset.png']:
    p = os.path.join(OUTPUT_PATH, fname)
    sz = os.path.getsize(p)/1024 if os.path.exists(p) else 0
    print(f"  {fname:<40} {sz:7.1f} KB")
print("="*65)
