"""Lokale Fotopipeline. Ein Modellprozess pro Lauf, ausschließlich aus dem Cache."""
import argparse
import hashlib
import html
import json
import multiprocessing as mp
import os
import sys
import time
from collections import Counter
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from tempfile import NamedTemporaryFile, TemporaryDirectory

from PIL import Image, ImageOps

MODEL = "isnet-general-use"
EXT = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}
FORMATS = (("Inventar", ".webp", 800), ("Styling", ".webp", 1200), ("Verkauf", ".jpg", 2000))


def now():
    return datetime.now().astimezone().isoformat(timespec="seconds")


def atomic(path, content):
    with NamedTemporaryFile(dir=path.parent, delete=False, mode="w", encoding="utf8") as f:
        f.write(content)
    Path(f.name).replace(path)


@contextmanager
def exclusive(folder):
    # Die Betriebssystem-Sperre endet auch bei einem Prozessabbruch.
    with (folder / "manager.lock").open("a+b") as lock:
        try:
            if os.name == "nt":
                import msvcrt
                lock.seek(0)
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            raise RuntimeError("Manager-Sperre belegt oder nicht verfügbar") from exc
        yield


def live(folder):
    if not (folder / "manager.lock").exists():
        return False
    try:
        with exclusive(folder):
            return False
    except RuntimeError:
        return True


def targets(dst, key):
    stem = Path(key).with_suffix("")
    outputs = [dst / name / (str(stem) + ext) for name, ext, size in FORMATS]
    if any(not p.resolve().is_relative_to(dst.resolve()) for p in outputs):
        raise ValueError("Ausgabe außerhalb des Zielordners")
    return outputs


def safe_destination(root):
    dst = root / "Freigestellt"
    if dst.resolve() != dst or (root / "Original").resolve() != root / "Original":
        raise ValueError("Bitte echte Fotoordner ohne Umleitung verwenden")
    return dst


def scan(root, previous):
    src = root / "Original"
    if not src.is_dir():
        raise FileNotFoundError("Originalordner fehlt")
    records = {}
    seen = set()
    for path in sorted(src.rglob("*")):
        if path.suffix.lower() not in EXT or not path.is_file():
            continue
        if not path.resolve().is_relative_to(src.resolve()):
            raise ValueError("Externe Quelle im Originalordner")
        key = path.relative_to(src).as_posix()
        outputs = targets(root / "Freigestellt", key)
        if outputs[0] in seen:
            raise ValueError(f"Doppelter Zielname: {key}")
        seen.add(outputs[0])
        stat = path.stat()
        stamp = [stat.st_size, stat.st_mtime_ns]
        prior = previous.get(key, {})
        present = [p for p in outputs if p.exists()]
        if present and prior.get("source", stamp) != stamp:
            records[key] = dict(prior, status="review", error="Quelle geändert")
        elif len(present) == 3 and all(p.is_file() and p.stat().st_size for p in present):
            records[key] = dict(status="done", source=stamp, warning="Sichtprüfung offen")
            if prior.get("status") == "done":
                records[key].update(prior)
        elif any(not p.is_file() or not p.stat().st_size for p in present):
            records[key] = dict(status="review", source=stamp, error="Ziel leer oder blockiert")
        else:
            records[key] = dict(status="partial" if present else "pending", source=stamp)
    return records


def master_path(folder, key):
    p = folder / "Master" / Path(key).with_suffix(".png")
    if not p.resolve().is_relative_to(folder.resolve()):
        raise ValueError("Ungültiges Masterziel")
    return p


def verify_set(folder, key):
    """Erst bei Freigabe prüfen. Lokale Dateien an genau diesen Stand binden."""
    digest = hashlib.sha256()
    paths = [master_path(folder, key), *targets(folder, key)]
    for path, size in zip(paths, [None, 800, 1200, 2000]):
        if not path.is_file() or path.is_symlink():
            raise ValueError("Master oder Variante fehlt")
        with path.open("rb") as stream:
            digest.update(hashlib.file_digest(stream, "sha256").digest())
            stream.seek(0)
            with Image.open(stream) as im:
                im.load()
                if im.width != im.height or (size and im.width != size):
                    raise ValueError("Falsche Abmessungen")
                if im.format != {None:"PNG", 800:"WEBP", 1200:"WEBP", 2000:"JPEG"}[size]:
                    raise ValueError("Falsches Dateiformat")
                if size == 2000:
                    if im.mode != "RGB" or min(im.getpixel((0, 0))) < 245:
                        raise ValueError("Weißen Hintergrund prüfen")
                elif im.mode != "RGBA" or im.getchannel("A").getextrema() != (0, 255):
                    raise ValueError("Alpha prüfen")
    return digest.hexdigest()


