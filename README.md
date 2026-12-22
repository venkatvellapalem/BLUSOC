<div align="center">

<img src="docs/assets/overview.png" alt="BLUSOC: Wazuh filters the noise, the adapter sets the severity, and DFIR-IRIS opens the alert" width="820">

# BLUSOC

Open-source Wazuh rules that filter known noise, an adapter that opens the alerts that matter in DFIR-IRIS, and an installer that sets up both on one Ubuntu server.

[![Validate](https://img.shields.io/github/actions/workflow/status/venkatvellapalem/BLUSOC/ci.yml?branch=main&style=flat-square&label=tests)](https://github.com/venkatvellapalem/BLUSOC/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/venkatvellapalem/BLUSOC?style=flat-square&color=2463EB)](https://github.com/venkatvellapalem/BLUSOC/releases)
[![License](https://img.shields.io/badge/license-MIT-2463EB?style=flat-square)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/venkatvellapalem/BLUSOC?style=flat-square&color=2463EB)](https://github.com/venkatvellapalem/BLUSOC/commits/main)

<a href="https://blusoc.vercel.app"><img src="https://img.shields.io/badge/Live%20demo-2463EB?style=for-the-badge&logo=vercel&logoColor=white" alt="Live demo" height="30"></a>
<a href="deployment/README.md"><img src="https://img.shields.io/badge/Install%20guide-14243D?style=for-the-badge&logo=ubuntu&logoColor=white" alt="Install guide" height="30"></a>
<a href="docs/architecture.md"><img src="https://img.shields.io/badge/Architecture-14243D?style=for-the-badge" alt="Architecture" height="30"></a>
<a href="https://github.com/venkatvellapalem/BLUSOC/discussions"><img src="https://img.shields.io/badge/Discussions-14243D?style=for-the-badge&logo=github&logoColor=white" alt="Discussions" height="30"></a>

<table>
  <tr>
    <td align="center" width="150"><h3>15</h3>Wazuh rules</td>
    <td align="center" width="150"><h3>6</h3>log sources</td>
    <td align="center" width="150"><h3>5</h3>ATT&amp;CK techniques</td>
    <td align="center" width="150"><h3>26</h3>engine test events</td>
    <td align="center" width="150"><h3>2</h3>Ubuntu versions</td>
  </tr>
</table>

</div>

## Why BLUSOC

Security tools raise alerts for heartbeats, health checks, and normal sign-ins. Small teams spend their time closing them, and the alert that matters waits in the same queue.

BLUSOC gives those teams a tested starting point: rules that drop events known to be harmless, and a direct path from a serious alert to an investigation.

## Features

| | |
| --- | --- |
| **Noise filters** | Seven rules drop events known to be harmless, such as heartbeats and uptime checks |
| **Detections** | Eight rules flag events worth a look, six of them mapped to MITRE ATT&CK |
| **DFIR-IRIS adapter** | Opens alerts at level 6 and above with a severity, the log entry, and the addresses involved |
| **Status monitor** | Keeps a read-only record of status and owner changes in DFIR-IRIS |
| **Installer** | Sets up everything on one server, then checks that each service responds |
| **Playbook** | [Response steps](docs/incident_response_playbook.md) for analysts, and a [worked tuning example](detection-engineering/docs/alert_fatigue_study.md) |

## How it works

```mermaid
flowchart LR
  S["Log sources"] --> W["Wazuh manager<br/>BLUSOC rules"]
  W -->|"Known noise"| D["Dropped"]
  W -->|"Below level 6"| K["Kept in Wazuh"]
  W -->|"Level 6 and above"| A["Python adapter"]
  A --> I["DFIR-IRIS alert"]
```

[Follow sample events through each step](https://blusoc.vercel.app/pipeline) in the live demo.

## Integrations

| | Source | Type | What it detects | Filters | Detections |
| :---: | --- | --- | --- | :---: | :---: |
| <img src="web/public/logos/suricata.png" alt="" width="28"> | **Suricata** | Network | Blocklisted addresses, possible remote code execution | 3 | 2 |
| <img src="web/public/logos/crowdstrike.png" alt="" width="28"> | **CrowdStrike Falcon** | Endpoint | High severity detections, lateral movement | 1 | 3 |
| <img src="web/public/logos/microsoft-365.svg" alt="" width="28"> | **Microsoft 365** | Identity | Failed sign-ins from outside your proxies | 1 | 1 |
| <img src="web/public/logos/cloudflare.svg" alt="" width="28"> | **Cloudflare** | Web | Requests blocked at the edge | 1 | 1 |
| <img src="web/public/logos/wazuh.svg" alt="" width="28"> | **Wazuh rootcheck** | Host | System files that match a trojan signature | 0 | 1 |
| <img src="web/public/logos/barracuda.svg" alt="" width="28"> | **Barracuda** | Appliance | Heartbeat filtering only | 1 | 0 |

Alerts go to **DFIR-IRIS**. CrowdStrike, Cloudflare, and Microsoft 365 events must already reach Wazuh as JSON, because BLUSOC does not include collectors for vendor APIs.

## Tech stack

| Area | Tools |
| --- | --- |
| **Detection** | ![Wazuh 4.14.10](https://img.shields.io/badge/Wazuh-4.14.10-3585F9?style=flat-square) ![Suricata EVE JSON](https://img.shields.io/badge/Suricata-EVE%20JSON-EF3B2D?style=flat-square) |
| **Case management** | ![DFIR-IRIS 2.4.29](https://img.shields.io/badge/DFIR--IRIS-2.4.29-14305F?style=flat-square) ![PostgreSQL database](https://img.shields.io/badge/PostgreSQL-database-4169E1?style=flat-square&logo=postgresql&logoColor=white) ![RabbitMQ 4.2](https://img.shields.io/badge/RabbitMQ-4.2-FF6600?style=flat-square&logo=rabbitmq&logoColor=white) |
| **Automation** | ![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat-square&logo=python&logoColor=white) ![Bash installer](https://img.shields.io/badge/Bash-installer-3E7D1F?style=flat-square&logo=gnubash&logoColor=white) ![Docker Compose](https://img.shields.io/badge/Docker-Compose-1D7FC4?style=flat-square&logo=docker&logoColor=white) |
| **Platform** | ![Ubuntu 22.04 and 24.04](https://img.shields.io/badge/Ubuntu-22.04%20%2B%2024.04-D9480F?style=flat-square&logo=ubuntu&logoColor=white) ![GitHub Actions CI](https://img.shields.io/badge/GitHub%20Actions-CI-2088FF?style=flat-square&logo=githubactions&logoColor=white) |
| **Website** | ![Next.js 16](https://img.shields.io/badge/Next.js-16-333333?style=flat-square&logo=nextdotjs&logoColor=white) ![React 19](https://img.shields.io/badge/React-19-14748F?style=flat-square&logo=react&logoColor=white) ![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Tailwind CSS 3](https://img.shields.io/badge/Tailwind%20CSS-3-0B7FA5?style=flat-square&logo=tailwindcss&logoColor=white) |

## Quick start

You need a fresh, dedicated Ubuntu 22.04 or 24.04 server with root access. For an evaluation, start with 4 vCPU, 8 GB of memory, and 80 GB of disk.

**1. Create the private configuration and preview the plan.** This does not change the system.

```bash
git clone https://github.com/venkatvellapalem/BLUSOC.git
cd BLUSOC
python3 deployment/config.py init
bash deployment/deploy.sh --dry-run
```

**2. Review `deployment/.env`, then install.**

```bash
sudo bash deployment/deploy.sh --non-interactive
```

**3. Send a test alert through the whole path.**

```bash
sudo python3 deployment/config.py send-test-alert
```

DFIR-IRIS is now available on the server at `https://localhost:8443`. The [install guide](deployment/README.md) covers remote access, network rules, backups, and troubleshooting.

> [!IMPORTANT]
> The Microsoft 365 rules use placeholder proxy addresses. Replace them with your own in [`blusoc_02_proxy_egress.xml`](detection-engineering/wazuh/rules/blusoc_02_proxy_egress.xml), and try every filter against your own events before relying on it.

<details>
<summary><b>Already running Wazuh? Use only the rules</b></summary>

<br>

Copy the files in [`detection-engineering/wazuh/rules`](detection-engineering/wazuh/rules) to `/var/ossec/etc/rules/`, make them readable by the `wazuh` group, and restart the manager.

</details>

<details>
<summary><b>Run the website locally</b></summary>

<br>

The site needs no database or API key. With Node.js 24:

```bash
npm ci
npm run dev
```

Its sample events are synthetic. The rule matches and DFIR-IRIS alerts shown were recorded from Wazuh and the adapter. The alert volumes in the fatigue lab are example numbers. See [web deployment](docs/web-deployment.md) for hosting.

</details>

## Testing

| Check | When it runs | What it proves |
| --- | --- | --- |
| **Rule engine** | Every pull request | A real Wazuh 4.14.10 manager loads the rules, and all 26 sample events match the expected rule |
| **Repository** | Every pull request | Adapter, installer, documentation, and website checks pass |
| **Full install** | By hand, before a release | The installer completes on fresh Ubuntu machines, and a test event sent through syslog appears in DFIR-IRIS |

To run the repository checks yourself, follow the [development setup](CONTRIBUTING.md#development) and run `npm run verify:all`.

## Scope

BLUSOC is a starter kit, not a complete security operations platform. It does not include the Wazuh dashboard or indexer, vendor API collectors, chat or email notifications, or automatic blocking.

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

Bug reports, new rules, and corrections are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), or ask in [Discussions](https://github.com/venkatvellapalem/BLUSOC/discussions). For security problems, follow [SECURITY.md](SECURITY.md).

## License

BLUSOC is released under the [MIT License](LICENSE). The bundled IBM Plex fonts keep their [SIL Open Font License](web/src/fonts/OFL.txt). Product names and logos belong to their owners, and their use here does not imply affiliation.
