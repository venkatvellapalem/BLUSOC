#!/usr/bin/env python3
"""Load the rules into a running Wazuh manager container and replay the sample events.

Usage: python engine_test.py <container-name>
"""
import json
from pathlib import Path
import re
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
RULES = HERE.parent / "rules"
# logtest cannot decode rootcheck findings, so they go through the manager's own event queue.
QUEUE_EVENT = """
import json, socket, sys, time
line = sys.argv[1]
s = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
s.connect("/var/ossec/queue/sockets/queue")
s.send(("9:rootcheck:" + line).encode())
for _ in range(20):
    time.sleep(1)
    for row in open("/var/ossec/logs/alerts/alerts.json"):
        alert = json.loads(row)
        if alert.get("full_log") == line:
            print(alert["rule"]["id"], alert["rule"]["level"])
            sys.exit()
"""


def docker(*args, **kwargs):
    result = subprocess.run(["docker", *args], capture_output=True, text=True, timeout=120, **kwargs)
    return result.returncode, result.stdout + result.stderr


def replay(container, lines):
    """Return the text wazuh-logtest printed for each line, in order."""
    _, output = docker("exec", "-i", container, "/var/ossec/bin/wazuh-logtest", input="\n".join(lines) + "\n")
    return output.split("**Phase 1:")[1:]


def outcome(output):
    phase = output.partition("**Phase 3")[2]
    rule = re.search(r"^\s*id: '(\d+)'", phase, re.MULTILINE)
    level = re.search(r"^\s*level: '(\d+)'", phase, re.MULTILINE)
    return (rule[1], int(level[1])) if rule and level else (None, None)


def main():
    container = sys.argv[1]
    docker("exec", container, "sh", "-c", "rm -f /var/ossec/etc/rules/blusoc_*.xml")
    for rule_file in sorted(RULES.glob("*.xml")):
        docker("cp", str(rule_file), f"{container}:/var/ossec/etc/rules/")
    docker("exec", container, "sh", "-c", "chown wazuh:wazuh /var/ossec/etc/rules/*.xml && chmod 660 /var/ossec/etc/rules/*.xml")

    # Wazuh exits 0 when it skips a rule, so a warning about a rule is a failure here.
    code, output = docker("exec", container, "/var/ossec/bin/wazuh-analysisd", "-t")
    problems = [line for line in output.splitlines() if "rule" in line.lower() and re.search("WARNING|ERROR|CRITICAL", line)]
    if code or problems:
        print("\n".join(problems or output.splitlines()[-10:]))
        print("The Wazuh engine did not accept every rule.")
        return 1
    docker("exec", container, "/var/ossec/bin/wazuh-control", "restart")
    for _ in range(30):
        if replay(container, ["ready check"]):
            break
        time.sleep(2)
    else:
        print("wazuh-logtest did not become ready.")
        return 1

    events = json.loads((HERE / "sample_events.json").read_text(encoding="utf-8"))
    logtest = [event for event in events if event.get("location") != "rootcheck"]
    # "raw" is a plain text line. Otherwise send the payload as the JSON line the source would write.
    outputs = replay(container, [e.get("raw") or json.dumps(e["payload"], separators=(",", ":")) for e in logtest])
    if len(outputs) != len(logtest):
        print(f"Expected {len(logtest)} results from wazuh-logtest, got {len(outputs)}.")
        return 1
    results = {event["test_id"]: (outcome(output), output) for event, output in zip(logtest, outputs)}
    for event in events:
        if event["test_id"] not in results:
            _, output = docker("exec", container, "/var/ossec/framework/python/bin/python3", "-c", QUEUE_EVENT, event["raw"])
            match = re.fullmatch(r"(\d+) (\d+)", output.strip())
            results[event["test_id"]] = ((match[1], int(match[2])) if match else (None, None), output)

    failures = 0
    for event in events:
        expected = (event["expected_rule_id"], event["expected_level"])
        actual, output = results[event["test_id"]]
        failures += actual != expected
        print(f"[{'PASS' if actual == expected else 'FAIL'}] {event['test_id']}: {event['description']} -> {actual[0]} level {actual[1]}")
        if actual != expected:
            print(f"    expected {expected[0]} level {expected[1]}\n" + output)
    print(f"{len(events) - failures} of {len(events)} events matched the expected rule on the real Wazuh engine.")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
