import csv
import io
import json
from datetime import datetime, timezone
from pathlib import Path

from botocore.response import StreamingBody
from botocore.stub import ANY

from handlers import get_alert, replay_field, send_alert
from test_handlers import FIELD, TOKEN, api_event, body_of, put_fields

ROOT = Path(__file__).resolve().parent.parent
NOW = datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc)  # 20:30 IST
NOTICE_EN = "Replay: real weather from 16 Jan 2023, Hanumangarh. Not tonight's forecast."


def start(aws, n=1):
    aws["stubs"]["stepfunctions"].add_response(
        "start_execution", {"executionArn": "arn:x", "startDate": NOW},
        {"stateMachineArn": ANY, "name": f"f1-2026-12-17-replay{n}", "input": ANY})


def run(aws):
    return replay_field.handler(api_event({}, "f1"), None, now=NOW)


def test_packaged_data_matches_the_january_csv_files():
    data = json.loads((ROOT / "backend/rules/replay_2023_01_16.json").read_text(encoding="utf-8"))
    for name, st in data["stations"].items():
        rows = list(csv.DictReader(open(ROOT / f"data/jan2023/{name}.csv", encoding="utf-8")))
        row = next(r for r in rows if r["date"] == "2023-01-16")
        assert st["min_temp_c"] == float(row["temperature_2m_min"])
        assert st["cloud_cover_pct"] == float(row["cloud_cover_mean"])
        assert st["wind_kmh"] == float(row["wind_speed_10m_mean"])
        assert st["dew_point_c"] == float(row["dew_point_2m_min"])


def test_station_follows_district_then_crop():
    assert replay_field.pick_station({"district": "Bharatpur", "crop": "mustard"}) == "bharatpur"
    assert replay_field.pick_station({"district": "", "crop": "potato"}) == "jalandhar"
    assert replay_field.pick_station({"district": "Nowhere", "crop": "mustard"}) == "hanumangarh"


def test_replay_starts_state_machine_marked_as_replay(aws):
    put_fields(aws, FIELD)
    start(aws)
    resp = run(aws)
    assert resp["statusCode"] == 202
    body = body_of(resp)
    assert body["station"] == "hanumangarh" and body["risk"]["level"] == "medium"
    assert body["replays_left_today"] == 2


def test_replay_input_has_notice_and_no_token_hash(aws, monkeypatch):
    put_fields(aws, FIELD)
    seen = {}
    real = replay_field.client("stepfunctions").start_execution

    def spy(**kw):
        seen.update(kw)
        return real(**kw)

    sfn = replay_field.client("stepfunctions")
    monkeypatch.setattr(sfn, "start_execution", spy)
    start(aws)
    assert run(aws)["statusCode"] == 202
    inp = json.loads(seen["input"])
    assert inp["replay"]["notice_en"] == NOTICE_EN
    assert "हनुमानगढ़" in inp["replay"]["notice_hi"] and "पूर्वानुमान नहीं" in inp["replay"]["notice_hi"]
    assert inp["alert_date"] == "2026-12-17"
    assert "token_hash" not in json.dumps(inp) and "replay_count" not in json.dumps(inp["field"])
    assert inp["reply_timeout_seconds"] == 900
    for k in ("score", "reminder_timeout_seconds", "morning_check_at"):
        assert k in inp


def test_replay_needs_the_token(aws):
    put_fields(aws, FIELD)
    assert replay_field.handler(api_event({}, "f1", token=None), None, now=NOW)["statusCode"] == 401
    assert replay_field.handler(api_event({}, "f1", token="wrong"), None, now=NOW)["statusCode"] == 403
    assert replay_field.handler(api_event({}, "bad id!", token=TOKEN), None, now=NOW)["statusCode"] == 400


