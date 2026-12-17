"""POST /fields: register a farmer's field (location + crop + stage)."""
import uuid
from datetime import datetime, timezone

from backend.advice import load_rules
from backend.handlers.common import fields_table, parse_body, response, to_dynamo

REQUIRED = ("phone", "lat", "lon", "crop", "stage")
# Rough box around India, to catch swapped or mistyped coordinates.
LAT_RANGE = (6.0, 38.0)
LON_RANGE = (68.0, 98.0)


def validate(body, rules):
    missing = [k for k in REQUIRED if body.get(k) in (None, "")]
    if missing:
        return f"missing fields: {', '.join(missing)}"
    try:
        lat, lon = float(body["lat"]), float(body["lon"])
    except (TypeError, ValueError):
        return "lat and lon must be numbers"
    if not (LAT_RANGE[0] <= lat <= LAT_RANGE[1] and LON_RANGE[0] <= lon <= LON_RANGE[1]):
        return "lat/lon is outside India"
    # Only accept crop/stage pairs we have advice for, so every alert has advice.
    if (str(body["crop"]).strip().lower(), str(body["stage"]).strip().lower()) not in rules:
        return f"no advice for crop={body['crop']!r} stage={body['stage']!r}"
    return None


def handler(event, context):
    body = parse_body(event)
    if body is None:
        return response(400, {"error": "body must be a JSON object"})
    error = validate(body, load_rules())
    if error:
        return response(400, {"error": error})
    item = {
        "field_id": str(uuid.uuid4()),
        "phone": str(body["phone"]).strip(),
        "name": str(body.get("name", "")).strip(),
        "district": str(body.get("district", "")).strip(),
        "lat": float(body["lat"]),
        "lon": float(body["lon"]),
        "crop": str(body["crop"]).strip().lower(),
        "stage": str(body["stage"]).strip().lower(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    fields_table().put_item(Item=to_dynamo(item))
    return response(201, {"field_id": item["field_id"]})
