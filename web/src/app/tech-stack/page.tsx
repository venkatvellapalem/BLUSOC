import { PageIntro } from "@/components/PageIntro";
import { Activity, FlaskConical, Server, Workflow } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Tools",
  description: "The tools BLUSOC installs, the log sources its rules cover, and how it is tested.",
};

type Item = {
  name: string;
  kind: string;
  detail: string;
  logo?: string;
  icon?: typeof Server;
};

const SECTIONS: { id: string; title: string; detail: string; items: Item[] }[] = [
  {
    id: "installed",
    title: "On your server",
    detail: "The installer sets up all of these on one Ubuntu server.",
    items: [
      {
        name: "Wazuh manager",
        kind: "Reads logs and applies rules",
        detail:
          "Version 4.14.10 with BLUSOC's 15 rules added to the stock ones. The dashboard and search index are not included.",
        logo: "/logos/wazuh.svg",
      },
      {
        name: "DFIR-IRIS",
        kind: "Tracks alerts and cases",
        detail:
          "Version 2.4 with its own database, running in Docker. By default you can only reach it from the server itself or through an SSH tunnel.",
        logo: "/logos/dfir-iris.png",
      },
      {
        name: "IRIS adapter",
        kind: "Connects the two",
        detail:
          "A Python script that Wazuh runs for each alert at level 6 or above. It sets the severity, keeps the log entry, and records the addresses involved.",
        icon: Workflow,
      },
      {
        name: "Status monitor",
        kind: "Keeps a history",
        detail:
          "Reads DFIR-IRIS on a schedule and records each change of status or owner. It never edits anything.",
        icon: Activity,
      },
    ],
  },
  {
    id: "sources",
    title: "Log sources with rules",
    detail:
      "You connect these yourself. The rules apply once the events reach Wazuh in the expected format.",
    items: [
      {
        name: "Suricata",
        kind: "Network traffic",
        detail:
          "Flags blocklisted addresses and signs of remote code execution. Filters three common sensor notices.",
        logo: "/logos/suricata.png",
      },
      {
        name: "Microsoft 365",
        kind: "Sign-ins",
        detail:
          "Flags failed sign-ins from outside your proxies. Filters successful ones from inside.",
        logo: "/logos/microsoft-365.svg",
      },
      {
        name: "CrowdStrike Falcon",
        kind: "Endpoints",
        detail: "Flags high severity detections and lateral movement. Filters empty heartbeats.",
        logo: "/logos/crowdstrike.png",
      },
      {
        name: "Cloudflare",
        kind: "Web traffic",
        detail: "Flags blocked requests. Filters health checks and uptime monitors.",
        logo: "/logos/cloudflare.svg",
      },
      {
        name: "Barracuda",
        kind: "Appliance status",
        detail: "Filters heartbeat messages. There are no detection rules for it yet.",
        logo: "/logos/barracuda.svg",
      },
      {
        name: "Wazuh rootcheck",
        kind: "System files",
        detail: "Flags system programs that match a trojan signature.",
        logo: "/logos/wazuh.svg",
      },
    ],
  },
  {
    id: "testing",
    title: "How it is tested",
    detail: "These checks run on GitHub, and anyone can read the results.",
    items: [
      {
        name: "Real rule engine",
        kind: "Every change",
        detail:
          "A real Wazuh 4.14.10 manager loads the rules and receives 26 sample events. Each one must match the expected rule, including events that must not be filtered.",
        icon: FlaskConical,
      },
      {
        name: "Full installation",
        kind: "Before a release",
        detail:
          "The installer runs from start to finish on fresh Ubuntu 22.04 and 24.04 machines, then checks that every service responds.",
        icon: Server,
      },
    ],
  },
];

export default function ToolsPage() {
  return (
    <div className="site-container">
      <PageIntro
        title="The tools behind it"
        description="What the installer sets up, which log sources the rules understand, and how the project is tested."
        breadcrumb="Tools"
        status="15 rules, 6 sources"
      />
      <div className="stack-directory">
        <nav className="stack-index" aria-label="Sections">
          {SECTIONS.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {section.title}
            </a>
          ))}
        </nav>
        <div>
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="stack-category">
              <h2>{section.title}</h2>
              <p>{section.detail}</p>
              {section.items.map((item) => (
                <article key={item.name} className="stack-row">
                  <span className="stack-row-logo">
                    {item.logo ? (
                      <Image src={item.logo} alt="" width={28} height={28} />
                    ) : item.icon ? (
                      <item.icon size={21} aria-hidden="true" />
                    ) : null}
                  </span>
                  <div>
                    <h3>{item.name}</h3>
                    <small>{item.kind}</small>
                  </div>
                  <p>{item.detail}</p>
                </article>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
