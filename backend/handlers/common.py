"""Shared helpers for the Lambda handlers: AWS clients, settings and API responses."""
import json
import os
from decimal import Decimal
from functools import lru_cache

import boto3

REPLY_CHOICES = ("irrigated", "covered", "skipped")


@lru_cache(maxsize=None)
def client(name):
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
        "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"},
        "body": json.dumps(body, ensure_ascii=False, default=_json_default),
    }


def parse_body(event):
    try:
        body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return None
    return body if isinstance(body, dict) else None
