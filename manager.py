# -*- coding: utf-8 -*-
"""Lokaler Projekt-Manager für KlAIderschrank.

Verarbeitung läuft resumierbar und ausschließlich lokal. Originale werden nie verändert.
Beispiele:
  python manager.py status
  python manager.py process --model isnet-general-use
  python manager.py report
"""
from __future__ import annotations
import argparse, csv, hashlib, json, time, traceback
from datetime import datetime
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

ROOT = Path(__file__).resolve().parent
PHOTOS = ROOT / "Fotos"
SRC = PHOTOS / "Original"
DST = PHOTOS / "Freigestellt"
STATUS = ROOT / "manager_status.json"
EXT = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}

def sha(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda:f.read(1024*1024), b""): h.update(b)
    return h.hexdigest()[:16]

def fit(rgba, size):
    a=rgba.getchannel("A").point(lambda x:255 if x>=18 else 0)
    box=a.getbbox()
    if not box: raise ValueError("Kein sichtbares Objekt erkannt")
    crop=rgba.crop(box); usable=int(size*.86); crop.thumbnail((usable,usable),Image.Resampling.LANCZOS)
    out=Image.new("RGBA",(size,size),(0,0,0,0)); out.alpha_composite(crop,((size-crop.width)//2,(size-crop.height)//2)); return out

def targets(stem):
    return (DST/"Inventar"/f"{stem}.webp", DST/"Styling"/f"{stem}.webp", DST/"Verkauf"/f"{stem}.jpg")

def load_status():
    if STATUS.exists(): return json.loads(STATUS.read_text(encoding="utf-8"))
    return {"project":"KlAIderschrank","created":datetime.now().isoformat(timespec="seconds"),"files":{}}

def save_status(s):
    STATUS.write_text(json.dumps(s,ensure_ascii=False,indent=2),encoding="utf-8")

def process(model):
    files=sorted(p for p in SRC.rglob("*") if p.is_file() and p.suffix.lower() in EXT)
    s=load_status(); s["model"]=model; s["last_run"]=datetime.now().isoformat(timespec="seconds"); save_status(s)
    s["phase"]="initializing_model"; s["model_started"]=datetime.now().isoformat(timespec="seconds"); save_status(s)
    # Erst Status schreiben, dann das Modell laden: ein Modell-/Netzwerkproblem
    # darf den Manager nicht ohne sichtbaren Zustand blockieren.
    from rembg import remove, new_session
    session=new_session(model)
    s["phase"]="processing"; s["model_ready"]=datetime.now().isoformat(timespec="seconds"); save_status(s)
    for i,p in enumerate(files,1):
        key=p.name; t=targets(p.stem); rec=s["files"].get(key,{})
        if all(x.exists() for x in t): rec.update(status="done",source_hash=rec.get("source_hash",sha(p))); s["files"][key]=rec; continue
        started=time.time(); rec.update(status="running",source_hash=sha(p),started=datetime.now().isoformat(timespec="seconds")); s["files"][key]=rec; save_status(s)
        try:
            for x in t: x.parent.mkdir(parents=True,exist_ok=True)
            with Image.open(p) as im:
                im=ImageOps.exif_transpose(im).convert("RGB"); im.thumbnail((1200,1200),Image.Resampling.LANCZOS)
                out=remove(im,session=session)
            with Image.open(__import__("io").BytesIO(out)) as cut:
                rgba=cut.convert("RGBA"); fit(rgba,800).save(t[0],"WEBP",quality=88); fit(rgba,1200).save(t[1],"WEBP",quality=92)
                fg=fit(rgba,2000); bg=Image.new("RGB",(2000,2000),"white"); bg.paste(fg,(0,0),fg.getchannel("A")); bg.save(t[2],"JPEG",quality=93,optimize=True)
            rec.update(status="done",seconds=round(time.time()-started,1),warning="manual review pending")
        except Exception as e:
            rec.update(status="error",seconds=round(time.time()-started,1),error=str(e),traceback=traceback.format_exc())
        s["files"][key]=rec; save_status(s); print(f"[{i}/{len(files)}] {key}: {rec['status']}",flush=True)
    print_report(s)

def print_report(s):
    rows=[]
    for k,v in sorted(s["files"].items()): rows.append(f"<tr><td>{k}</td><td>{v.get('status','new')}</td><td>{v.get('seconds','')}</td><td>{v.get('error',v.get('warning',''))}</td></tr>")
    html='<!doctype html><meta charset="utf-8"><title>KlAIderschrank Bericht</title><style>body{font:16px sans-serif}td{padding:6px;border-bottom:1px solid #ddd}.done{color:green}</style><h1>KlAIderschrank – Prüfbericht</h1><p>Erzeugt: '+datetime.now().isoformat(timespec="seconds")+'</p><table><tr><th>Datei</th><th>Status</th><th>Sek.</th><th>Hinweis</th></tr>'+''.join(rows)+'</table>'
    (DST/"pruefbericht.html").write_text(html,encoding="utf-8")
    counts={}
    for v in s["files"].values(): counts[v.get("status","new")]=counts.get(v.get("status","new"),0)+1
    (DST/"STATUS.md").write_text('# KlAIderschrank Status\n\nStand: '+datetime.now().isoformat(timespec="seconds")+'\n\n'+json.dumps(counts,ensure_ascii=False,indent=2)+'\n\nPrüfbericht: `Fotos/Freigestellt/pruefbericht.html`\n',encoding="utf-8")

def main():
    ap=argparse.ArgumentParser(); sub=ap.add_subparsers(dest="cmd",required=True)
    p=sub.add_parser("process"); p.add_argument("--model",default="isnet-general-use")
    sub.add_parser("status"); sub.add_parser("report"); a=ap.parse_args()
    if a.cmd=="process": process(a.model)
    elif a.cmd=="status": print(json.dumps(load_status(),ensure_ascii=False,indent=2))
    else: print_report(load_status()); print(DST/"pruefbericht.html")
if __name__=="__main__": main()
