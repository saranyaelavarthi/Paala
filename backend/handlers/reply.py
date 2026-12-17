"""POST /alerts/{field_id}/reply: the farmer taps Irrigated / Covered / Skipped.

Body: {"choice": "irrigated" | "covered" | "skipped", "alert_date": "YYYY-MM-DD" (optional)}.
Without alert_date we use the field's latest alert.
Needs the field's token in the X-Field-Token header.
"""
import json
from datetime import datetime, timezone

from boto3.dynamodb.conditions import Key

from handlers.common import REPLY_CHOICES, alerts_table, authorize, client, parse_body, response


def find_alert(field_id, alert_date=None):
    table = alerts_table()
    if alert_date:
        return table.get_item(Key={"field_id": field_id, "alert_date": alert_date}).get("Item")
    items = table.query(
        KeyConditionExpression=Key("field_id").eq(field_id),
        ScanIndexForward=False,
        Limit=1,
    )["Items"]
    return items[0] if items else None


def handler(event, context):
    field_id = (event.get("pathParameters") or {}).get("field_id")
    body = parse_body(event)
    if not field_id or body is None:
        return response(400, {"error": "need field_id in the path and a JSON body"})
    _, denied = authorize(event, field_id)
    if denied:
        return denied
    choice = str(body.get("choice", "")).strip().lower()
    if choice not in REPLY_CHOICES:
        return response(400, {"error": f"choice must be one of {', '.join(REPLY_CHOICES)}"})

    alert = find_alert(field_id, body.get("alert_date"))
    if not alert:
        return response(404, {"error": "no alert found"})
    if not alert.get("task_token"):
        return response(409, {"error": "this alert already has a reply", "reply": alert.get("reply")})

    sfn = client("stepfunctions")
    try:
        sfn.send_task_success(taskToken=alert["task_token"], output=json.dumps({"reply": choice}))
    except (sfn.exceptions.TaskTimedOut, sfn.exceptions.InvalidToken):
        return response(410, {"error": "reply window has closed"})

    alerts_table().update_item(
        Key={"field_id": field_id, "alert_date": alert["alert_date"]},
        UpdateExpression="SET reply = :r, replied_at = :now, #s = :s REMOVE task_token",
        ExpressionAttributeNames={"#s": "status"},
        ExpressionAttributeValues={":r": choice, ":now": datetime.now(timezone.utc).isoformat(),
                                   ":s": "replied"},
    )
    return response(200, {"field_id": field_id, "alert_date": alert["alert_date"], "reply": choice})
