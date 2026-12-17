"""Shared helpers for the Lambda handlers: AWS clients, settings and API responses."""
import hashlib
import hmac
import json
import os
import re
import secrets
from datetime import datetime
from decimal import Decimal
from functools import lru_cache

import boto3
from botocore.config import Config

REPLY_CHOICES = ("irrigated", "covered", "skipped")
TOKEN_HEADER = "x-field-token"
MORNING_ANSWERS = ("yes", "no", "not_sure")
MAX_BODY_BYTES = 4096
_ID_RE = re.compile(r"[A-Za-z0-9-]{1,64}")
_DATE_RE = re.compile(r"\d{4}-\d{2}-\d{2}")


def allowed_origin():
    """The one website allowed to call the API from a browser. Set ALLOWED_ORIGIN in the stack."""
    return os.environ.get("ALLOWED_ORIGIN") or "http://localhost:5173"


def valid_id(value):
    return isinstance(value, str) and _ID_RE.fullmatch(value) is not None


def valid_date(value):
    """YYYY-MM-DD and a real calendar date."""
    if not isinstance(value, str) or not _DATE_RE.fullmatch(value):
        return False
    try:
        datetime.strptime(value, "%Y-%m-%d")
    except ValueError:
        return False
    return True


REGION = "ap-south-1"


def region():
    return os.environ.get("AWS_REGION") or os.environ.get("AWS_DEFAULT_REGION") or REGION


@lru_cache(maxsize=None)
def client(name):
    if name == "s3":
        # Presigned links must name the regional host and use signature v4, otherwise
        # S3 answers 307 / AuthorizationQueryParametersError and the voice note will not play.
        r = region()
        return boto3.client("s3", region_name=r, endpoint_url=f"https://s3.{r}.amazonaws.com",
                            config=Config(signature_version="s3v4", s3={"addressing_style": "virtual"}))
    return boto3.client(name)


@lru_cache(maxsize=None)
def table(env_name):
    return boto3.resource("dynamodb").Table(os.environ[env_name])


def fields_table():
    return table("FIELDS_TABLE")


def alerts_table():
    return table("ALERTS_TABLE")


def to_dynamo(value):
    """DynamoDB rejects Python floats; store numbers as Decimal."""
    return json.loads(json.dumps(value), parse_float=Decimal)


def _json_default(o):
    if isinstance(o, Decimal):
        return int(o) if o == o.to_integral_value() else float(o)
    raise TypeError(f"not JSON serialisable: {type(o)}")


def from_dynamo(value):
    return json.loads(json.dumps(value, default=_json_default))


def response(status, body):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": allowed_origin(),
                    "Vary": "Origin"},
        "body": json.dumps(body, ensure_ascii=False, default=_json_default),
    }


def new_token():
    """A random secret for one field. Only the farmer's device keeps it."""
    return secrets.token_urlsafe(32)


def hash_token(token):
    # The token is 32 random bytes, so a plain SHA-256 is enough; we never store the token itself.
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def public_field(field):
    """The field without its token hash, safe to pass to the workflow or return to a client."""
    return {k: v for k, v in field.items() if k != "token_hash"}


def request_token(event):
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    return headers.get(TOKEN_HEADER)


def authorize(event, field_id):
    """Return (field, None) if the request carries this field's token, else (None, error response).

    An unknown field and a wrong token both give 403, so the answer does not reveal
    which field ids exist.
    """
    token = request_token(event)
    if not token:
        return None, response(401, {"error": f"missing {TOKEN_HEADER} header"})
    field = fields_table().get_item(Key={"field_id": field_id}).get("Item") if field_id else None
    if not field or not hmac.compare_digest(field.get("token_hash", ""), hash_token(token)):
        return None, response(403, {"error": "forbidden"})
    return from_dynamo(field), None


def parse_body(event):
    raw = event.get("body") or "{}"
    if not isinstance(raw, str) or len(raw.encode("utf-8")) > MAX_BODY_BYTES:
        return None
    try:
        body = json.loads(raw)
    except json.JSONDecodeError:
        return None
    return body if isinstance(body, dict) else None
