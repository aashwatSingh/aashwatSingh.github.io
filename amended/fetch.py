"""Download the four policy PDFs and check that they are the editions tested here.

The PDFs are not in this repository because they carry the American Medical
Association's copyright notice for CPT. North Carolina publishes them at these
links. If a link starts serving a newer edition the hash will not match, and the
file is kept under a name that says so.
"""

from __future__ import annotations

import hashlib
import sys
import urllib.request
from pathlib import Path

SITE = "https://medicaid.ncdhhs.gov"
FILES = {
    "nc-10a-2020-01-12.pdf": (
        f"{SITE}/documents/files/10a-10/open",
        "e620400779cb9115226c0b167d66ae76a5178e44b2ff9a36184e818d65ae71fb"),
    "nc-10a-2026-10-01.pdf": (
        f"{SITE}/10a-outpatient-specialized-therapies/download?attachment",
        "8ae70de36662b59baaf7b6029b20e336c40512a5e2e05ab5f4509a58f3aef676"),
    "nc-8f-2020-12-01.pdf": (
        f"{SITE}/documents/files/8f-1/open",
        "af79ac7d74e4600a1a7245c044ec925bc9e6b93832c2affaa658cbc2336ec638"),
    "nc-8f-2026-08-01.pdf": (
        f"{SITE}/8f-research-based-behavioral-health-treatment-rb-bht-autism-spectrum"
        "-disorder-asd/download?attachment",
        "9ea99798b0ff1b2cdcff3d740ecbfa326fe270d5ca42644f9babdf82de118f74"),
}


def fetch(name: str, url: str, sha256: str, folder: Path) -> str:
    target = folder / name
    if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest() == sha256:
        return f"{name}: already here"
    with urllib.request.urlopen(url, timeout=60) as reply:
        data = reply.read()
    found = hashlib.sha256(data).hexdigest()
    if found == sha256:
        target.write_bytes(data)
        return f"{name}: downloaded, hash matches"
    other = folder / f"{target.stem}.other-edition.pdf"
    other.write_bytes(data)
    return f"{name}: the link now serves a different file, saved as {other.name}"


def main() -> int:
    folder = Path(__file__).parent / "data"
    folder.mkdir(exist_ok=True)
    failed = 0
    for name, (url, sha256) in FILES.items():
        try:
            print(fetch(name, url, sha256, folder))
        except OSError as error:
            failed += 1
            print(f"{name}: {error}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
