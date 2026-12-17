import json
from pathlib import Path

ASL = json.loads(Path("statemachine/frost_alert.asl.json").read_text(encoding="utf-8"))
S = ASL["States"]


def test_flow_order():
    assert ASL["StartAt"] == "SendAlert"
    assert S["SendAlert"]["Next"] == "WaitForMorning"
    assert S["SendAlert"]["Catch"][0] == {"ErrorEquals": ["States.Timeout"], "ResultPath": "$.timeout",
                                          "Next": "SendReminder"}
    assert S["SendReminder"]["Catch"][0]["Next"] == "NoReply"
    assert S["NoReply"]["Next"] == "WaitForMorning"
    assert S["WaitForMorning"]["Next"] == "MorningCheck"
    assert S["MorningCheck"]["End"] is True


def test_waits_come_from_frost_check_output():
    assert S["SendAlert"]["TimeoutSecondsPath"] == "$.reply_timeout_seconds"
    assert S["SendReminder"]["TimeoutSecondsPath"] == "$.reminder_timeout_seconds"
    assert S["WaitForMorning"]["TimestampPath"] == "$.morning_check_at"


def test_alert_tasks_wait_for_token():
    for name, reminder in (("SendAlert", False), ("SendReminder", True)):
        st = S[name]
        assert st["Resource"].endswith("lambda:invoke.waitForTaskToken")
        assert st["Parameters"]["Payload"]["task_token.$"] == "$$.Task.Token"
        assert st["Parameters"]["Payload"]["reminder"] is reminder
        assert st["ResultPath"] == "$.reply"


def test_morning_check_gets_reply():
    assert S["MorningCheck"]["Parameters"]["Payload"]["reply.$"] == "$.reply"
