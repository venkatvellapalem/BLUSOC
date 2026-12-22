#!/usr/bin/env python3
"""Quick offline checks for the Wazuh rules. engine_test.py tests real matching behaviour."""
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

WAZUH = Path(__file__).resolve().parents[1]
# Wazuh refuses to load a ruleset that uses these names in <field>; they have their own tags.
STATIC_FIELDS = {"srcip", "dstip", "srcport", "dstport", "protocol", "action", "id", "url", "data", "extra_data", "status", "system_name"}


def check(rules_dir, events_path):
    errors, seen = [], {}
    for path in sorted(rules_dir.glob("*.xml")):
        # Wazuh loads files by name. Stock files start with 0 and must load before rules that build on them.
        if path.name < "1":
            errors.append(f"{path.name}: loads before the stock rules; the name must not start with 0")
        try:
            root = ET.parse(path).getroot()
        except ET.ParseError as error:
            errors.append(f"{path.name}: {error}")
            continue
        for rule in root.iter("rule"):
            rule_id, level = rule.get("id", ""), rule.get("level", "")
            if not rule_id.isdigit() or not 100000 <= int(rule_id) <= 120000:
                errors.append(f"{path.name}: rule id {rule_id!r} is outside the custom range 100000-120000")
            if rule_id in seen:
                errors.append(f"{path.name}: rule {rule_id} already exists in {seen[rule_id]}")
            seen[rule_id] = path.name
            if not level.isdigit() or int(level) > 16:
                errors.append(f"{path.name}: rule {rule_id} has level {level!r}, expected 0-16")
            if not (rule.findtext("description") or "").strip():
                errors.append(f"{path.name}: rule {rule_id} has no description")
            errors.extend(
                f"{path.name}: rule {rule_id} uses the static field {field.get('name')!r} in <field>"
                for field in rule.iter("field") if field.get("name") in STATIC_FIELDS
            )
    events = json.loads(events_path.read_text(encoding="utf-8"))
    untested = sorted(set(seen) - {event["expected_rule_id"] for event in events})
    if untested:
        errors.append(f"No sample event covers: {', '.join(untested)}")
    if not seen:
        errors.append("No rules found")
    return errors, len(seen), len(events)


def main():
    errors, rules, events = check(WAZUH / "rules", WAZUH / "tests" / "sample_events.json")
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"{rules} rules are well formed, uniquely numbered and covered by {events} sample events.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
