import pytest

from advice import AdviceNotFound, get_advice, load_rules

HEADER = "crop,stage,advice_hi,advice_en,source_url\n"


def write(tmp_path, body, header=HEADER):
    p = tmp_path / "advice.csv"
    p.write_text(header + body, encoding="utf-8")
    return p


def test_lookup_is_case_insensitive(tmp_path):
    rules = load_rules(write(tmp_path, "potato,emergence,हिंदी,english,https://example.org\n"))
    a = get_advice("Potato", " Emergence ", rules)
    assert a.advice_en == "english" and a.advice_hi == "हिंदी"
    assert a.verified


def test_unverified_rows_are_flagged(tmp_path):
    rules = load_rules(write(tmp_path, "potato,emergence,h,e,source: TO VERIFY\n"))
    assert not get_advice("potato", "emergence", rules).verified


def test_missing_pair_raises(tmp_path):
    rules = load_rules(write(tmp_path, "potato,emergence,h,e,x\n"))
    with pytest.raises(AdviceNotFound):
        get_advice("wheat", "emergence", rules)


def test_missing_column_raises(tmp_path):
    with pytest.raises(ValueError):
        load_rules(write(tmp_path, "potato,emergence,h,e\n", header="crop,stage,advice_hi,advice_en\n"))


def test_duplicate_row_raises(tmp_path):
    with pytest.raises(ValueError):
        load_rules(write(tmp_path, "potato,emergence,h,e,x\nPotato,Emergence,h,e,x\n"))


# Checks on the real rules/advice.csv

def test_real_file_has_mustard_and_potato_with_hindi():
    rules = load_rules()
    crops = {crop for crop, _ in rules}
    assert {"mustard", "potato"} <= crops
    for a in rules.values():
        assert a.advice_hi and a.advice_en and a.source_url


def test_flowering_mustard_never_says_irrigate():
    a = get_advice("mustard", "flowering")
    assert "do not irrigate" in a.advice_en.lower()
    assert "सिंचाई न करें" in a.advice_hi


def test_mustard_light_irrigation_except_flowering_and_no_smoke():
    for (crop, stage), a in load_rules().items():
        if crop != "mustard":
            continue
        assert a.verified and a.source_url.startswith("https://www.krishijagran.com/")
        assert "smoke" not in a.advice_en.lower() and "धुआँ" not in a.advice_hi
        if stage != "flowering":
            assert "light irrigation" in a.advice_en.lower()


def test_potato_advice_is_furrow_irrigation_with_no_smoke():
    for (crop, _), a in load_rules().items():
        if crop == "potato":
            assert "furrow irrigation" in a.advice_en.lower()
            assert "कूँड़" in a.advice_hi
            assert "smoke" not in a.advice_en.lower() and "धुआँ" not in a.advice_hi


def test_packaged_copy_matches_repo_rules():
    from pathlib import Path
    repo = Path(__file__).resolve().parent.parent
    canonical = (repo / "rules" / "advice.csv").read_bytes().replace(b"\r\n", b"\n")
    packaged = (repo / "backend" / "rules" / "advice.csv").read_bytes().replace(b"\r\n", b"\n")
    assert packaged == canonical, "run: cp rules/advice.csv backend/rules/advice.csv"


def test_potato_source_is_icar_and_verified():
    a = get_advice("potato", "tuber_bulking")
    assert a.verified and a.source_url == "https://epubs.icar.org.in/index.php/IndFarm/article/view/49947"
    assert "reported to prevent frost damage in potato to a large extent" in a.advice_en


def test_source_labels():
    from advice import source_label
    assert source_label(get_advice("mustard", "pod").source_url) == "PAU advisory (via Krishi Jagran)"
    assert source_label(get_advice("potato", "maturity").source_url) == "ICAR Indian Farming, CPRI scientists (2014)"
    assert source_label("source: TO VERIFY") == "source: TO VERIFY"
