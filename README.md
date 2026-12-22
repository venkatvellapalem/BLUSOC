<div align="center">

# BLUSOC

**Wazuh alerts, without the noise.**

Open-source Wazuh rules that filter known noise, an adapter that opens the alerts that matter in DFIR-IRIS, and an installer that sets up both on one Ubuntu server.

[![Validate](https://github.com/venkatvellapalem/BLUSOC/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/venkatvellapalem/BLUSOC/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/venkatvellapalem/BLUSOC)](https://github.com/venkatvellapalem/BLUSOC/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Live demo](https://blusoc.vercel.app) · [Install guide](deployment/README.md) · [Architecture](docs/architecture.md) · [Contributing](CONTRIBUTING.md)

![BLUSOC: Wazuh filters the noise, the adapter sets the severity, and DFIR-IRIS opens the alert](docs/assets/overview.png)

</div>

## Why BLUSOC

Security tools raise alerts for heartbeats, health checks, and normal sign-ins. Small teams spend their time closing them, and the alert that matters waits in the same queue.

BLUSOC gives those teams a tested starting point: rules that drop events known to be harmless, and a direct path from a serious alert to an investigation.

## What you get

- **15 Wazuh rules.** Seven filter known noise and eight detect events worth a look. They cover Suricata, Microsoft 365, CrowdStrike, Cloudflare, Barracuda, and Wazuh rootcheck.
- **DFIR-IRIS adapter.** Sends alerts at level 6 and above to DFIR-IRIS with a severity, the original log entry, and the addresses involved.
- **Status monitor.** Keeps a local record of status and owner changes in DFIR-IRIS. It only reads.
- **Installer.** Sets up a Wazuh manager, DFIR-IRIS, and the parts between them, then checks that each service responds.
- **Documentation.** An [incident response playbook](docs/incident_response_playbook.md) and a [worked example of tuning a rule](detection-engineering/docs/alert_fatigue_study.md).

## How it works

```mermaid
flowchart LR
  S["Log sources"] --> W["Wazuh manager<br/>BLUSOC rules"]
  W -->|"Known noise"| D["Dropped"]
  W -->|"Below level 6"| K["Kept in Wazuh"]
  W -->|"Level 6 and above"| A["Python adapter"]
  A --> I["DFIR-IRIS alert"]
```

You can [follow sample events through each step](https://blusoc.vercel.app/pipeline) in the live demo.

## Quick start

You need a fresh, dedicated Ubuntu 22.04 or 24.04 server with root access. For an evaluation, start with 4 vCPU, 8 GB of memory, and 80 GB of disk.

Create the private configuration and preview the plan. Neither command changes the system:

```bash
git clone https://github.com/venkatvellapalem/BLUSOC.git
cd BLUSOC
python3 deployment/config.py init
bash deployment/deploy.sh --dry-run
```

Review `deployment/.env`, then install and send a test alert through the whole path:

```bash
sudo bash deployment/deploy.sh --non-interactive
sudo python3 deployment/config.py send-test-alert
```

DFIR-IRIS is then available on the server at `https://localhost:8443`. The [install guide](deployment/README.md) covers remote access, network rules, backups, and troubleshooting.

> [!IMPORTANT]
> The Microsoft 365 rules use placeholder proxy addresses. Replace them with your own in [`blusoc_02_proxy_egress.xml`](detection-engineering/wazuh/rules/blusoc_02_proxy_egress.xml), and try every filter against your own events before relying on it.

### Rules only

Already running Wazuh? Copy the files in [`detection-engineering/wazuh/rules`](detection-engineering/wazuh/rules) to `/var/ossec/etc/rules/`, make them readable by the `wazuh` group, and restart the manager.

## Scope

BLUSOC is a starter kit, not a complete security operations platform. It does not include:

- the Wazuh dashboard or indexer
- collectors for vendor cloud APIs, so CrowdStrike, Cloudflare, and Microsoft 365 events must already reach Wazuh as JSON
- Slack, Discord, or email notifications
- automatic blocking or isolation

## Testing

| Check | When it runs | What it proves |
| --- | --- | --- |
| Rule engine | Every push and pull request | A real Wazuh 4.14.10 manager loads the rules, and 26 sample events each match the expected rule |
| Repository | Every push and pull request | Adapter, installer, documentation, and website checks pass, and the website builds |
| Full install | Started by hand before a release | The installer completes on fresh Ubuntu 22.04 and 24.04 machines, and a test event sent through syslog appears in DFIR-IRIS |

To run the repository checks yourself, follow the [development setup](CONTRIBUTING.md#development) and run `npm run verify:all`.

## Website

The [live demo](https://blusoc.vercel.app) is a Next.js site that needs no database or API key. With Node.js 24:

```bash
npm ci
npm run dev
```

Its sample events are synthetic. The rule matches and DFIR-IRIS alerts shown were recorded from Wazuh and the adapter. The alert volumes in the fatigue lab are example numbers. See [web deployment](docs/web-deployment.md) for hosting.

## Repository layout

```text
detection-engineering/   Wazuh rules, sample events, and the tuning example
integrations/            DFIR-IRIS adapter, status monitor, and a mock API
deployment/              Configuration tool, installer, and health checks
docs/                    Architecture, incident response, and web hosting
web/                     Website source
scripts/                 Repository checks
```

## Contributing

Bug reports, new rules, and corrections are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), or ask a question in [Discussions](https://github.com/venkatvellapalem/BLUSOC/discussions). Report security problems privately, as described in [SECURITY.md](SECURITY.md).

## License

BLUSOC is released under the [MIT License](LICENSE). Bundled fonts keep their [SIL Open Font License](web/src/fonts). Product names and logos belong to their owners, and their use here does not imply affiliation.
