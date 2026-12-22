# Architecture

BLUSOC has two separate parts: a server stack that filters Wazuh alerts and opens the rest in DFIR-IRIS, and a public website that explains it.

## What runs today

```mermaid
flowchart LR
  subgraph Website["Public website · deployed separately"]
    Browser["Browser"] --> Web["Next.js · bundled sample data"]
  end
  subgraph Server["Dedicated Ubuntu server"]
    Agents["Wazuh agents"] --> Manager["Wazuh manager + custom rules"]
    Sensors["Scoped syslog sources"] --> Logs["rsyslog · owned log files"]
    Suricata["Existing Suricata EVE file"] --> Manager
    Logs --> Manager
    Manager --> Adapter["Python custom-iris adapter"]
    Adapter -->|"HTTPS + bearer token"| IRIS["DFIR-IRIS"]
    IRIS --> DB[("PostgreSQL")]
    IRIS --> Broker["RabbitMQ + worker"]
    Monitor["IRIS status monitor"] -->|"Read-only polling"| IRIS
    Monitor --> State[("Local SQLite state + audit log")]
  end
```

The website has no route into the server stack. No server credentials belong in the web environment.

## Not included

The repository does not collect events from vendor APIs. The CrowdStrike, Cloudflare, and Microsoft 365 rules apply once those events reach Wazuh as JSON.

It also has no enrichment, automated triage, chat notifications, or containment. An n8n workflow, a triage service such as Laya, Slack or Discord messages, and FortiGate blocking are ways to extend it. Each needs its own authentication, error handling, and human approval for actions that affect users.

## Server components

| Component | Responsibility | State |
| --- | --- | --- |
| Wazuh 4.x manager | Collect events and apply the repository rules | `/var/ossec` |
| `custom-iris` | Map severity, classify addresses, and post qualifying alerts | Logs in Wazuh; no invented threat intelligence |
| DFIR-IRIS 2.4 | Maintain alerts, investigations, and case artifacts | Dedicated Docker volumes |
| RabbitMQ + IRIS worker | Process IRIS background jobs | Dedicated broker volume |
| Status monitor | Observe paginated status and owner changes | SQLite baseline plus an audit file |
| rsyslog | Accept explicitly scoped plain syslog input | BLUSOC-owned log files |

The provisioned Wazuh component is the **manager only**. The scripts do not provision a Wazuh indexer, dashboard, HA cluster, or Filebeat pipeline.

## Data and configuration

- `web/src/data` holds the rule text and sample incidents shown on the website. The input events are synthetic. The alerts were recorded from Wazuh 4.14.10, and the IRIS payloads come from the adapter. Run `npm run data:sync` after changing a rule or the adapter; CI checks for drift.
- `deployment/.env` is private server configuration. The parser treats values as literal data and rejects duplicates, unknown keys, invalid ports, and unresolved secrets.
- Rendering escapes XML values and writes separate private service environment files. Compose raw env files preserve dollar signs and other literal characters.
- IRIS bootstrap credentials initialize a new database. Editing the environment does not rotate an existing account or database password.
- The adapter keeps up to 4,000 characters of raw log text in its description and reports whether truncation occurred. This does not change Wazuh’s internal buffer.
- Address classification is local. GeoIP and reputation fields remain unknown until a real enrichment provider is connected.

## Trust and network boundaries

IRIS binds to loopback by default. PostgreSQL and RabbitMQ have no published host ports. The private backend network separates those services from the HTTPS proxy.

Agent listeners and the optional remote syslog listener still require explicit host or cloud firewall rules. Plain syslog is intended for a trusted network or protected transport; port 6514 is not advertised as TLS without a TLS listener.

Self-signed IRIS certificates include a subject alternative name and are added to the host trust store. The adapter and monitor use verified HTTPS. For an externally reachable deployment, supply your own certificate and trust chain.

The status monitor runs as a dedicated system user. Its token is supplied through a protected systemd environment file, not a process argument. Its writable paths are limited to its state and audit directories.

The adapter loads its credential and discovered IOC type IDs from a protected runtime file. Wazuh passes a non-secret marker as the integration argument. The adapter uses the configured instance's IDs instead of assuming a database seed order.

## Delivery and recovery

The Wazuh adapter makes one bounded HTTP submission per invocation and exits nonzero on a transport or application error. It does not implement an outbox or guarantee exactly-once delivery. Use Wazuh integration logs and a controlled replay procedure when a destination is unavailable.

The status monitor reads all advertised pages, retries failed polling cycles with capped backoff, and keeps a baseline in SQLite across restarts. Its first observation establishes state; later changes generate audit entries. It does not update Wazuh alerts or the website.

Back up the IRIS database, artifact volumes, private configuration, and certificate material before upgrades. Restoring only the database does not restore attachments. See the [operations guide](../deployment/README.md#operations).

## Validation boundaries

`npm run verify:all` covers TypeScript, linting, the production build, website data, rule structure, the adapter and monitor against a mock IRIS API, configuration rendering, shell syntax, and the deployment command line.

CI also loads the rules into a real Wazuh 4.14.10 manager and replays every sample event. A separate CI job, started by hand, runs the full installer on fresh Ubuntu 22.04 and 24.04 machines.

None of this measures capacity, or how well the rules detect attacks on your network. Test with your own events in staging before you rely on it.
