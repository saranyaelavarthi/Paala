import io
import json
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

import pytest
from botocore.response import StreamingBody
from botocore.stub import ANY

from backend.handlers import frost_check, morning_check, register_field, reply, send_alert
from backend.weather import IST

FIELD = {"field_id": "f1", "phone": "+910000000000", "lat": 29.58, "lon": 74.32,
         "crop": "mustard", "stage": "flowering", "district": "hanumangarh", "name": ""}


def api_event(body, field_id=None):
    e = {"body": body if isinstance(body, str) else json.dumps(body)}
    if field_id:
        e["pathParameters"] = {"field_id": field_id}
    return e


def body_of(resp):
    return json.loads(resp["body"])


def night_payload(evening, temp, cloud=0, wind=2, dew=-2):
    """48 hourly values from midnight of `evening`, same values every hour."""
    start = datetime(evening.year, evening.month, evening.day)
    times = [(start + timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M") for h in range(48)]
    return {"hourly": {"time": times, "temperature_2m": [temp] * 48, "cloud_cover": [cloud] * 48,
                       "wind_speed_10m": [wind] * 48, "dew_point_2m": [dew] * 48}}


# ---------- register_field ----------

def test_register_field_stores_item(aws):
    resp = register_field.handler(api_event(
        {"phone": "+910000000000", "lat": 31.33, "lon": 75.58, "crop": "Potato", "stage": "emergence"}), None)
    assert resp["statusCode"] == 201
    item = aws["fields"].get_item(Key={"field_id": body_of(resp)["field_id"]})["Item"]
    assert item["crop"] == "potato" and item["lat"] == Decimal("31.33")


@pytest.mark.parametrize("body,needle", [
    ({"lat": 31, "lon": 75, "crop": "potato", "stage": "emergence"}, "phone"),
    ({"phone": "1", "lat": "x", "lon": 75, "crop": "potato", "stage": "emergence"}, "numbers"),
    ({"phone": "1", "lat": 51.5, "lon": -0.1, "crop": "potato", "stage": "emergence"}, "outside India"),
    ({"phone": "1", "lat": 31, "lon": 75, "crop": "wheat", "stage": "emergence"}, "no advice"),
])
def test_register_field_rejects_bad_input(aws, body, needle):
    resp = register_field.handler(api_event(body), None)
    assert resp["statusCode"] == 400 and needle in body_of(resp)["error"]
    assert aws["fields"].scan()["Count"] == 0


def test_register_field_rejects_non_json(aws):
    assert register_field.handler(api_event("not json"), None)["statusCode"] == 400


# ---------- frost_check ----------

def test_schedule_at_1700_ist():
    plan = frost_check.schedule(datetime(2023, 1, 16, 17, 0, tzinfo=IST))
    assert plan["alert_date"] == "2023-01-16"
    assert plan["reply_timeout_seconds"] == 4 * 3600          # until 21:00
    assert plan["reminder_timeout_seconds"] == 9.5 * 3600     # 21:00 -> 06:30
    assert plan["morning_check_at"] == "2023-01-17T01:00:00Z"  # 06:30 IST in UTC


def test_schedule_after_2100_still_gives_positive_waits():
    plan = frost_check.schedule(datetime(2023, 1, 16, 22, 0, tzinfo=IST))
    assert plan["reply_timeout_seconds"] == 60
    assert plan["reminder_timeout_seconds"] == 8.5 * 3600


def put_fields(aws, *fields):
    for f in fields:
        aws["fields"].put_item(Item={**f, "lat": Decimal(str(f["lat"])), "lon": Decimal(str(f["lon"]))})


def test_frost_check_starts_workflow_only_for_cold_fields(aws):
    put_fields(aws, FIELD, {**FIELD, "field_id": "warm", "lat": 10.0})
    now = datetime(2023, 1, 16, 17, 0, tzinfo=IST)

    def fetch(lat, lon):
        return night_payload(date(2023, 1, 16), temp=-1 if lat > 20 else 12)

    aws["stubs"]["stepfunctions"].add_response(
        "start_execution", {"executionArn": "arn:x", "startDate": now},
        {"stateMachineArn": ANY, "name": "f1-2023-01-16", "input": ANY})
    summary = frost_check.handler({}, None, now=now, fetch=fetch)
    assert summary == {"checked": 2, "warned": 1, "errors": 0}


def test_frost_check_execution_input_matches_state_machine(aws):
    put_fields(aws, FIELD)
    now = datetime(2023, 1, 16, 17, 0, tzinfo=IST)
    _, inp = frost_check.check_field(FIELD, now, fetch=lambda lat, lon: night_payload(date(2023, 1, 16), -1))
    for key in ("field", "score", "alert_date", "reply_timeout_seconds",
                "reminder_timeout_seconds", "morning_check_at"):
        assert key in inp
    assert inp["score"]["level"] == "high"
    json.dumps(inp)  # must be JSON-serialisable for start_execution


def test_frost_check_skips_already_started(aws):
    put_fields(aws, FIELD)
    aws["stubs"]["stepfunctions"].add_client_error("start_execution", "ExecutionAlreadyExists")
    summary = frost_check.handler({}, None, now=datetime(2023, 1, 16, 17, tzinfo=IST),
                                  fetch=lambda lat, lon: night_payload(date(2023, 1, 16), -1))
    assert summary["warned"] == 0 and summary["errors"] == 0


def test_frost_check_counts_weather_errors(aws):
    put_fields(aws, FIELD)

    def broken(lat, lon):
        raise OSError("network down")

    summary = frost_check.handler({}, None, now=datetime(2023, 1, 16, 17, tzinfo=IST), fetch=broken)
    assert summary == {"checked": 1, "warned": 0, "errors": 1}


# ---------- send_alert ----------

def alert_event(**extra):
    return {"field": FIELD, "alert_date": "2023-01-16", "task_token": "tok-1",
            "score": {"score": 100, "level": "high"}, **extra}


def test_send_alert_makes_voice_note_and_stores_token(aws):
    audio = b"ID3fake"
    aws["stubs"]["polly"].add_response(
        "synthesize_speech",
        {"AudioStream": StreamingBody(io.BytesIO(audio), len(audio)), "ContentType": "audio/mpeg"},
        {"Text": ANY, "OutputFormat": "mp3", "VoiceId": "Kajal", "Engine": "neural", "LanguageCode": "hi-IN"})
    out = send_alert.handler(alert_event(), None)

    obj = aws["s3"].get_object(Bucket="audio", Key="audio/f1/2023-01-16.mp3")
    assert obj["Body"].read() == audio
    item = aws["alerts"].get_item(Key={"field_id": "f1", "alert_date": "2023-01-16"})["Item"]
    assert item["task_token"] == "tok-1" and item["status"] == "sent"
    # flowering mustard advice from rules/advice.csv: no irrigation
    assert "सिंचाई न करें" in item["advice_hi"]
    assert item["advice_verified"] is False
    assert out["audio_url"].startswith("https://")


def test_send_alert_reminder_replaces_token_without_new_voice_note(aws):
    aws["alerts"].put_item(Item={"field_id": "f1", "alert_date": "2023-01-16",
                                 "task_token": "tok-1", "status": "sent"})
    out = send_alert.handler(alert_event(task_token="tok-2", reminder=True), None)
    item = aws["alerts"].get_item(Key={"field_id": "f1", "alert_date": "2023-01-16"})["Item"]
    assert item["task_token"] == "tok-2" and item["status"] == "reminded"
    assert out["reminder"] is True
    # no Polly response was queued, so a Polly call would have failed the test


# ---------- reply ----------

def put_alert(aws, alert_date="2023-01-16", token="tok-1"):
    aws["alerts"].put_item(Item={"field_id": "f1", "alert_date": alert_date,
                                 "task_token": token, "status": "sent"})


def test_reply_resumes_workflow_and_saves_choice(aws):
    put_alert(aws)
    aws["stubs"]["stepfunctions"].add_response(
        "send_task_success", {}, {"taskToken": "tok-1", "output": json.dumps({"reply": "covered"})})
    resp = reply.handler(api_event({"choice": "Covered"}, "f1"), None)
    assert resp["statusCode"] == 200
    item = aws["alerts"].get_item(Key={"field_id": "f1", "alert_date": "2023-01-16"})["Item"]
    assert item["reply"] == "covered" and "task_token" not in item

    again = reply.handler(api_event({"choice": "skipped"}, "f1"), None)
    assert again["statusCode"] == 409


def test_reply_uses_latest_alert(aws):
    put_alert(aws, "2023-01-15", "old")
    put_alert(aws, "2023-01-16", "new")
    aws["stubs"]["stepfunctions"].add_response(
        "send_task_success", {}, {"taskToken": "new", "output": ANY})
    assert body_of(reply.handler(api_event({"choice": "irrigated"}, "f1"), None))["alert_date"] == "2023-01-16"


def test_reply_rejects_bad_choice(aws):
    put_alert(aws)
    assert reply.handler(api_event({"choice": "maybe"}, "f1"), None)["statusCode"] == 400


def test_reply_unknown_field(aws):
    assert reply.handler(api_event({"choice": "skipped"}, "nope"), None)["statusCode"] == 404


def test_reply_after_window_closed(aws):
    put_alert(aws)
    aws["stubs"]["stepfunctions"].add_client_error("send_task_success", "TaskTimedOut")
    assert reply.handler(api_event({"choice": "skipped"}, "f1"), None)["statusCode"] == 410


# ---------- morning_check ----------

def test_morning_check_records_observed_night(aws):
    put_alert(aws)
    fetch = lambda lat, lon, past_days: night_payload(date(2023, 1, 16), temp=-1)
    out = morning_check.handler({"field": FIELD, "alert_date": "2023-01-16",
                                 "reply": {"reply": "irrigated"}}, None, fetch=fetch)
    item = aws["alerts"].get_item(Key={"field_id": "f1", "alert_date": "2023-01-16"})["Item"]
    assert item["status"] == "checked" and item["observed_level"] == "high"
    assert item["observed_night"]["min_temp_c"] == -1
    assert item["reply"] == "irrigated" and "task_token" not in item
    assert out["reply"] == "irrigated"


def test_morning_check_keeps_existing_reply(aws):
    aws["alerts"].put_item(Item={"field_id": "f1", "alert_date": "2023-01-16", "reply": "covered"})
    fetch = lambda lat, lon, past_days: night_payload(date(2023, 1, 16), temp=8)
    morning_check.handler({"field": FIELD, "alert_date": "2023-01-16", "reply": {"reply": "none"}},
                          None, fetch=fetch)
    item = aws["alerts"].get_item(Key={"field_id": "f1", "alert_date": "2023-01-16"})["Item"]
    assert item["reply"] == "covered" and item["observed_level"] == "low"
