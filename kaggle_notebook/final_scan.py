import sys, ast, re
sys.stdout.reconfigure(encoding='utf-8')

issues = []

for fname in ['kaggle_notebook_part1.py', 'kaggle_notebook_part2.py']:
    with open(fname, encoding='utf-8') as f:
        src = f.read()

    # 1. Syntax check
    try:
        ast.parse(src)
        print(f'[OK ] Syntax valid: {fname}')
    except SyntaxError as e:
        issues.append(f'SYNTAX ERROR {fname}:{e.lineno} - {e.msg}')
        print(f'[ERR] {issues[-1]}')

    # 2. Dangerous pattern scan
    danger = [
        ("optimizer_name",              "parameter lama di build_ann sudah dihapus"),
        ("best_config\\['optimizer'\\]", "key optimizer tidak ada di search space"),
        ("groupby.*optimizer",           "kolom optimizer tidak ada di rs_df"),
        ("detector\\.detect_faces",      "pakai mtcnn_det bukan detector"),
        ("crop_align.*bbox",             "crop_align tidak menerima bbox parameter"),
        ("crop_align.*keypoints",        "crop_align tidak menerima keypoints parameter"),
    ]
    for pattern, reason in danger:
        if re.search(pattern, src):
            issues.append(f'[{fname}] PATTERN "{pattern}" -> {reason}')

print()
print('='*58)
print('HASIL SCAN')
print('='*58)
if not issues:
    print('  Tidak ada masalah. Notebook SIAP di-run!')
else:
    for i in issues:
        print(f'  [!!] {i}')
print('='*58)
