import csv
import importlib.util
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("seed_demo", ROOT / "scripts" / "seed_demo.py")
seed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(seed)


def test_demo_fields_are_one_potato_two_mustard_with_advice_rows():
    crops = sorted(f["crop"] for f in seed.DEMO_FIELDS)
    assert crops == ["mustard", "mustard", "potato"]
    with open(ROOT / "rules" / "advice.csv", encoding="utf-8", newline="") as fh:
        pairs = {(r["crop"], r["stage"]) for r in csv.DictReader(fh)}
    assert all((f["crop"], f["stage"]) in pairs for f in seed.DEMO_FIELDS)


def test_registers_each_field_with_given_url():
    calls = []

    def fake(url, field):
        calls.append((url, field["crop"]))
        return {"field_id": "id", "token": "tok"}

    assert seed.main(["--api-url", "https://api.test/Prod"], post=fake) == 0
    assert len(calls) == 3 and calls[0][0] == "https://api.test/Prod"


def test_refuses_without_https_url_and_dry_run_sends_nothing(capsys):
    def boom(url, field):
        raise AssertionError("must not call")

    assert seed.main(["--api-url", ""], post=boom) == 2
    assert seed.main(["--dry-run"], post=boom) == 0
    assert "would register" in capsys.readouterr().out
