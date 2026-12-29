"""Foreground-only simulator. No command, payload, network or scheduler interface."""
import argparse
import json
import math
import os
import sys
import time
from contextlib import contextmanager
from pathlib import Path
from tempfile import NamedTemporaryFile

# Closed catalogue of synthetic work, measured in simulated units, never credits.
FIXTURES = (("schema", 1), ("count", 2), ("summary", 1))
MAX_UNITS = 4
MAX_JOBS = 3
MAX_SECONDS = 10
VERSION = 1


def fixture(kind):
    if kind == "schema":
        return len(("id", "field", "source"))
    if kind == "count":
        return len({"example-a", "example-b", "example-a"})
    if kind == "summary":
        return sum(cost for _, cost in FIXTURES)
    raise ValueError("Unzulässiger Testtyp")


def fixed_path(folder, name):
    path = folder / name
    if path.resolve() != path or path.is_symlink():
        raise ValueError("Umleitung gesperrt")
    return path


@contextmanager
def locked(folder):
    with fixed_path(folder, "dry.lock").open("a+b") as lock:
        try:
            if os.name == "nt":
                import msvcrt
                lock.seek(0)
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            raise RuntimeError("Sperre belegt oder unerreichbar") from exc
        yield


def checkpoint(path, state, phase):
    state.update(phase=phase, heartbeat_ns=time.time_ns(), pid=os.getpid())
    with NamedTemporaryFile("w", dir=path.parent, encoding="utf8", delete=False) as out:
        json.dump(state, out, sort_keys=True)
        out.flush()
        os.fsync(out.fileno())
    os.replace(out.name, path)


def load(path):
    if not path.exists():
        return dict(version=VERSION, results=[], units=0, reserved=None)
    if path.stat().st_size > 4096:
        raise ValueError("Status zu groß")
    state = json.loads(path.read_text(encoding="utf8"))
    required = {"version", "results", "units", "reserved", "phase", "heartbeat_ns", "pid"}
    if not isinstance(state, dict) or set(state) != required or state["version"] != VERSION:
        raise ValueError("Statusformat prüfen")
    results = state["results"]
    if not isinstance(results, list) or len(results) > len(FIXTURES):
        raise ValueError("Unerwartete Ergebnisse")
    if results != [fixture(name) for name, _ in FIXTURES[:len(results)]]:
        raise ValueError("Prüfstand stimmt nicht mit Testdaten überein")
    used = sum(c for _, c in FIXTURES[:len(results)])
    if state["reserved"] is not None:
        if len(results) == len(FIXTURES) or FIXTURES[len(results)][0] != state["reserved"]:
            raise ValueError("Ungültige Reservierung")
        used += FIXTURES[len(results)][1]
    if type(state["units"]) is not int or used != state["units"] or used > MAX_UNITS:
        raise ValueError("Budgetstand ungültig")
    return state


def simulate(folder, jobs=1, units=MAX_UNITS, seconds=MAX_SECONDS):
    if type(jobs) is not int or not 1 <= jobs <= MAX_JOBS:
        raise ValueError("Auftragsgrenze ungültig")
    if type(units) is not int or not 1 <= units <= MAX_UNITS:
        raise ValueError("Einheitengrenze ungültig")
    if not math.isfinite(seconds) or not 0 < seconds <= MAX_SECONDS:
        raise ValueError("Zeitgrenze ungültig")
    if not folder.is_absolute() or folder.resolve() != folder:
        raise ValueError("Echter lokaler Ordner erforderlich")
    folder.mkdir(exist_ok=True)
    state_file = fixed_path(folder, "demo.json")
    stop = folder / "STOP"
    deadline = time.monotonic() + seconds
    with locked(folder):
        state = load(state_file)

        def finish(phase):
            checkpoint(state_file, state, phase)
            return state

        def boundary():
            if os.path.lexists(stop):
                return "stopped"
            if time.monotonic() >= deadline:
                return "timeout"
            return None

        reason = boundary()
        if reason:
            return finish(reason)
        if state["units"] > units:
            return finish("budget")
        if state["reserved"] is not None:
            return finish("unresolved")
        start = len(state["results"])
        for name, cost in FIXTURES[start:start + jobs]:
            reason = boundary()
            if reason:
                return finish(reason)
            if state["reserved"] is None:
                if state["units"] + cost > units:
                    return finish("budget")
                state["units"] += cost
                state["reserved"] = name
            checkpoint(state_file, state, "reserved")
            reason = boundary()
            if reason:
                return finish(reason)
            value = fixture(name)
            reason = boundary()
            if reason:
                return finish(reason)
            state["results"].append(value)
            state["reserved"] = None
            checkpoint(state_file, state, "committed")
        return finish("complete" if len(state["results"]) == len(FIXTURES) else "paused")


def main():
    parser = argparse.ArgumentParser(allow_abbrev=False, description="Lokaler synthetischer Test ohne Ausführung externer Arbeit")
    parser.add_argument("--dry-run", required=True, action="store_true")
    parser.add_argument("--jobs", type=int, default=1)
    parser.add_argument("--units", type=int, default=MAX_UNITS)
    parser.add_argument("--seconds", type=float, default=MAX_SECONDS)
    args = parser.parse_args()
    private = Path(__file__).resolve().parents[1] / "_Privat"
    if not private.is_dir() or private.resolve() != private:
        parser.error("Lokaler privater Projektbereich fehlt")
    try:
        state = simulate(private / "Runner-Demo", args.jobs, args.units, args.seconds)
    except (OSError, RuntimeError, ValueError) as exc:
        print(f"Test blockiert: {type(exc).__name__}", file=sys.stderr)
        return 2
    print("Synthetisch", state["phase"], len(state["results"]), state["units"])
    return 0 if state["phase"] in ("paused", "complete") else 1


if __name__ == "__main__":
    sys.exit(main())
