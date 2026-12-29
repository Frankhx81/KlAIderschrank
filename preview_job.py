"""One fixed GitHub fixture. Only reads a pinned blob via the operator's connector."""
import hashlib
import json
import os
import sys
import time
from pathlib import Path
from dry_runner import locked, fixed_path, checkpoint

# Independently fixed bytes. A remote flag, sender name or command never conveys authority.
EXPECTED = b'{"v":1,"id":"demo-001","mode":"synthetic","type":"schema","units":1,"credits":0}'
BUDGET = 40


def inspect_only(blob, local, *, pin, authorised, weekly, cost, seconds=3):
    """The trusted local caller supplies the decision and budget outside the blob."""
    if authorised is not True:
        raise PermissionError("Lokale Prüfung fehlt")
    if type(weekly) is not int or not 0 <= weekly < BUDGET or type(cost) is not int or cost != 0:
        raise PermissionError("Budget oder Kosten ungeklärt")
    if type(seconds) is not int or not 1 <= seconds <= 3:
        raise ValueError("Zeitgrenze fehlt")
    if type(blob) is not bytes or len(blob) > 160 or blob.removesuffix(b"\n") != EXPECTED:
        raise ValueError("Kein erlaubtes synthetisches Beispiel")
    sha = hashlib.sha256(blob).hexdigest()
    if sha != pin:
        raise PermissionError("Nicht der lokal geprüfte Stand")
    if local.resolve() != local or not local.is_dir():
        raise ValueError("Lokales Prüfverzeichnis erforderlich")
    deadline = time.monotonic() + seconds
    with locked(local):
        stop = local/"STOP"
        ledger = fixed_path(local, "preview.json")
        evidence = {"v":1, "id":"demo-001", "proof":sha, "steps":1, "credits":0}
        if os.path.lexists(stop) or time.monotonic() >= deadline:
            return "gesperrt"
        if os.path.lexists(ledger):
            if ledger.stat().st_size>1024 or ledger.stat().st_nlink!=1:
                raise ValueError("Prüfprotokoll ungültig")
            state = json.loads(ledger.read_text("utf8"))
            if not isinstance(state,dict) or any(state.get(k)!=v for k,v in evidence.items()):
                raise ValueError("Abweichender Nachweis")
            if state.get("phase") != "previewed":
                return "ungeklärt"
            return "bereits gesichtet"
        checkpoint(ledger,evidence,"reserved")
        if os.path.lexists(stop) or time.monotonic() >= deadline:
            return "ungeklärt"
        checkpoint(ledger,evidence,"previewed")
        return "Vorschau bestanden"


if __name__ == "__main__":
    sys.exit("Deaktiviert. Nur isolierte Tests mit kontrollierten Beispielen möglich.")
