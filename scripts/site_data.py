#!/usr/bin/env python3
"""Keep the website's rule text and sample incidents identical to the shipped rules and adapter.

Without arguments this fails when web/src/data is out of date. --write updates it.
"""
import importlib.util
import json
import os
from pathlib import Path
import re
import sys
from textwrap import dedent

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "web/src/data"
OSSEC = (ROOT / "deployment/templates/ossec.conf.template").read_text(encoding="utf-8")
FORWARD_LEVEL = int(re.search(r"<name>custom-iris</name>.*?<level>(\d+)</level>", OSSEC, re.DOTALL)[1])


def shipped_rules():
    rules = {}
    for path in sorted((ROOT / "detection-engineering/wazuh/rules").glob("*.xml")):
        for match in re.finditer(r'^ *<rule id="(\d+)" level="(\d+)">.*?</rule>', path.read_text(encoding="utf-8"), re.DOTALL | re.MULTILINE):
            rules[match[1]] = {"level": int(match[2]), "file": path.name, "xml": dedent(match[0])}
    return rules


def shipped_adapter():
    spec = importlib.util.spec_from_file_location("custom_iris", ROOT / "integrations/custom-iris/custom-iris.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main():
    os.environ["IRIS_IOC_IPV4_TYPE_ID"] = "76"  # Example ID; a real install discovers its own.
    rules, adapter = shipped_rules(), shipped_adapter()
    # "event" and "alert" were recorded from Wazuh 4.14.10 with synthetic input. "iris" is derived here.
    incidents = json.loads((DATA / "sample_incidents.json").read_text(encoding="utf-8"))
    for incident in incidents:
        rule = incident["alert"]["rule"]
        if rule["level"] != rules[rule["id"]]["level"]:
            sys.exit(f"Sample {incident['key']}: rule {rule['id']} has changed. Record the alert again.")
        incident["iris"] = adapter.build_iris_payload(incident["alert"]) if rule["level"] >= FORWARD_LEVEL else None
    for name, content in (("rules.json", rules), ("sample_incidents.json", incidents)):
        path, text = DATA / name, json.dumps(content, indent=2) + "\n"
        if "--write" in sys.argv:
            path.write_text(text, encoding="utf-8", newline="\n")
        elif not path.exists() or path.read_text(encoding="utf-8") != text:
            sys.exit(f"web/src/data/{name} is out of date. Run npm run data:sync.")
    guides = "".join((ROOT / name).read_text(encoding="utf-8") for name in ("README.md", "deployment/README.md")).splitlines()
    blocks = re.findall(r"<Commands>{`(.*?)`}</Commands>", (ROOT / "web/src/app/deploy/page.tsx").read_text(encoding="utf-8"), re.DOTALL)
    missing = [line for block in blocks for line in block.splitlines() if line not in guides]
    if missing or not blocks:
        sys.exit(f"The /deploy page has commands that are not in the written guides: {missing}")
    print(f"Website data matches {len(rules)} shipped rules and the IRIS adapter.")


if __name__ == "__main__":
    main()
