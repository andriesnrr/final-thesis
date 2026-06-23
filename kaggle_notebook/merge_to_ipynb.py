"""
Gabungkan part1.py + part2.py -> satu file kaggle_notebook_complete.ipynb
"""
import json, re
from pathlib import Path

NOTEBOOK_DIR = Path(r"d:\Proposal Skripsi\kaggle_notebook")


def make_code_cell(source_lines, cell_id):
    src = []
    for i, line in enumerate(source_lines):
        src.append(line + "\n" if i < len(source_lines) - 1 else line)
    return {
        "cell_type": "code",
        "execution_count": None,
        "id": f"code-{cell_id:04d}",
        "metadata": {},
        "outputs": [],
        "source": src
    }


def make_md_cell(text, cell_id):
    return {
        "cell_type": "markdown",
        "id": f"md-{cell_id:04d}",
        "metadata": {},
        "source": [text]
    }


def parse_py(py_path: Path):
    """Parse .py file jadi list of (title, code_lines) tuples."""
    src = py_path.read_text(encoding="utf-8")
    parts = re.split(r"(?m)^(?=# ==== CELL)", src)
    result = []
    for part in parts:
        part = part.strip()
        if not part:
            continue
        lines = part.split("\n")
        m = re.match(r"# ==== (CELL \w+): (.*?) ====", lines[0])
        if m:
            title = f"{m.group(1)}: {m.group(2).strip()}"
            code_lines = lines[1:]
        else:
            title = None
            code_lines = lines

        # Hapus trailing blanks
        while code_lines and not code_lines[-1].strip():
            code_lines.pop()

        # Aktifkan pip install
        processed = []
        for ln in code_lines:
            if re.match(r"^# (!pip )", ln):
                processed.append(ln[2:])
            else:
                processed.append(ln)

        if processed:
            result.append((title, processed))
    return result


# Parse kedua file
part1_cells = parse_py(NOTEBOOK_DIR / "kaggle_notebook_part1.py")
part2_cells = parse_py(NOTEBOOK_DIR / "kaggle_notebook_part2.py")

# Susun semua cells
cells = []
cid = 0

# Header notebook
cells.append(make_md_cell(
    "# Face Recognition Presensi Mahasiswa UISI\n\n"
    "**Judul**: Optimasi Hyperparameter ANN dengan Random Search berbasis MobileFaceNet  \n"
    "**Nama**: Andries Nauvalentin Roestam | NIM: 3012210008  \n"
    "**Framework**: TensorFlow 2.x (murni) + insightface (MobileFaceNet/ONNX)  \n\n"
    "---\n"
    "## Alur Pipeline\n"
    "`Dataset` → `MTCNN` → `MobileFaceNet (128-dim)` → `Random Search` → `ANN Keras` → `ONNX`",
    cid
)); cid += 1

# Part 1 section header
cells.append(make_md_cell("---\n## PART 1 — Preprocessing & Feature Extraction", cid)); cid += 1

for title, code_lines in part1_cells:
    if title:
        cells.append(make_md_cell(f"### {title}", cid)); cid += 1
    cells.append(make_code_cell(code_lines, cid)); cid += 1

# Part 2 section header
cells.append(make_md_cell("---\n## PART 2 — ANN, Random Search, Evaluasi & ONNX Export", cid)); cid += 1

for title, code_lines in part2_cells:
    if title:
        cells.append(make_md_cell(f"### {title}", cid)); cid += 1
    cells.append(make_code_cell(code_lines, cid)); cid += 1

# Susun notebook
nb = {
    "nbformat": 4,
    "nbformat_minor": 5,
    "metadata": {
        "kernelspec": {
            "display_name": "Python 3",
            "language": "python",
            "name": "python3"
        },
        "language_info": {
            "codemirror_mode": {"name": "ipython", "version": 3},
            "file_extension": ".py",
            "mimetype": "text/x-python",
            "name": "python",
            "pygments_lexer": "ipython3",
            "version": "3.10.12"
        },
        "accelerator": "GPU"
    },
    "cells": cells
}

out = NOTEBOOK_DIR / "face_recognition_presensi.ipynb"
out.write_text(json.dumps(nb, ensure_ascii=False, indent=1), encoding="utf-8")

# Validasi
parsed = json.loads(out.read_text(encoding="utf-8"))
print(f"[OK] {out.name}")
print(f"     Total cells : {len(parsed['cells'])}")
print(f"     Ukuran      : {out.stat().st_size/1024:.1f} KB")
print(f"\nUpload ke Kaggle: File -> Import Notebook -> {out.name}")