def test_replay_is_capped_at_three_a_day_and_resets_next_day(aws):
    put_fields(aws, FIELD)
    for n in (1, 2, 3):
        start(aws, n)
        assert run(aws)["statusCode"] == 202
    assert run(aws)["statusCode"] == 429
    item = aws["fields"].get_item(Key={"field_id": "f1"})["Item"]
    assert item["replay_count"] == 3
    tomorrow = datetime(2026, 12, 18, 15, 0, tzinfo=timezone.utc)
    aws["stubs"]["stepfunctions"].add_response(
        "start_execution", {"executionArn": "arn:x", "startDate": tomorrow},
        {"stateMachineArn": ANY, "name": "f1-2026-12-18-replay1", "input": ANY})
    assert replay_field.handler(api_event({}, "f1"), None, now=tomorrow)["statusCode"] == 202


def test_replay_never_overwrites_a_real_alert(aws):
    put_fields(aws, FIELD)
    aws["alerts"].put_item(Item={"field_id": "f1", "alert_date": "2026-12-17", "status": "sent"})
    assert run(aws)["statusCode"] == 409
    assert "replay_count" not in aws["fields"].get_item(Key={"field_id": "f1"})["Item"]


def alert_event(**kw):
    return {"field": {k: v for k, v in FIELD.items()}, "score": {"score": 68, "level": "medium"},
            "alert_date": "2026-12-17", "task_token": "tok-1", "reminder": False, "run_id": "r1",
            "replay": {"station": "hanumangarh", "date": "2023-01-16", "notice_en": NOTICE_EN,
                       "notice_hi": "रीप्ले: यह 16 जनवरी 2023 का असली मौसम है, हनुमानगढ़। आज रात का पूर्वानुमान नहीं है।"},
            **kw}


def test_voice_note_text_starts_with_the_replay_notice(aws):
    audio = b"ID3"
    ev = alert_event()
    spoken = ev["replay"]["notice_hi"]
    aws["stubs"]["polly"].add_response(
        "synthesize_speech",
        {"AudioStream": StreamingBody(io.BytesIO(audio), len(audio)), "ContentType": "audio/mpeg"},
        {"Text": ANY, "OutputFormat": "mp3", "VoiceId": "Kajal", "Engine": "neural", "LanguageCode": "hi-IN"})
    sent = {}
    import handlers.send_alert as sa
    real = sa.synthesize_to_s3
    sa.synthesize_to_s3 = lambda text, key: (sent.setdefault("text", text), real(text, key))[1]
    try:
        send_alert.handler(ev, None)
    finally:
        sa.synthesize_to_s3 = real
    assert sent["text"].startswith(spoken)
    item = aws["alerts"].get_item(Key={"field_id": "f1", "alert_date": "2026-12-17"})["Item"]
    assert item["replay"]["notice_en"] == NOTICE_EN and item["run_id"] == "r1"


def test_app_api_and_share_text_carry_the_notice(aws):
    put_fields(aws, FIELD)
    aws["alerts"].put_item(Item={
        "field_id": "f1", "alert_date": "2026-12-17", "score": {"score": 68, "level": "medium"},
        "advice_hi": "हिंदी", "advice_en": "English", "source_url": "x", "audio_key": "audio/f1/x.mp3",
        "status": "sent", "replay": alert_event()["replay"]})
    out = body_of(get_alert.handler(api_event({}, "f1"), None, now=NOW))
    assert out["alert"]["replay"]["notice_en"] == NOTICE_EN
    assert NOTICE_EN in out["share"]["text"]


def test_old_run_cannot_take_over_a_newer_replays_token(aws):
    aws["alerts"].put_item(Item={"field_id": "f1", "alert_date": "2026-12-17",
                                 "task_token": "new", "status": "sent", "run_id": "run-new"})
    send_alert.handler({**alert_event(task_token="old", reminder=True), "run_id": "run-old"}, None)
    item = aws["alerts"].get_item(Key={"field_id": "f1", "alert_date": "2026-12-17"})["Item"]
    assert item["task_token"] == "new" and item["status"] == "sent"
