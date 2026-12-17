"""Step Functions task (waitForTaskToken): make the Hindi voice note and store
the alert with the task token, so the reply endpoint can resume the workflow.

Called twice per alert night: first at 17:00 (reminder=False), and again at
21:00 if the farmer has not replied (reminder=True). The reminder reuses the
same voice note and replaces the stored task token with the new one.
"""
import os
from datetime import datetime, timezone

from botocore.exceptions import ClientError

from advice import get_advice
from handlers.common import alerts_table, client, to_dynamo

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

    run_id = event.get("run_id")
    if event.get("reminder"):
        # If a newer run (a second replay) took over this alert, leave its token alone.
        extra = {}
        values = {":t": event["task_token"], ":s": "reminded", ":now": now}
        if run_id:
            extra["ConditionExpression"] = "attribute_not_exists(run_id) OR run_id = :r"
            values[":r"] = run_id
        try:
            table.update_item(
                Key={"field_id": field["field_id"], "alert_date": alert_date},
                UpdateExpression="SET task_token = :t, #s = :s, reminded_at = :now",
                ExpressionAttributeNames={"#s": "status"},
                ExpressionAttributeValues=values,
                **extra,
            )
        except ClientError as e:
            if e.response["Error"]["Code"] != "ConditionalCheckFailedException":
                raise
        return {"audio_url": audio_url(key), "reminder": True}

    advice = get_advice(field["crop"], field["stage"])
    replay = event.get("replay")
    advice_hi, advice_en = advice.advice_hi, advice.advice_en
    if replay:
        # A replay is about a night that is over: past tense, and it says so first (voice note too).
        from handlers.replay_field import past_tense
        advice_hi, advice_en = past_tense(advice_hi, advice_en)
    spoken = f"{replay['notice_hi']} {advice_hi}" if replay else advice_hi
    synthesize_to_s3(spoken, key)
    table.put_item(Item=to_dynamo({
        "field_id": field["field_id"],
        "alert_date": alert_date,
        "crop": field["crop"],
        "stage": field["stage"],
        "score": event["score"],
        "advice_hi": advice_hi,
        "advice_en": advice_en,
        "source_url": advice.source_url,
        "advice_verified": advice.verified,
        "audio_key": key,
        "task_token": event["task_token"],
        "status": "sent",
        "sent_at": now,
        **({"run_id": run_id} if run_id else {}),
        **({"replay": replay} if replay else {}),
    }))
    return {"audio_url": audio_url(key), "reminder": False}
