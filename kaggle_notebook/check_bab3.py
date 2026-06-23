import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('kaggle_notebook_part1.py', encoding='utf-8') as f:
    p1 = f.read()
with open('kaggle_notebook_part2.py', encoding='utf-8') as f:
    p2 = f.read()

checks = []

# Part 1
checks.append(('MTCNN detection',              'mtcnn' in p1.lower()))
checks.append(('Face alignment (crop_align)',  'crop_align' in p1))
checks.append(('Resize 112x112',               'IMG_SIZE' in p1 and '112' in p1))
checks.append(('Normalisasi (x-127.5)',         '127.5' in p1))
checks.append(('Aug: flip 50%',                'FLIP_LEFT_RIGHT' in p1))
checks.append(('Aug: rotasi +-15',             'uniform(-15, 15)' in p1))
checks.append(('Aug: shift +-10%',             'uniform(-0.1, 0.1)' in p1))
checks.append(('Aug: brightness [0.8-1.2]',    'uniform(0.8, 1.2)' in p1))
checks.append(('Aug: zoom +-10%',              'zoom = random.uniform(0.9, 1.1)' in p1))
checks.append(('MobileFaceNet frozen',          'insightface' in p1.lower() or 'buffalo' in p1.lower()))
checks.append(('SEED = 42',                    'SEED = 42' in p1))

# Part 2
checks.append(('AdamW optimizer (fixed)',       'AdamW' in p2))
checks.append(('Optimizer NOT in search space', "'optimizer'" not in p2.split('SEARCH_SPACE')[1].split('}')[0]))
checks.append(('Weight decay 0.01',             'weight_decay=0.01' in p2))
checks.append(('Glorot uniform init',           'glorot_uniform' in p2))
checks.append(('Baseline 128 neuron',           "'units_1': 128" in p2))
checks.append(('RS 50 iterasi',                 'RS_ITERATIONS = 50' in p2))
checks.append(('n_layers {1,2,3}',              '[1, 2, 3]' in p2))
checks.append(('neurons {64,128,256,512}',      '[64, 128, 256, 512]' in p2))
checks.append(('dropout {0.2-0.5}',             '[0.2, 0.3, 0.4, 0.5]' in p2))
checks.append(('batch {16,32,64}',              '[16, 32, 64]' in p2))
checks.append(('LR log-uniform [1e-4,1e-2]',   '0.0001' in p2 and '0.01' in p2))
checks.append(('Early stop: val_loss',          "monitor='val_loss'" in p2))
checks.append(('Early stop: patience=5 (RS)',   'patience=5' in p2))
checks.append(('5-Fold StratifiedKFold',        'N_FOLDS' in p2 and 'StratifiedKFold' in p2))
checks.append(('Fold0 inner val split (SSS)',   'SSS' in p2 or 'StratifiedShuffleSplit' in p2))
checks.append(('CV inner val 10% split',        'inner_sss' in p2))
checks.append(('CV: test fold = scoring only',  'X_test_f' in p2))
checks.append(('Metrics: macro-average',        "average='macro'" in p2))
checks.append(('Accuracy metric',              'accuracy_score' in p2))
checks.append(('Precision metric',             'precision_score' in p2))
checks.append(('Recall metric',               'recall_score' in p2))
checks.append(('F1 metric',                   'f1_score' in p2))
checks.append(('Confusion matrix',             'confusion_matrix' in p2.lower()))
checks.append(('Inference time 4 komponen',    't_det' in p2 and 't_prep' in p2 and 't_ext' in p2 and 't_cls' in p2))
checks.append(('Target acc 95%',               'TARGET_ACC' in p2))
checks.append(('Target inferensi 1000ms',      'TARGET_INFER' in p2))
checks.append(('ONNX export (try-except)',      'tf2onnx' in p2 and 'except Exception as onnx_err' in p2))
checks.append(('Kriteria delta acc >=2%',       'delta_acc' in p2 and '0.02' in p2))
checks.append(('Kriteria std <=3%',             '0.03' in p2))
checks.append(('Summary aug text updated',      '+-15' in p2 or '+-15deg' in p2))

print('=' * 58)
print('CHECKLIST BAB 3 vs KODE')
print('=' * 58)
ok = fail = 0
fails = []
for name, passed in checks:
    status = 'OK  ' if passed else 'FAIL'
    if passed:
        ok += 1
    else:
        fail += 1
        fails.append(name)
    print(f'  [{status}] {name}')
print('=' * 58)
print(f'  TOTAL: {ok}/{ok+fail} OK  |  {fail} FAIL')
print('=' * 58)
if fails:
    print('\nFAIL items:')
    for f in fails:
        print(f'  - {f}')
