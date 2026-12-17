"""17:00 IST daily check: score tonight's frost risk for every field and start
the alert workflow for fields that need a warning."""
import json
import logging
import os
from datetime import datetime, time, timedelta, timezone

from frost import frost_score
from handlers.common import client, fields_table, from_dynamo, public_field
from weather import IST, fetch_hourly, summarize_night

log = logging.getLogger()
log.setLevel(logging.INFO)

REMINDER_AT = time(21, 0)
MORNING_CHECK_AT = time(6, 30)
MIN_WAIT_SECONDS = 60


def schedule(now):
    """Work out the reply deadline (21:00), and the morning check (06:30 next day).

    Returns the two waits in seconds (used as Step Functions task timeouts) and
    the morning check time in UTC (used by the Wait state).
    """
    now = now.astimezone(IST)
    reminder = datetime.combine(now.date(), REMINDER_AT, tzinfo=IST)
    morning = datetime.combine(now.date() + timedelta(days=1), MORNING_CHECK_AT, tzinfo=IST)
    reply_wait = max(MIN_WAIT_SECONDS, int((reminder - now).total_seconds()))
    reminder_wait = max(MIN_WAIT_SECONDS, int((morning - max(now, reminder)).total_seconds()))
    return {
        "alert_date": now.date().isoformat(),
        "reply_timeout_seconds": reply_wait,
        "reminder_timeout_seconds": reminder_wait,
        "morning_check_at": morning.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


def all_fields():
    table = fields_table()
    resp = table.scan()
    items = resp["Items"]
    while "LastEvaluatedKey" in resp:
        resp = table.scan(ExclusiveStartKey=resp["LastEvaluatedKey"])
        items += resp["Items"]
    # The token hash stays in DynamoDB; it must not end up in workflow input or logs.
    return [public_field(from_dynamo(i)) for i in items]


def check_field(field, now, fetch=fetch_hourly):
    plan = schedule(now)
    tonight = summarize_night(fetch(field["lat"], field["lon"]), now.astimezone(IST).date())
    s = frost_score(**tonight)
    return s, {
        "field": field,
        "score": {"score": s.score, "level": s.level, "tonight": tonight},
        **plan,
        "replay": None,  # only a replay sets this; the state machine reads it
    }


def start_workflow(execution_input):
    sfn = client("stepfunctions")
    name = f"{execution_input['field']['field_id']}-{execution_input['alert_date']}"
    try:
        sfn.start_execution(
            stateMachineArn=os.environ["STATE_MACHINE_ARN"],
            name=name,
            input=json.dumps(execution_input),
        )
        return True
    except sfn.exceptions.ExecutionAlreadyExists:
        log.info("workflow %s already started, skipping", name)
        return False


def handler(event, context, now=None, fetch=fetch_hourly):
    now = now or datetime.now(timezone.utc)
    summary = {"checked": 0, "warned": 0, "errors": 0}
    for field in all_fields():
        summary["checked"] += 1
        try:
            s, execution_input = check_field(field, now, fetch)
        except Exception:
            log.exception("frost check failed for field %s", field.get("field_id"))
            summary["errors"] += 1
            continue
        log.info("field %s score %s level %s", field["field_id"], s.score, s.level)
        if s.warn and start_workflow(execution_input):
            summary["warned"] += 1
    log.info("summary %s", summary)
    return summary
