# Tuning out known noise: a worked example

This example shows how four Wazuh rule groups shrink an alert queue. **The numbers are made up to illustrate the method.** They are the same assumptions used by the website's fatigue lab, not measurements from a real network.

## The problem

Security tools raise alerts for events that are expected: sensor heartbeats, uptime checks, network card quirks, and staff signing in through the office proxy. When those share a queue with real detections, analysts spend their time closing them, and real detections wait longer.

## The model

| Known noise | Rule | Alerts per day |
| --- | --- | ---: |
| CrowdStrike heartbeats without a hostname | 100010 | 6,840 |
| Suricata decoder and checksum notices | 110011, 110012 | 3,210 |
| Microsoft 365 sign-ins through known proxies | 110078 | 2,980 |
| Cloudflare health checks and uptime probes | 100550 | 1,066 |
| **Total filtered** | | **14,096** |

The queue starts at 14,280 alerts a day. Filtering 14,096 leaves 184: 180 that deserve a look and 4 harmless ones that still get through. In this example, 98.7% of the queue was known noise.

The lab also assumes that response time falls from 42 to 8 minutes. That is an input to the model, not a result.

## How a filter stays safe

A filter at level 0 hides events, so a loose pattern can hide an attack. The rules in this repository follow four habits.

**Match more than one field.** An empty hostname alone is not proof of a heartbeat. Rule 100010 also requires the event name:

```xml
<rule id="100010" level="0">
  <decoded_as>json</decoded_as>
  <field name="vendor">^CrowdStrike$</field>
  <field name="hostname" type="pcre2">^(-|UNKNOWN|null|)$</field>
  <field name="event_simpleName" type="pcre2">^(AgentPing|Heartbeat)$</field>
  <description>CrowdStrike: sensor heartbeat without a hostname</description>
  <group>crowdstrike,noise_suppression,</group>
</rule>
```

**Filter one action, not a whole source.** Rule 110078 hides successful sign-ins from two proxy addresses. A failed sign-in or a new inbox rule from the same address still raises an alert.

**Do not trust what a sender can fake.** Anyone can copy the user agent of an uptime monitor, so rule 100550 never hides a request that Cloudflare blocked.

**Build on the stock rules.** Suricata, Microsoft 365, and rootcheck rules use `if_sid` to refine a Wazuh rule that already matched. Two unrelated rules competing for the same event can give surprising results.

## Test it

Each habit has an event in [`sample_events.json`](../wazuh/tests/sample_events.json), including cases that must **not** be filtered. CI sends all of them through a real Wazuh 4.14.10 manager. To do the same locally with Docker:

```bash
docker run -d --name wazuh wazuh/wazuh-manager:4.14.10
# Wait about a minute for the manager to start.
python3 detection-engineering/wazuh/tests/engine_test.py wazuh
docker rm -f wazuh
```

## Tune it for your network

1. List your noisiest rules for a normal week.
2. Read a sample of each and confirm the events are harmless.
3. Write the narrowest rule that matches them, and add both a matching and a non-matching test event.
4. Start at level 1 or 2 so that events stay searchable. Move to level 0 once you trust the rule.
5. Review the filters regularly. Addresses, vendors, and event formats change.
