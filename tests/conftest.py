import os

import boto3
import pytest

REGION = "ap-south-1"


@pytest.fixture
def aws(monkeypatch):
    """Fake AWS: moto for DynamoDB and S3; botocore Stubber for Polly and Step Functions."""
    from botocore.stub import Stubber
    from moto import mock_aws

    from handlers import common, frost_check, get_alert, replay_field, reply, send_alert

    # Fake credentials so no test can ever reach a real account.
    for k, v in {
        "AWS_ACCESS_KEY_ID": "testing", "AWS_SECRET_ACCESS_KEY": "testing",
        "AWS_SESSION_TOKEN": "testing", "AWS_DEFAULT_REGION": REGION,
        "FIELDS_TABLE": "fields", "ALERTS_TABLE": "alerts", "AUDIO_BUCKET": "audio",
        "STATE_MACHINE_ARN": f"arn:aws:states:{REGION}:123456789012:stateMachine:frost",
    }.items():
        monkeypatch.setenv(k, v)

    with mock_aws():
        common.table.cache_clear()
        ddb = boto3.resource("dynamodb", region_name=REGION)
        ddb.create_table(
            TableName="fields", BillingMode="PAY_PER_REQUEST",
            AttributeDefinitions=[{"AttributeName": "field_id", "AttributeType": "S"}],
            KeySchema=[{"AttributeName": "field_id", "KeyType": "HASH"}],
        )
        ddb.create_table(
            TableName="alerts", BillingMode="PAY_PER_REQUEST",
            AttributeDefinitions=[{"AttributeName": "field_id", "AttributeType": "S"},
                                  {"AttributeName": "alert_date", "AttributeType": "S"}],
            KeySchema=[{"AttributeName": "field_id", "KeyType": "HASH"},
                       {"AttributeName": "alert_date", "KeyType": "RANGE"}],
        )
        s3 = boto3.client("s3", region_name=REGION)
        s3.create_bucket(Bucket="audio", CreateBucketConfiguration={"LocationConstraint": REGION})

        clients = {
            "s3": s3,
            "polly": boto3.client("polly", region_name=REGION),
            "stepfunctions": boto3.client("stepfunctions", region_name=REGION),
        }
        stubs = {name: Stubber(clients[name]) for name in ("polly", "stepfunctions")}
        for m in (common, frost_check, get_alert, replay_field, reply, send_alert):
            if hasattr(m, "client"):
                monkeypatch.setattr(m, "client", clients.__getitem__)
        for s in stubs.values():
            s.activate()
        yield {"ddb": ddb, "s3": s3, "stubs": stubs,
               "fields": ddb.Table("fields"), "alerts": ddb.Table("alerts")}
        for s in stubs.values():
            s.assert_no_pending_responses()
            s.deactivate()
        common.table.cache_clear()
