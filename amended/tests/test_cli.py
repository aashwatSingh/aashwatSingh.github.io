import json

import pytest
from paper import Paper

import fetch
from amended.__main__ import main


def paper(path, visits, date):
    made = Paper(date)
    made.heading("5.0 Requirements for and Limitations on Coverage")
    made.heading("5.1 Prior Approval")
    made.text(f"A patient can receive a maximum of {visits} therapy visits per year.")
    made.text("The treatment plan must be signed by the therapist.")
    return made.save(path)


@pytest.fixture
def files(tmp_path):
    items = [{"id": "1", "check": "visit cap", "section": "5.1",
              "quote": "a maximum of 27 therapy visits per year"}]
    (tmp_path / "list.json").write_text(json.dumps({"name": "Mine", "items": items}))
    return (paper(tmp_path / "old.pdf", 27, "January 1, 2020"),
            paper(tmp_path / "new.pdf", 30, "October 1, 2026"), tmp_path)


def test_cli(files, capsys):
    old, new, folder = files
    code = main([str(old), str(new), "--checklist", str(folder / "list.json"),
                 "--json", str(folder / "out.json")])
    out = capsys.readouterr().out
    assert code == 0 and "2020-01-01 -> 2026-10-01" in out and "27 visits → 30 visits" in out
    saved = json.loads((folder / "out.json").read_text(encoding="utf-8"))
    assert saved["counts"] == {"changed": 1, "same": 1}
    assert saved["checklist"]["items"][0]["verdict"] == "edit"


def test_cli_missing_file(files, capsys):
    with pytest.raises(SystemExit):
        main([str(files[0]), "nope.pdf"])
    assert "no such file" in capsys.readouterr().err


def test_fetch_refuses_to_mislabel_another_edition(tmp_path):
    source = tmp_path / "served.pdf"
    source.write_bytes(b"a newer edition")
    folder = tmp_path / "data"
    folder.mkdir()
    said = fetch.fetch("policy.pdf", source.as_uri(), "0" * 64, folder)
    assert "different file" in said
    assert not (folder / "policy.pdf").exists() and (folder / "policy.other-edition.pdf").exists()


def test_fetch_keeps_a_matching_file(tmp_path):
    import hashlib
    source = tmp_path / "served.pdf"
    source.write_bytes(b"right one")
    folder = tmp_path / "data"
    folder.mkdir()
    digest = hashlib.sha256(b"right one").hexdigest()
    assert "hash matches" in fetch.fetch("p.pdf", source.as_uri(), digest, folder)
    assert "already here" in fetch.fetch("p.pdf", "unused:", digest, folder)
