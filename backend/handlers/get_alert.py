"""GET /fields/{field_id}/alert: tonight's alert for a field. Needs the X-Field-Token header.

"Tonight" is the night that starts on today's evening. Before noon (IST) it is the night
that started yesterday evening, so a farmer checking at 06:00 still sees last night's alert.

Returns the risk, the Hindi and English advice with its source, a fresh link to the
voice note, and a WhatsApp share text with a wa.me link. The wa.me link has no phone
number in it: WhatsApp asks the farmer who to send it to.
"""
import os
import urllib.parse
from datetime import datetime, timedelta, timezone

from advice import source_label
from handlers.common import alerts_table, authorize, client, from_dynamo, response, valid_id
from weather import IST

AUDIO_URL_SECONDS = 6 * 3600
NEW_DAY_HOUR = 12
LEVEL_HI = {"high": "अधिक", "medium": "मध्यम", "low": "कम"}


def tonight(now):
    now = now.astimezone(IST)
    day = now.date() if now.hour >= NEW_DAY_HOUR else now.date() - timedelta(days=1)
    return day.isoformat()


def share_text(alert):
    level = alert["score"]["level"]
    replay = alert.get("replay")
    heading = ("रीप्ले: 16 जनवरी 2023 की रात / Replay: night of 16 Jan 2023" if replay
               else f"पाला चेतावनी / Frost warning ({alert['alert_date']})")
    lines = ([replay["notice_hi"], replay["notice_en"]] if replay else []) + [
        heading,
        f"खतरा / Risk: {LEVEL_HI.get(level, level)} / {level}",
        alert["advice_hi"],
        alert["advice_en"],
        f"स्रोत / Source: {source_label(alert.get('source_url')) or 'not given'}",
    ]
    url = alert.get("source_url") or ""
    if url.startswith("http"):
        lines.append(url)  # plain text has no hidden link target, so the link goes on its own line
    return "\n".join(lines)


SIGNAL_KEYS = ("min_temp_c", "cloud_cover_pct", "wind_kmh", "dew_point_c")


def signals(alert):
    """The four weather numbers the score was built from, stored with the alert at creation."""
    tonight = (alert.get("score") or {}).get("tonight") or {}
    if not all(k in tonight for k in SIGNAL_KEYS):
        return None
    return {k: float(tonight[k]) for k in SIGNAL_KEYS}


def whatsapp_link(text):
    return "https://wa.me/?text=" + urllib.parse.quote(text, safe="")


def audio_url(key):
    return client("s3").generate_presigned_url(
        "get_object",
        Params={"Bucket": os.environ["AUDIO_BUCKET"], "Key": key},
        ExpiresIn=AUDIO_URL_SECONDS,
    )


def handler(event, context, now=None):
    field_id = (event.get("pathParameters") or {}).get("field_id")
    if not valid_id(field_id):
        return response(400, {"error": "bad field_id"})
    _, denied = authorize(event, field_id)
    if denied:
        return denied
    alert_date = tonight(now or datetime.now(timezone.utc))
    item = alerts_table().get_item(Key={"field_id": field_id, "alert_date": alert_date}).get("Item")
    if not item:
        return response(200, {"field_id": field_id, "alert_date": alert_date, "alert": None})
    alert = from_dynamo(item)
    text = share_text(alert)
    return response(200, {
        "field_id": field_id,
        "alert_date": alert_date,
        "alert": {
            "risk": {"score": alert["score"]["score"], "level": alert["score"]["level"]},
            "signals": signals(alert),
            "advice_hi": alert["advice_hi"],
            "advice_en": alert["advice_en"],
            "source_url": alert.get("source_url", ""),
            "source_label": source_label(alert.get("source_url", "")),
            "advice_verified": alert.get("advice_verified", False),
            "audio_url": audio_url(alert["audio_key"]),
            "status": alert.get("status"),
            "reply": alert.get("reply"),
            "replay": ({"notice_hi": alert["replay"]["notice_hi"], "notice_en": alert["replay"]["notice_en"],
                        "station": alert["replay"]["station"]} if alert.get("replay") else None),
        },
        "share": {"text": text, "whatsapp_url": whatsapp_link(text)},
    })
