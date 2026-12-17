"""POST /fields/{field_id}/replay: a clearly labelled REPLAY of a real frost night.

Uses real ERA5 weather for 16 Jan 2023 (copied from data/jan2023 into
backend/rules/replay_2023_01_16.json), scores it with the normal frost score and
starts the normal state machine with replay set. It is never tonight's forecast.

Needs the field's X-Field-Token. At most MAX_REPLAYS_PER_DAY per field per day,
counted on the field's row in DynamoDB. A replay never overwrites a real alert.
"""
import json
import os
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path

from botocore.exceptions import ClientError

from frost import frost_score
from handlers.common import alerts_table, authorize, client, fields_table, parse_body, response, valid_id
from handlers.get_alert import tonight
from weather import IST

MAX_REPLAYS_PER_DAY = 3
DATA = Path(__file__).resolve().parent.parent / "rules" / "replay_2023_01_16.json"
CROP_STATION = {"potato": "jalandhar", "mustard": "hanumangarh"}
# Replays use short waits so a demo finishes in minutes: reply 15 min, reminder 15 min, morning step at 35 min.
REPLY_WAIT = 900
REMINDER_WAIT = 900
MORNING_AFTER = timedelta(minutes=35)


@lru_cache(maxsize=1)
def load_data():
    return json.loads(DATA.read_text(encoding="utf-8"))


def pick_station(field, data=None):
    """The station named like the field's district, else Jalandhar for potato and Hanumangarh for mustard."""
    stations = (data or load_data())["stations"]
    district = str(field.get("district", "")).strip().lower()
    if district in stations:
        return district
    return CROP_STATION.get(field.get("crop"), "hanumangarh")


def notices(station):
    s = load_data()["stations"][station]
    return (f"Replay: real weather from 16 Jan 2023, {s['name_en']}. Not tonight's forecast.",
            f"रीप्ले: यह 16 जनवरी 2023 का असली मौसम है, {s['name_hi']}। आज रात का पूर्वानुमान नहीं है।")


PAST_HI_PREFIX = "आज रात पाला पड़ने की संभावना है। "
PAST_EN_PREFIX = "Frost is likely tonight. "


def past_tense(advice_hi, advice_en):
    """Re-word the frame of an advice row for a night that is over. The advice itself
    (the rest of the sentence from rules/advice.csv) is kept word for word, except that
    "this evening" becomes "that evening"."""
    if advice_hi.startswith(PAST_HI_PREFIX):
        hi = "उस रात पाला पड़ने की संभावना थी। उस समय सलाह यह होती: " + advice_hi[len(PAST_HI_PREFIX):]
    else:
        hi = "उस रात की सलाह: " + advice_hi
    rest = advice_en[len(PAST_EN_PREFIX):] if advice_en.startswith(PAST_EN_PREFIX) else advice_en
    en = "On that night frost was likely. The advice then would have been: " + rest.replace("this evening", "that evening")
    return hi, en


def take_replay_slot(field_id, day):
    """Count one replay for this field today. Returns False when the daily cap is used up."""
    table = fields_table()
    key = {"field_id": field_id}
    try:
        table.update_item(
            Key=key,
            UpdateExpression="SET replay_count = replay_count + :one",
            ConditionExpression="replay_day = :d AND replay_count < :max",
            ExpressionAttributeValues={":one": 1, ":d": day, ":max": MAX_REPLAYS_PER_DAY},
        )
        return True
    except ClientError as e:
        if e.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
    try:
        table.update_item(
            Key=key,
            UpdateExpression="SET replay_day = :d, replay_count = :one",
            ConditionExpression="attribute_not_exists(replay_day) OR replay_day <> :d",
            ExpressionAttributeValues={":one": 1, ":d": day},
        )
        return True
    except ClientError as e:
        if e.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
        return False


def handler(event, context, now=None):
    field_id = (event.get("pathParameters") or {}).get("field_id")
    if not valid_id(field_id) or parse_body(event) is None:
        return response(400, {"error": "need field_id in the path"})
    field, denied = authorize(event, field_id)
    if denied:
        return denied
    now = now or datetime.now(timezone.utc)
    alert_date = tonight(now)

    existing = alerts_table().get_item(Key={"field_id": field_id, "alert_date": alert_date}).get("Item")
    if existing and not existing.get("replay"):
        return response(409, {"error": "a real alert already exists for tonight"})

    station = pick_station(field)
    night = {k: load_data()["stations"][station][k]
             for k in ("min_temp_c", "cloud_cover_pct", "wind_kmh", "dew_point_c")}
    s = frost_score(**night)
    if not s.warn:
        return response(409, {"error": "this replay night gives no warning for this station"})

    day = now.astimezone(IST).date().isoformat()
    if not take_replay_slot(field_id, day):
        return response(429, {"error": f"replay limit reached ({MAX_REPLAYS_PER_DAY} per field per day)"})

    notice_en, notice_hi = notices(station)
    n = int(fields_table().get_item(Key={"field_id": field_id})["Item"]["replay_count"])
    public = {k: v for k, v in field.items() if k not in ("token_hash", "replay_day", "replay_count")}
    execution_input = {
        "field": public,
        "score": {"score": s.score, "level": s.level, "tonight": night},
        "alert_date": alert_date,
        "reply_timeout_seconds": REPLY_WAIT,
        "reminder_timeout_seconds": REMINDER_WAIT,
        "morning_check_at": (now + MORNING_AFTER).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "replay": {"station": station, "date": "2023-01-16", "notice_en": notice_en, "notice_hi": notice_hi},
    }
    client("stepfunctions").start_execution(
        stateMachineArn=os.environ["STATE_MACHINE_ARN"],
        name=f"{field_id}-{alert_date}-replay{n}",
        input=json.dumps(execution_input),
    )
    return response(202, {"field_id": field_id, "alert_date": alert_date, "station": station,
                          "risk": {"score": s.score, "level": s.level},
                          "replays_left_today": MAX_REPLAYS_PER_DAY - n})
