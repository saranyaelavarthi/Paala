"""Step Functions task (waitForTaskToken): make the Hindi voice note and store
the alert with the task token, so the reply endpoint can resume the workflow.

Called twice per alert night: first at 17:00 (reminder=False), and again at
21:00 if the farmer has not replied (reminder=True). The reminder reuses the
same voice note and replaces the stored task token with the new one.
"""
import os
from datetime import datetime, timezone

from backend.advice import get_advice
from backend.handlers.common import alerts_table, client, to_dynamo

AUDIO_URL_SECONDS = 24 * 3600


def audio_key(field_id, alert_date):
    return f"audio/{field_id}/{alert_date}.mp3"


def synthesize_to_s3(text, key):
    speech = client("polly").synthesize_speech(
        Text=text,
        OutputFormat="mp3",
        VoiceId=os.environ.get("POLLY_VOICE", "Kajal"),
        Engine=os.environ.get("POLLY_ENGINE", "neural"),
        LanguageCode="hi-IN",
    )
    client("s3").put_object(
        Bucket=os.environ["AUDIO_BUCKET"],
        Key=key,
        Body=speech["AudioStream"].read(),
        ContentType="audio/mpeg",
    )


def audio_url(key):
    return client("s3").generate_presigned_url(
        "get_object",
        Params={"Bucket": os.environ["AUDIO_BUCKET"], "Key": key},
        ExpiresIn=AUDIO_URL_SECONDS,
    )


def handler(event, context):
    field = event["field"]
    alert_date = event["alert_date"]
    key = audio_key(field["field_id"], alert_date)
    now = datetime.now(timezone.utc).isoformat()
    table = alerts_table()

    if event.get("reminder"):
        table.update_item(
            Key={"field_id": field["field_id"], "alert_date": alert_date},
            UpdateExpression="SET task_token = :t, #s = :s, reminded_at = :now",
            ExpressionAttributeNames={"#s": "status"},
            ExpressionAttributeValues={":t": event["task_token"], ":s": "reminded", ":now": now},
        )
        return {"audio_url": audio_url(key), "reminder": True}

    advice = get_advice(field["crop"], field["stage"])
    synthesize_to_s3(advice.advice_hi, key)
    table.put_item(Item=to_dynamo({
        "field_id": field["field_id"],
        "alert_date": alert_date,
        "phone": field["phone"],
        "crop": field["crop"],
        "stage": field["stage"],
        "score": event["score"],
        "advice_hi": advice.advice_hi,
        "advice_en": advice.advice_en,
        "advice_verified": advice.verified,
        "audio_key": key,
        "task_token": event["task_token"],
        "status": "sent",
        "sent_at": now,
    }))
    # Delivery to the farmer's phone is not built yet; the link is returned and logged.
    return {"audio_url": audio_url(key), "reminder": False}