def select_batch(dst, files):
    plan = dst / "sichtfreigabe.json"
    if not plan.exists():
        return "ohne Prüfplan gesperrt", []
    cfg = json.loads(plan.read_text("utf8"))
    pilot = cfg["pilot"]
    sample = cfg["stichprobe"]
    entries = cfg["pruefung"]
    if (len(set(pilot)) != 6 or len(pilot) != 6 or len(set(sample)) != len(sample)
            or set(pilot) & set(sample) or len(sample) not in (0, 20)
            or not set(pilot + sample + list(entries)) <= files.keys()):
        raise ValueError("Prüfplan unvollständig oder mehrdeutig")
    for key, record in files.items():
        entry = entries.get(key)
        if key in pilot or entry or record["status"] in ("done", "partial", "review"):
            record["status"] = "review"
            record["warning"] = "Sichtprüfung oder Master offen"
            if not entry:
                continue
            folder = (dst / entry["ordner"]).resolve()
            if not folder.is_relative_to(dst.resolve()):
                raise ValueError("Prüfpfad außerhalb der Ausgabe")
            record["warning"] = entry.get("grund", "Sichtprüfung offen")
            if entry.get("sicht") != "bestanden":
                continue
            if not record.get("source") or entry.get("quelle") != record["source"] or record.get("error"):
                record["warning"] = "Quelle oder Ziel erneut prüfen"
                continue
            try:
                if verify_set(folder, key) != entry["nachweis"]:
                    raise ValueError("Dateisatz verändert")
            except (OSError, ValueError, KeyError) as exc:
                record["warning"] = str(exc)
                continue
            record.update(status="done", warning="Sichtprüfung bestanden")
        elif master_path(dst, key).exists():
            record.update(status="review", warning="Master vorhanden, Varianten prüfen")

    def passed(group):
        return all(files[k]["status"] == "done" for k in group)

    if not passed(pilot):
        return "Pilot gesperrt", []
    if not sample:
        return "20er-Auswahl fehlt", []
    if not passed(sample):
        return "Stichprobe", [k for k in sample if files[k]["status"] == "pending"]
    if cfg.get("serienfreigabe") is not True:
        return "Serienfreigabe offen", []
    return "Serie", [k for k, r in files.items() if r["status"] == "pending"]


def session_local():
    # Der normale ISNet-Pfad nutzt kein Alpha-Matting. Beim rembg-Import
    # sonst blockierende Numba-Cachezugriffe nur im eigenen Worker vermeiden.
    os.environ["NUMBA_DISABLE_JIT"] = "1"
    import onnxruntime as ort
    from rembg import remove
    from rembg.sessions.dis_general_use import DisSession

    class OfflineSession(DisSession):
        @classmethod
        def download_models(cls, *args, **kwargs):
            path = cls.resolve_existing(MODEL + ".onnx")
            if not path:
                raise FileNotFoundError("ISNet fehlt im lokalen rembg-Cache")
            return path

    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    session = OfflineSession(MODEL, options, providers=["CPUExecutionProvider"])
    return lambda image: remove(image, session=session)


def fit(rgba, size):
    box = rgba.getchannel("A").point(lambda x: 255 if x >= 18 else 0).getbbox()
    if not box:
        raise ValueError("Leere Maske")
    crop = rgba.crop(box)
    usable = int(size * 0.86)
    crop.thumbnail((usable, usable), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (size, size))
    out.alpha_composite(crop, ((size - crop.width) // 2, (size - crop.height) // 2))
    return out


def export(path, outputs, master, cut):
    with Image.open(path) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")
    small = image.copy()
    small.thumbnail((2200, 2200), Image.Resampling.LANCZOS)
    alpha = cut(small).getchannel("A")
    if alpha.getextrema() != (0, 255):
        raise ValueError("Maske vollständig deckend")
    image.putalpha(alpha.resize(image.size, Image.Resampling.LANCZOS))
    box = image.getchannel("A").point(lambda x: 255 if x >= 18 else 0).getbbox()
    rgba = fit(image, round(max(box[2]-box[0], box[3]-box[1]) / .86) + 2)
    del image, small, alpha
    master.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=master.parent) as tmp:
        stage = Path(tmp) / master.name
        rgba.save(stage, compress_level=2)
        with Image.open(stage) as saved:
            saved.load()
            if saved.mode != "RGBA" or saved.size != rgba.size:
                raise ValueError("Master unvollständig")
        os.link(stage, master)
    for target, (_, ext, size) in zip(outputs, FORMATS):
        if target.exists():
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=target.parent) as tmp:
            stage = Path(tmp) / target.name
            fg = fit(rgba, size)
            if ext == ".jpg":
                bg = Image.new("RGB", fg.size, "white")
                bg.paste(fg, mask=fg.getchannel("A"))
                bg.save(stage, quality=93, optimize=True)
            else:
                fg.save(stage, quality=88 if size == 800 else 92)
            with Image.open(stage) as check:
                check.load()
                if check.size != (size, size):
                    raise ValueError("Exportgröße falsch")
            # Atomare Veröffentlichung, vorhandene Dateien sind geschützt.
            os.link(stage, target)


