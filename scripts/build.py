#!/usr/bin/env python3
"""Build and validate the distributable module and source archive, without dependencies."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
MODULE = ROOT / "module" / "satoshi-live"
DIST = ROOT / "dist"
EXCLUDE = {".git", "dist", "node_modules", "__pycache__", ".pytest_cache"}
STAMP = (2026, 12, 1, 0, 0, 0)


def files_beneath(root: Path):
    for path in sorted(root.rglob("*")):
        relative = path.relative_to(root)
        if any(part in EXCLUDE for part in relative.parts):
            continue
        if path.is_symlink():
            raise RuntimeError(f"Refusing a symlink: {relative}")
        if path.is_file():
            yield path


def archive(destination: Path, source: Path, prefix: str):
    with zipfile.ZipFile(destination, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as output:
        for path in files_beneath(source):
            name = f"{prefix}/{path.relative_to(source).as_posix()}"
            entry = zipfile.ZipInfo(name, STAMP)
            entry.compress_type = zipfile.ZIP_DEFLATED
            entry.external_attr = 0o100644 << 16
            output.writestr(entry, path.read_bytes())
    with zipfile.ZipFile(destination) as check:
        bad = check.testzip()
        if bad:
            raise RuntimeError(f"Corrupt archive member: {bad}")


def main():
    manifest = json.loads((MODULE / "module.json").read_text(encoding="utf-8"))
    assert manifest["id"] == "satoshi-live"
    version = manifest["version"]
    assert re.fullmatch(r"\d+\.\d+\.\d+", version)
    assert manifest["compatibility"]["minimum"] == "13"
    for name in manifest["esmodules"] + manifest["styles"]:
        target = (MODULE / name).resolve()
        assert target.is_relative_to(MODULE) and target.is_file(), name
    for path in MODULE.rglob("*.mjs"):
        for imported in re.findall(r"from\s+['\"](\.[^'\"]+)['\"]", path.read_text(encoding="utf-8")):
            assert (path.parent / imported).resolve().is_file(), (path, imported)
    DIST.mkdir(exist_ok=True)
    outputs = [
        DIST / f"satoshi-live-{version}.zip",
        DIST / f"satoshi-live-{version}-source.zip",
    ]
    archive(outputs[0], MODULE, "satoshi-live")
    archive(outputs[1], ROOT, "satoshi-live")
    hashes = []
    for path in outputs:
        checksum = hashlib.sha256(path.read_bytes()).hexdigest()
        hashes.append(f"{checksum}  {path.name}")
        print(f"{path.name}: {path.stat().st_size} bytes, SHA-256 {checksum}")
    (DIST / "SHA256SUMS.txt").write_text("\n".join(hashes) + "\n", encoding="utf-8")
    with zipfile.ZipFile(outputs[0]) as check:
        packed = json.loads(check.read("satoshi-live/module.json"))
        assert packed == manifest


if __name__ == "__main__":
    main()
