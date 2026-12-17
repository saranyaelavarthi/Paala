"""06:30 IST morning check: record what last night actually looked like
(model values for the past night, not a station reading) next to the alert
and the farmer's reply, so we can review alerts later."""
from datetime import date, datetime, timezone

from frost import frost_score
from handlers.common import alerts_table, to_dynamo
from weather import fetch_hourly, summarize_night


REPLAY_LABEL = "Replay morning check (16 Jan 2023 replay; no weather stored)"


def handler(event, context, fetch=fetch_hourly):
    field = event["field"]
    alert_date = event["alert_date"]
    reply = (event.get("reply") or {}).get("reply", "none")
    if event.get("replay"):
        # A replay is about 16 Jan 2023. Tonight's real weather says nothing about it, so store none.
        alerts_table().update_item(
            Key={"field_id": field["field_id"], "alert_date": alert_date},
            UpdateExpression="SET reply = if_not_exists(reply, :r), #s = :s, checked_at = :now, "
                             "morning_check_label = :label REMOVE task_token",
            ExpressionAttributeNames={"#s": "status"},
            ExpressionAttributeValues={":r": reply, ":s": "checked", ":now": datetime.now(timezone.utc).isoformat(),
                                       ":label": REPLAY_LABEL},
        )
        return {"replay": True, "label": REPLAY_LABEL, "reply": reply}
    night = summarize_night(fetch(field["lat"], field["lon"], past_days=1),
                            date.fromisoformat(alert_date))
    s = frost_score(**night)
    alerts_table().update_item(
        Key={"field_id": field["field_id"], "alert_date": alert_date},
        UpdateExpression="SET observed_night = :o, observed_score = :sc, observed_level = :l, "
                         "reply = if_not_exists(reply, :r), #s = :s, checked_at = :now "
                         "REMOVE task_token",
        ExpressionAttributeNames={"#s": "status"},
        ExpressionAttributeValues=to_dynamo({
            ":o": night, ":sc": s.score, ":l": s.level, ":r": reply,
            ":s": "checked", ":now": datetime.now(timezone.utc).isoformat(),
        }),
    )
    return {"observed_score": s.score, "observed_level": s.level, "reply": reply}
