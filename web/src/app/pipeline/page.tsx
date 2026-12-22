import { PageIntro } from "@/components/PageIntro";
import { SignalTrace } from "@/components/samples/SignalTrace";
import { getSamples } from "@/lib/samples";
import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "Follow five sample events through BLUSOC's Wazuh rules and see which ones become DFIR-IRIS alerts.",
};

const PARTS = [
  {
    title: "Wazuh and 15 rules",
    detail:
      "Wazuh reads your logs. Seven rules filter known noise and eight flag events worth a look.",
    logo: "/logos/wazuh.svg",
  },
  {
    title: "Python adapter",
    detail:
      "Wazuh runs it for every alert at level 6 or above. It sets the severity and sends the evidence.",
    logo: "/hawk.png",
  },
  {
    title: "DFIR-IRIS",
    detail: "The open-source case tool where analysts investigate, take notes, and close alerts.",
    logo: "/logos/dfir-iris.png",
  },
  {
    title: "Status monitor",
    detail: "Records status and owner changes in DFIR-IRIS, so you keep a history outside it.",
    logo: "/hawk.png",
  },
];

const EXTENSIONS = [
  { name: "Enrichment", detail: "Add reputation data with n8n", logo: "/logos/n8n.png" },
  { name: "Assisted triage", detail: "Rank alerts with Laya", logo: "/logos/laya.svg" },
  { name: "Notifications", detail: "Post to Slack or Discord", logo: "/logos/slack.svg" },
  { name: "Blocking", detail: "Isolate hosts with FortiGate", logo: "/logos/fortinet.svg" },
];

export default function PipelinePage() {
  return (
    <div className="site-container page-body">
      <PageIntro
        title="From log line to incident"
        description="Choose an event and follow it. The events are made up, but everything after that is real: the rules from the repository, the output Wazuh gave, and the alert the adapter sends."
        breadcrumb="How it works"
        status="Recorded from Wazuh 4.14.10"
      />
      <SignalTrace samples={getSamples()} />
      <section className="parts" aria-labelledby="parts-title">
        <h2 id="parts-title">What runs on your server</h2>
        <div className="parts-grid">
          {PARTS.map((part) => (
            <article key={part.title}>
              <Image
                src={part.logo}
                alt=""
                width={40}
                height={40}
                className={part.logo === "/hawk.png" ? "hawk-tile" : undefined}
              />
              <h3>{part.title}</h3>
              <p>{part.detail}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="parts" aria-labelledby="extend-title">
        <h2 id="extend-title">Where you could take it</h2>
        <p className="parts-lead">
          These are ideas, not features. BLUSOC does not include them, and it never blocks or
          changes anything on your network.
        </p>
        <ul className="extensions">
          {EXTENSIONS.map((item) => (
            <li key={item.name}>
              <Image src={item.logo} alt="" width={24} height={24} />
              <span>
                <strong>{item.name}</strong>
                {item.detail}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
