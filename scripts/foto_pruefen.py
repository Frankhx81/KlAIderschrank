"""Read-only photo QA. Writes measurements, never visual approval or images."""
import argparse
import csv
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps


def measure(path):
    before = path.stat()
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    with Image.open(path) as source:
        im = ImageOps.exif_transpose(source).convert('RGBA')
        pixels = np.asarray(im)
    alpha = pixels[:, :, 3]
    visible = alpha > 16
    occupied = int(visible.sum())
    ys, xs = np.where(visible)
    bbox = [int(xs.min()), int(ys.min()), int(xs.max()+1), int(ys.max()+1)] if occupied else []
    # Report partial alpha relative to foreground, not transparent canvas.
    partial = int(((alpha > 16) & (alpha < 240)).sum()) / max(1, occupied)
    # Sharpness is a diagnostic only; exclude transparent borders from gradients.
    grey = np.asarray(im.convert('L'), dtype=np.float32)
    interior = visible[1:-1, 1:-1] & visible[:-2, 1:-1] & visible[2:, 1:-1] & visible[1:-1, :-2] & visible[1:-1, 2:]
    lap = grey[:-2, 1:-1]+grey[2:, 1:-1]+grey[1:-1, :-2]+grey[1:-1, 2:]-4*grey[1:-1, 1:-1]
    sharpness = float(lap[interior].var()) if interior.any() else 0
    after = path.stat()
    return dict(id=path.stem, sha256=digest, width=im.width, height=im.height,
                bytes=after.st_size, area=occupied/(im.width*im.height),
                partial_alpha=partial, edge=bool(occupied and (bbox[0]==0 or bbox[1]==0 or bbox[2]==im.width or bbox[3]==im.height)),
                landscape=bool(occupied and bbox[2]-bbox[0] > bbox[3]-bbox[1]),
                sharpness=sharpness, bbox=json.dumps(bbox),
                changed_during_read=before.st_mtime_ns != after.st_mtime_ns or before.st_size != after.st_size)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--catalog', type=Path, required=True)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--report', type=Path, required=True)
    args = parser.parse_args()
    expected = {x['id'] for x in json.loads(args.catalog.read_text(encoding='utf-8-sig'))}
    paths = sorted(p for p in args.directory.iterdir() if p.suffix.lower() in {'.png', '.webp', '.jpg', '.jpeg'})
    rows = []
    for path in paths:
        try:
            row = measure(path)
            if args.baseline and (args.baseline/path.name).exists():
                ref = measure(args.baseline/path.name)
                row['area_delta'] = abs(row['area']-ref['area'])/max(ref['area'], 1e-9)
            else:
                row['area_delta'] = ''
            row['review_candidate'] = row['edge'] or row['partial_alpha'] > .03 or row['area_delta'] != '' and row['area_delta'] > .08
            row['error'] = ''
        except Exception as exc:
            row = {'id':path.stem, 'error':str(exc)}
        rows.append(row)
    found = {row['id'] for row in rows}
    summary = dict(directory=str(args.directory), files=len(paths), expected=len(expected),
                   missing=sorted(expected-found), extra=sorted(found-expected),
                   errors=sum(bool(r.get('error')) for r in rows),
                   partial_over_3_percent=sum(r.get('partial_alpha',0)>.03 for r in rows),
                   edge=sum(r.get('edge',False) for r in rows),
                   changed_during_read=sum(r.get('changed_during_read',False) for r in rows),
                   note='Measurements only. Landscape may be correct for belts/shoes. Area change and sharpness do not prove a defect.')
    args.report.parent.mkdir(parents=True, exist_ok=True)
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with args.report.open('w', encoding='utf-8-sig', newline='') as handle:
        writer=csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader(); writer.writerows(rows)
    args.report.with_suffix('.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(summary,ensure_ascii=True))
    return 1 if summary['errors'] or summary['changed_during_read'] else 0


if __name__ == '__main__':
    raise SystemExit(main())
