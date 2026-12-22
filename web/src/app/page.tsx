import { NoisePreview } from "@/components/home/NoisePreview";
import { SignalFlow } from "@/components/home/SignalFlow";
import rules from "@/data/rules.json";
import { getSamples } from "@/lib/samples";
import { ArrowRight, ArrowUpRight, Check, FileSearch, GitFork, Minus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const REPOSITORY = "https://github.com/venkatvellapalem/BLUSOC";
const RULES = Object.values(rules);
const FILTERS = RULES.filter((rule) => rule.level === 0).length;
const SAMPLES = getSamples();
const STATS = [
  { value: RULES.length, label: "Wazuh rules" },
  { value: 6, label: "log sources" },
  { value: 26, label: "test events, run on real Wazuh" },
  { value: "MIT", label: "license, free to use" },
];
const SOURCES = [
  { name: "Suricata", logo: "/logos/suricata.png" },
  { name: "Microsoft 365", logo: "/logos/microsoft-365.svg" },
  { name: "CrowdStrike", logo: "/logos/crowdstrike.png" },
  { name: "Cloudflare", logo: "/logos/cloudflare.svg" },
  { name: "Barracuda", logo: "/logos/barracuda.svg" },
];
const STEPS = [
  {
    title: "Filter the noise",
    detail: `${FILTERS} rules drop events that are known to be harmless, such as sensor heartbeats and uptime checks.`,
    href: `${REPOSITORY}/tree/main/detection-engineering/wazuh/rules`,
    action: "Read the rules",
  },
  {
    title: "Send what matters",
    detail: `${RULES.length - FILTERS} rules flag events worth a look. A Python adapter opens the serious ones as alerts in DFIR-IRIS, with the evidence attached.`,
    href: `${REPOSITORY}/tree/main/integrations`,
    action: "See the adapter",
  },
  {
    title: "Set it up once",
    detail:
      "One command installs Wazuh, DFIR-IRIS, and everything between them on a fresh Ubuntu server.",
    href: `${REPOSITORY}/blob/main/deployment/README.md`,
    action: "Open the guide",
  },
];
const INCLUDED = [
  "Wazuh rules, tested on the real engine",
  "Python adapter from Wazuh to DFIR-IRIS",
  "Monitor that records alert status changes",
  "Installer for Ubuntu 22.04 and 24.04",
  "Incident response playbook",
];
const NOT_INCLUDED = [
  "Wazuh's dashboard and search index",
  "Collectors for vendor cloud APIs",
  "Slack, Discord, or email notifications",
  "Automatic blocking or isolation",
];

export default function HomePage() {
  return (
    <div className="home-page">
      <section className="site-container home-hero" aria-labelledby="hero-title">
        <div className="hero-hawk">
          <Image src="/hawk.png" alt="" width={300} height={217} priority />
        </div>
        <h1 id="hero-title">
          Wazuh alerts, <span>without the noise.</span>
        </h1>
        <p className="hero-description">
          BLUSOC is an open-source starter kit for small security teams. It filters known noise in
          Wazuh and opens the alerts that matter in DFIR-IRIS, ready to investigate.
        </p>
        <div className="hero-actions">
          <Link href="/pipeline" className="button-primary">
            See how it works <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <a href={REPOSITORY} target="_blank" rel="noreferrer" className="button-text">
            View on GitHub <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
        <div className="console">
          <div className="console-bar">
            <h2>Example queue</h2>
            <p>
              {SAMPLES.length} events in, {SAMPLES.filter((sample) => sample.iris).length} sent to an
              analyst
            </p>
          </div>
          <ol>
            {SAMPLES.map((sample, index) => (
              <li
                key={sample.key}
                data-tone={sample.iris ? "sent" : undefined}
                style={{ animationDelay: `${0.25 + index * 0.16}s` }}
              >
                <span>{sample.source}</span>
                <strong>{sample.name}</strong>
                <span className="console-rule">
                  Rule {sample.rule.id}, level {sample.level}
                </span>
                <span className="console-outcome" data-severity={sample.iris?.severity}>
                  {sample.iris ? `${sample.iris.severity}, sent` : sample.outcome}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <dl className="stats">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="site-container home-section" aria-labelledby="problem-title">
        <div className="section-intro">
          <h2 id="problem-title">Busy queues hide real attacks.</h2>
          <p>
            Security tools raise alerts for heartbeats, health checks, and normal sign-ins. People
            get tired of closing them, and the one that matters waits its turn.
          </p>
        </div>
        <div className="flow-grid">
          <SignalFlow />
          <ol className="steps">
            {STEPS.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
                <a href={step.href} target="_blank" rel="noreferrer" className="text-link">
                  {step.action}
                </a>
              </li>
            ))}
          </ol>
        </div>
        <div className="sources">
          <p>Includes rules for</p>
          <ul>
            {SOURCES.map((source) => (
              <li key={source.name}>
                <Image src={source.logo} alt="" width={40} height={40} />
                {source.name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="noise-section" aria-labelledby="noise-title">
        <div className="site-container noise-layout">
          <div>
            <h2 id="noise-title">See what a filter does to a queue.</h2>
            <p>
              Turn the filter off, and the few alerts that matter get lost. The fatigue lab lets you
              try each rule and read its code.
            </p>
            <Link href="/fatigue-lab" className="button-primary">
              Open the fatigue lab <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <NoisePreview />
        </div>
      </section>

      <section className="site-container home-section" aria-labelledby="explore-title">
        <div className="section-intro">
          <h2 id="explore-title">Try it before you install it.</h2>
          <p>
            Both demos show output recorded from Wazuh and the adapter. The events that went in are
            made up.
          </p>
        </div>
        <div className="exploration-grid">
          <Link href="/pipeline" className="exploration-link">
            <GitFork size={27} strokeWidth={1.5} aria-hidden="true" />
            <h3>Follow an event</h3>
            <p>Choose one of five events and see which rule catches it and where it ends up.</p>
            <span className="exploration-action">
              See how it works <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>
          <Link href="/workbench" className="exploration-link">
            <FileSearch size={27} strokeWidth={1.5} aria-hidden="true" />
            <h3>Investigate an alert</h3>
            <p>Open an alert the way an analyst would, with its evidence and what to check next.</p>
            <span className="exploration-action">
              Open the walkthrough <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>

      <section className="scope-section" aria-labelledby="scope-title">
        <div className="site-container">
          <h2 id="scope-title">What you get, and what you don’t.</h2>
          <div className="scope-grid">
            <div>
              <h3>Included</h3>
              <ul>
                {INCLUDED.map((item) => (
                  <li key={item}>
                    <Check size={18} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="scope-missing">
              <h3>Not included</h3>
              <ul>
                {NOT_INCLUDED.map((item) => (
                  <li key={item}>
                    <Minus size={18} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="site-container home-section start-section" aria-labelledby="start-title">
        <div>
          <h2 id="start-title">Run it on your own server.</h2>
          <p>
            You need a fresh Ubuntu 22.04 or 24.04 server. We suggest 4 CPU cores, 8 GB of memory,
            and 80 GB of disk to start. The last command shows the plan without changing anything.
          </p>
          <a
            href={`${REPOSITORY}/blob/main/deployment/README.md`}
            target="_blank"
            rel="noreferrer"
            className="button-primary"
          >
            Read the setup guide <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
        <pre tabIndex={0} aria-label="Setup commands">
          {`git clone ${REPOSITORY}.git
cd BLUSOC
python3 deployment/config.py init
bash deployment/deploy.sh --dry-run`}
        </pre>
      </section>
    </div>
  );
}