def worker(pipe, factory):
    try:
        cut = factory()
        pipe.send(None)
        while True:
            job = pipe.recv()
            if job is None:
                return
            try:
                export(*job, cut)
                pipe.send(None)
            except Exception as exc:
                pipe.send(f"{type(exc).__name__}: {exc}")
    except Exception as exc:
        pipe.send(f"{type(exc).__name__}: {exc}")


def receive(pipe, child, timeout):
    if not pipe.poll(timeout):
        raise TimeoutError(f"Zeitlimit {timeout}s für PID {child.pid}")
    try:
        return pipe.recv()
    except EOFError:
        child.join(1)
        raise RuntimeError(f"Worker beendet, Exitcode {child.exitcode}") from None


def run(root, limit=None, timeout=90, factory=session_local, scan_only=False):
    dst = safe_destination(root.resolve())
    dst.mkdir(exist_ok=True)
    state = dst / "manager_status.json"
    with exclusive(dst):
        previous = json.loads(state.read_text("utf8")) if state.exists() else {}
        data = dict(started=now(), pid=os.getpid(), model=MODEL, files={})
        files = data["files"]

        def save(phase):
            counts = dict(Counter(r["status"] for r in files.values()))
            data.update(phase=phase, updated=now(), counts=counts)
            atomic(state, json.dumps(data, ensure_ascii=False, indent=2))
            print(phase, counts, data.get("error", ""), flush=True)

        child = None
        current = None
        try:
            files.update(scan(root, previous.get("files", {})))
            data["gate"], todo = select_batch(dst, files)
            data["eligible"] = len(todo)
            save("scanned")
            if not files:
                raise ValueError("Keine unterstützten Originale")
            if scan_only or not todo:
                return 0
            parent, remote = mp.Pipe()
            child = mp.Process(target=worker, args=(remote, factory))
            child.start()
            remote.close()
            data["worker_pid"] = child.pid
            save("initializing_model")
            error = receive(parent, child, timeout)
            if error:
                raise RuntimeError(error)
            for key in todo[:limit]:
                current = files[key]
                current.update(status="running", started=now())
                save("processing")
                start = time.monotonic()
                parent.send((root / "Original" / key, targets(dst, key), master_path(dst, key)))
                error = receive(parent, child, timeout)
                current["seconds"] = round(time.monotonic() - start, 2)
                if error:
                    current.update(status="error", error=error)
                    raise RuntimeError(error)
                current.update(status="review", warning="Sichtprüfung offen",
                               proof=verify_set(dst, key))
                data["eligible"] -= 1
                save("processing")
            parent.send(None)
            child.join(5)
            if child.exitcode != 0:
                raise RuntimeError(f"Worker-Ende prüfen: {child.exitcode}")
            return 0
        except (Exception, KeyboardInterrupt) as exc:
            data["error"] = f"{data.get('phase', 'scan')}: {type(exc).__name__}: {exc}"
            if current and current["status"] == "running":
                current.update(status="error", error=data["error"])
            return 1
        finally:
            if child and child.pid:
                if child.is_alive():
                    child.terminate()
                    child.join(5)
                data["worker_exit"] = child.exitcode
                parent.close()
            data["ended"] = now()
            complete = bool(files) and all(r["status"] == "done" for r in files.values())
            save("failed" if "error" in data else "complete" if complete else "open")


def status(root):
    dst = safe_destination(root.resolve())
    path = dst / "manager_status.json"
    data = json.loads(path.read_text("utf8")) if path.exists() else {"files": {}}
    data["active"] = live(dst)
    if not data["active"]:
        data["last_counts"] = data.get("counts", {})
        data["files"] = scan(root, data.get("files", {}))
        data["gate"], selected = select_batch(dst, data["files"])
        data["eligible"] = len(selected)
        if data.get("phase") in ("initializing_model", "processing", "scanned"):
            data["phase"] = "interrupted"
    data["counts"] = dict(Counter(r["status"] for r in data["files"].values()))
    return data


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("cmd", choices=["scan", "process", "status", "report"])
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent / "Fotos")
    parser.add_argument("--model", choices=[MODEL], default=MODEL)
    parser.add_argument("--limit", type=int)
    parser.add_argument("--timeout", type=int, default=90)
    args = parser.parse_args()
    if args.timeout <= 0 or (args.limit is not None and args.limit <= 0):
        parser.error("Limit und Timeout müssen positiv sein")
    root = args.root.resolve()
    if not (root / "Original").is_dir():
        parser.error("Bitte --root mit dem Fotoordner angeben")
    if args.cmd in ("scan", "process"):
        return run(root, args.limit, args.timeout, scan_only=args.cmd == "scan")
    data = status(root)
    if args.cmd == "report":
        dst = root / "Freigestellt"
        dst.mkdir(exist_ok=True)
        report = dst / "manager-bericht.html"
        atomic(report, '<!doctype html><meta charset="utf-8"><title>Fotostatus</title><pre>'
               + html.escape(json.dumps(data, ensure_ascii=False, indent=2)) + "</pre>")
        print(report)
    else:
        print(json.dumps(data, ensure_ascii=True, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
