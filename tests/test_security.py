"""Input validation, CORS and token-logging checks for the API handlers."""
import logging

import pytest

from handlers import common, get_alert, morning_answer, register_field, reply
from test_handlers import FIELD, TOKEN, api_event, body_of, put_alert, put_fields

GOOD = {"lat": 31, "lon": 75, "crop": "potato", "stage": "emergence"}


def test_cors_defaults_to_localhost_and_never_star(monkeypatch):
    monkeypatch.delenv("ALLOWED_ORIGIN", raising=False)
    h = common.response(200, {})["headers"]
    assert h["Access-Control-Allow-Origin"] == "http://localhost:5173"


def test_cors_uses_allowed_origin_env(monkeypatch):
    monkeypatch.setenv("ALLOWED_ORIGIN", "https://main.example.amplifyapp.com")
    assert common.response(200, {})["headers"]["Access-Control-Allow-Origin"] == "https://main.example.amplifyapp.com"


def test_template_has_no_wildcard_origin():
    from pathlib import Path
    text = (Path(__file__).resolve().parent.parent / "template.yaml").read_text(encoding="utf-8")
    assert "AllowOrigin: \"'*'\"" not in text and "AllowedOrigin" in text


@pytest.mark.parametrize("patch", [
    {"crop": ["potato"]}, {"stage": 5}, {"lat": True}, {"lat": "nan"}, {"lon": "inf"},
    {"lat": None}, {"district": 12}, {"district": "x" * 61}, {"district": "<script>alert(1)</script>"},
])
def test_register_rejects_bad_types_and_values(aws, patch):
    resp = register_field.handler(api_event({**GOOD, **patch}), None)
    assert resp["statusCode"] == 400
    assert aws["fields"].scan()["Count"] == 0


def test_register_accepts_known_district(aws):
    assert register_field.handler(api_event({**GOOD, "district": "Hanumangarh"}), None)["statusCode"] == 201


def test_register_rejects_huge_body(aws):
    big = {**GOOD, "district": "a" * 10000}
    assert register_field.handler(api_event(big), None)["statusCode"] == 400


@pytest.mark.parametrize("bad", ["2023-13-01", "16-01-2023", "2023-01-16; drop", 20230116, ["2023-01-16"]])
def test_alert_date_must_be_a_real_date(aws, bad):
    put_alert(aws)
    for h, key, val in ((reply, "choice", "irrigated"), (morning_answer, "answer", "yes")):
        resp = h.handler(api_event({key: val, "alert_date": bad}, "f1"), None)
        assert resp["statusCode"] == 400


@pytest.mark.parametrize("bad", [["irrigated"], 1, {"a": 1}, None, ""])
def test_reply_and_morning_reject_non_text_answers(aws, bad):
    put_alert(aws)
    assert reply.handler(api_event({"choice": bad}, "f1"), None)["statusCode"] == 400
    assert morning_answer.handler(api_event({"answer": bad}, "f1"), None)["statusCode"] == 400


@pytest.mark.parametrize("fid", ["a/b", "x" * 100, "f1;", "../etc"])
def test_field_id_in_path_is_checked(aws, fid):
    assert reply.handler(api_event({"choice": "skipped"}, fid), None)["statusCode"] == 400
    assert morning_answer.handler(api_event({"answer": "yes"}, fid), None)["statusCode"] == 400
    assert get_alert.handler(api_event({}, fid), None)["statusCode"] == 400


def test_token_is_not_logged_or_returned_in_errors(aws, caplog):
    put_fields(aws, FIELD)
    caplog.set_level(logging.DEBUG)
    resp = reply.handler(api_event({"choice": "bad"}, "f1", token=TOKEN), None)
    wrong = reply.handler(api_event({"choice": "skipped"}, "f1", token="secret-guess-123"), None)
    assert TOKEN not in caplog.text and "secret-guess-123" not in caplog.text
    assert TOKEN not in resp["body"] and "secret-guess-123" not in wrong["body"]


def test_handlers_do_not_print_or_log_the_token():
    from pathlib import Path
    for p in (Path(common.__file__).parent).glob("*.py"):
        for line in p.read_text(encoding="utf-8").splitlines():
            if "log." in line or "print(" in line:
                assert "token" not in line.lower(), f"{p.name}: {line}"
