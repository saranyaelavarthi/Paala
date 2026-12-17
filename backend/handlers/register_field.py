"""POST /fields: register a farmer's field (location + crop + stage).

Returns the field id and a secret token. The token is shown once: we store only
its hash, and every later request about this field must send it in the
X-Field-Token header. No phone number is collected.
"""
import math
import re
import uuid
from datetime import datetime, timezone

from advice import load_rules
from handlers.common import fields_table, hash_token, new_token, parse_body, response, to_dynamo

DISTRICT_RE = re.compile(r"[\w .'-]{0,60}")
REQUIRED = ("lat", "lon", "crop", "stage")
# Rough box around India, to catch swapped or mistyped coordinates.
LAT_RANGE = (6.0, 38.0)
LON_RANGE = (68.0, 98.0)


def validate(body, rules):
    missing = [k for k in REQUIRED if body.get(k) in (None, "")]
    if missing:
        return f"missing fields: {', '.join(missing)}"
    if isinstance(body["lat"], bool) or isinstance(body["lon"], bool):
        return "lat and lon must be numbers"
    try:
        lat, lon = float(body["lat"]), float(body["lon"])
    except (TypeError, ValueError):
        return "lat and lon must be numbers"
    if not (math.isfinite(lat) and math.isfinite(lon)):
        return "lat and lon must be numbers"
    if not (LAT_RANGE[0] <= lat <= LAT_RANGE[1] and LON_RANGE[0] <= lon <= LON_RANGE[1]):
        return "lat/lon is outside India"
    if not isinstance(body["crop"], str) or not isinstance(body["stage"], str):
        return "crop and stage must be text"
    district = body.get("district", "")
    if not isinstance(district, str) or not DISTRICT_RE.fullmatch(district.strip()):
        return "district must be plain text up to 60 characters"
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
    token = new_token()
    item = {
        "field_id": str(uuid.uuid4()),
        "token_hash": hash_token(token),
        "district": str(body.get("district", "")).strip(),
        "lat": float(body["lat"]),
        "lon": float(body["lon"]),
        "crop": str(body["crop"]).strip().lower(),
        "stage": str(body["stage"]).strip().lower(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    fields_table().put_item(Item=to_dynamo(item))
    return response(201, {"field_id": item["field_id"], "token": token})
