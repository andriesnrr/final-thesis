"""
Konversi kaggle_notebook_part1.py dan part2.py -> .ipynb (Kaggle-compatible)
Format sesuai nbformat 4.5 yang diterima Kaggle.
"""
import json, re
from pathlib import Path

NOTEBOOK_DIR = Path(r"d:\Proposal Skripsi\kaggle_notebook")


def make_code_cell(source_lines):
    """Buat code cell dengan format nbformat 4 yang ketat."""
    # source harus list of strings, setiap line (kecuali terakhir) diakhiri \n
    src = []
    for i, line in enumerate(source_lines):
        if i < len(source_lines) - 1:
            src.append(line + "\n")
        else:
            src.append(line)  # baris terakhir tanpa \n
    return {
        "cell_type": "code",
        "execution_count": None,
        "id": f"cell-{abs(hash(str(source_lines)))%99999:05d}",
        "metadata": {},
        "outputs": [],
        "source": src
    }


def make_md_cell(text):
    """Buat markdown cell."""
    return {
        "cell_type": "markdown",
        "id": f"md-{abs(hash(text))%99999:05d}",
        "metadata": {},
        "source": [text]
    }


def py_to_ipynb(py_path: Path, out_path: Path, title: str):
    src = py_path.read_text(encoding="utf-8")

    # Pisah berdasarkan marker '# ==== CELL'
    # Pattern: baris yang diawali dengan '# ==== CELL'
    parts = re.split(r"(?m)^(?=# ==== CELL)", src)

    cells = []

    # Cell pertama: judul notebook (markdown)
    cells.append(make_md_cell(f"# {title}\n\n"
                               f"**Framework**: TensorFlow 2.x + insightface (MobileFaceNet)  \n"
                               f"**Optimasi**: Random Search  \n"
                               f"**Dataset**: Face Recognition UISI 2022"))

    for part in parts:
        part = part.strip()
        if not part:
            continue

        lines = part.split("\n")
        header_line = lines[0]

        # Ambil judul dari header marker
        m = re.match(r"# ==== (CELL \w+): (.*?) ====", header_line)
        if m:
            cell_num = m.group(1)
            cell_title = m.group(2).strip()
            cells.append(make_md_cell(f"### {cell_num}: {cell_title}"))
            code_lines = lines[1:]  # skip header line
        else:
            code_lines = lines

        # Bersihkan trailing blank lines
        while code_lines and not code_lines[-1].strip():
            code_lines.pop()

        if not code_lines:
            continue

        # Aktifkan pip install (hilangkan '# ' di depan '!pip')
        processed = []
        for ln in code_lines:
            if re.match(r"^# (!pip )", ln):
                processed.append(ln[2:])  # hapus '# '
            else:
                processed.append(ln)

        cells.append(make_code_cell(processed))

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
                "nbformat": 4,
                "pygments_lexer": "ipython3",
                "version": "3.10.12"
            },
            "accelerator": "GPU"
        },
        "cells": cells
    }

    # Tulis JSON — pastikan tidak ada trailing whitespace issue
    json_str = json.dumps(nb, ensure_ascii=False, indent=1)
    out_path.write_text(json_str, encoding="utf-8")

    # Validasi langsung
    parsed = json.loads(out_path.read_text(encoding="utf-8"))
    n_cells = len(parsed["cells"])
    size_kb = out_path.stat().st_size / 1024
    print(f"[OK] {out_path.name}  |  {n_cells} cells  |  {size_kb:.1f} KB")


py_to_ipynb(
    NOTEBOOK_DIR / "kaggle_notebook_part1.py",
    NOTEBOOK_DIR / "kaggle_notebook_part1.ipynb",
    "Face Recognition Presensi — Part 1: Preprocessing & Feature Extraction"
)

py_to_ipynb(
    NOTEBOOK_DIR / "kaggle_notebook_part2.py",
    NOTEBOOK_DIR / "kaggle_notebook_part2.ipynb",
    "Face Recognition Presensi — Part 2: ANN, Random Search, Evaluasi & ONNX"
)

print("\nDone! Upload file .ipynb ke Kaggle > New Notebook > Import Notebook.")
