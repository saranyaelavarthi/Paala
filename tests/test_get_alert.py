import json
from datetime import datetime
from decimal import Decimal
from urllib.parse import parse_qs, urlparse

import pytest

from handlers import get_alert
from handlers.common import hash_token
from weather import IST

TOKEN = "secret-token-f1"
EVENING = datetime(2023, 1, 16, 19, 0, tzinfo=IST)


def event(token=TOKEN, field_id="f1"):
    return {"pathParameters": {"field_id": field_id},
            "headers": {"X-Field-Token": token} if token else {}}


@pytest.fixture
def stored(aws):
    aws["fields"].put_item(Item={"field_id": "f1", "crop": "mustard", "stage": "flowering",
                                 "lat": Decimal("29.58"), "lon": Decimal("74.32"),
                                 "token_hash": hash_token(TOKEN)})
    aws["alerts"].put_item(Item={
        "field_id": "f1", "alert_date": "2023-01-16",
        "score": {"score": Decimal(75), "level": "high"},
        "advice_hi": "फूल वाली सरसों में सिंचाई न करें।",
        "advice_en": "Do not irrigate the flowering mustard.",
        "source_url": "source: TO VERIFY", "advice_verified": False,
        "audio_key": "audio/f1/2023-01-16.mp3", "status": "sent", "task_token": "tok-secret",
    })
    return aws


@pytest.mark.parametrize("now,expected", [
    (datetime(2023, 1, 16, 17, 0, tzinfo=IST), "2023-01-16"),
    (datetime(2023, 1, 16, 23, 59, tzinfo=IST), "2023-01-16"),
    (datetime(2023, 1, 17, 6, 30, tzinfo=IST), "2023-01-16"),   # next morning: still last night
    (datetime(2023, 1, 17, 12, 0, tzinfo=IST), "2023-01-17"),
])
def test_tonight(now, expected):
    assert get_alert.tonight(now) == expected


def test_returns_alert_with_advice_source_audio_and_share(stored):
    resp = get_alert.handler(event(), None, now=EVENING)
    assert resp["statusCode"] == 200
    body = json.loads(resp["body"])
    a = body["alert"]
    assert a["risk"] == {"score": 75, "level": "high"}
    assert "सिंचाई न करें" in a["advice_hi"] and "Do not irrigate" in a["advice_en"]
    assert a["source_url"] == "source: TO VERIFY" and a["advice_verified"] is False
    assert a["audio_url"].startswith("https://")
    assert "audio/f1/2023-01-16.mp3" in a["audio_url"] and "Expires" in a["audio_url"]
    # internal fields never leave the API
    assert "tok-secret" not in resp["body"] and "token_hash" not in resp["body"]


def test_share_text_and_whatsapp_link(stored):
    body = json.loads(get_alert.handler(event(), None, now=EVENING)["body"])
    text = body["share"]["text"]
    assert "फूल वाली सरसों में सिंचाई न करें।" in text
    assert "Do not irrigate the flowering mustard." in text
    assert "अधिक / high" in text and "source: TO VERIFY" in text
    assert "https://" not in text  # not a link, so no long URL in the text

    url = urlparse(body["share"]["whatsapp_url"])
    assert url.scheme == "https" and url.netloc == "wa.me" and url.path == "/"  # no phone number
    assert parse_qs(url.query)["text"] == [text]


def test_no_alert_tonight(stored):
    resp = get_alert.handler(event(), None, now=datetime(2023, 1, 20, 18, 0, tzinfo=IST))
    body = json.loads(resp["body"])
    assert resp["statusCode"] == 200 and body["alert"] is None and "share" not in body


def test_needs_token(stored):
    assert get_alert.handler(event(token=None), None, now=EVENING)["statusCode"] == 401


def test_wrong_token(stored):
    assert get_alert.handler(event(token="nope"), None, now=EVENING)["statusCode"] == 403


def test_unknown_field(stored):
    assert get_alert.handler(event(field_id="other"), None, now=EVENING)["statusCode"] == 403


def test_share_text_shows_label_and_link_on_own_line():
    alert = {"score": {"level": "high"}, "alert_date": "2023-01-16", "advice_hi": "h", "advice_en": "e",
             "source_url": "https://epubs.icar.org.in/index.php/IndFarm/article/view/49947"}
    lines = get_alert.share_text(alert).split("\n")
    assert "स्रोत / Source: ICAR Indian Farming, CPRI scientists (2014)" in lines
    assert lines[-1] == alert["source_url"]


def test_signals_are_returned_when_the_alert_stored_them(stored):
    stored["alerts"].update_item(
        Key={"field_id": "f1", "alert_date": "2023-01-16"},
        UpdateExpression="SET score = :s",
        ExpressionAttributeValues={":s": {"score": Decimal(75), "level": "high", "tonight": {
            "min_temp_c": Decimal("1.2"), "cloud_cover_pct": Decimal("0"),
            "wind_kmh": Decimal("6.8"), "dew_point_c": Decimal("0.8")}}},
    )
    body = json.loads(get_alert.handler(event(), None, now=EVENING)["body"])
    assert body["alert"]["signals"] == {"min_temp_c": 1.2, "cloud_cover_pct": 0.0, "wind_kmh": 6.8, "dew_point_c": 0.8}


def test_signals_are_null_for_an_older_alert_without_them(stored):
    body = json.loads(get_alert.handler(event(), None, now=EVENING)["body"])
    assert body["alert"]["signals"] is None
