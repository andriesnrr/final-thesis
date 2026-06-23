import json
from pathlib import Path

for fname in ['kaggle_notebook_part1.ipynb', 'kaggle_notebook_part2.ipynb']:
    p = Path(r'd:\Proposal Skripsi\kaggle_notebook') / fname
    try:
        data = json.loads(p.read_text(encoding='utf-8'))
        print(f"OK  {fname}: {len(data['cells'])} cells")
    except Exception as e:
        content = p.read_text(encoding='utf-8')
        print(f"ERR {fname}: {e}")
        print(f"  Size: {p.stat().st_size} bytes")
        print(f"  Last 300 chars: {repr(content[-300:])}")
