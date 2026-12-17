"""POST /alerts/{field_id}/morning: the farmer says if they see frost damage.

Body: {"answer": "yes" | "no" | "not_sure", "alert_date": "YYYY-MM-DD" (optional)}.
Without alert_date we use the field's latest alert. Needs X-Field-Token.
The answer is stored on the alert next to the farmer's evening reply.
"""
from datetime import datetime, timezone

from handlers.common import (MORNING_ANSWERS, alerts_table, authorize, parse_body, response,
                             valid_date, valid_id)
from handlers.reply import find_alert


def handler(event, context):
    field_id = (event.get("pathParameters") or {}).get("field_id")
    body = parse_body(event)
    if not valid_id(field_id) or body is None:
        return response(400, {"error": "need field_id in the path and a JSON body"})
    if body.get("alert_date") is not None and not valid_date(body["alert_date"]):
        return response(400, {"error": "alert_date must be YYYY-MM-DD"})
    _, denied = authorize(event, field_id)
    if denied:
        return denied
    answer = body.get("answer", "")
    answer = answer.strip().lower() if isinstance(answer, str) else None
    if answer not in MORNING_ANSWERS:
        return response(400, {"error": f"answer must be one of {', '.join(MORNING_ANSWERS)}"})

    alert = find_alert(field_id, body.get("alert_date"))
    if not alert:
        return response(404, {"error": "no alert found"})

    alerts_table().update_item(
        Key={"field_id": field_id, "alert_date": alert["alert_date"]},
        UpdateExpression="SET morning_answer = :a, morning_answered_at = :now",
        ExpressionAttributeValues={":a": answer, ":now": datetime.now(timezone.utc).isoformat()},
    )
    return response(200, {"field_id": field_id, "alert_date": alert["alert_date"], "morning_answer": answer})
