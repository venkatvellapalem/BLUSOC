import { Commands } from "@/components/Commands";
import { PageIntro } from "@/components/PageIntro";
import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Deploy",
  description:
    "Install Wazuh, DFIR-IRIS, and BLUSOC on one Ubuntu server, step by step, and send a test alert.",
};

const GUIDE = "https://github.com/venkatvellapalem/BLUSOC/blob/main/deployment/README.md";
const SECTIONS = [
  { id: "before", title: "Before you start" },
  { id: "install", title: "Install" },
  { id: "network", title: "Network ports" },
  { id: "commands", title: "Useful commands" },
  { id: "problems", title: "If something fails" },
];
const NEEDS = [
  ["Server", "A fresh Ubuntu 22.04 or 24.04 server used only for this, with root access."],
  [
    "Size",
    "4 CPU cores, 8 GB of memory, and 80 GB of disk to start. This is a suggestion, not a tested limit.",
  ],
  ["Internet", "Outbound HTTPS, so it can download Ubuntu, Docker, Wazuh, and Python packages."],
  ["Python", "Version 3.10 or later. Both Ubuntu versions include it."],
];
const STAGES = [
  ["Stage 1", "Ubuntu packages, Docker, Python support, and folders"],
  ["Stage 2", "Wazuh, its configuration, and the BLUSOC rules"],
  ["Stage 3", "DFIR-IRIS and its certificate"],
  ["Stage 4", "The adapter and the status monitor"],
  ["Stage 5", "Syslog input and log rotation"],
  ["Stage 6", "Health checks on every service"],
];
const PORTS = [
  ["TCP 1514", "Events from Wazuh agents. Allow only the networks your agents use."],
  ["TCP 1515", "Agent enrolment, protected by a password. Restrict access."],
  ["TCP 55000", "Wazuh management. Keep it private."],
  ["TCP 8443", "DFIR-IRIS. Only reachable from the server itself by default."],
  ["UDP and TCP 514", "Syslog, unencrypted. Only reachable from the server itself by default."],
];
const PROBLEMS = [
  [
    "Configuration rejected",
    "Look for unknown keys, unreplaced placeholders, or a URL, hostname, and port that do not match.",
  ],
  [
    "Wazuh package unavailable",
    "Check that the exact version is still in the Wazuh repository. Try a different version on a test server first.",
  ],
  [
    "DFIR-IRIS returns 401 after a rerun",
    "Its database may hold an older API token. Changing the settings file does not replace it.",
  ],
  ["TLS error", "Check the DNS name, expiry date, matching key, and that the server trusts the CA."],
  [
    "No sensor logs",
    "Check the listening address, the allowed sender network, your firewall, and the message format.",
  ],
];

function Rows({ items }: { items: string[][] }) {
  return (
    <dl className="guide-rows">
      {items.map(([name, detail]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function DeployPage() {
  return (
    <div className="site-container">
      <PageIntro
        title="Deploy it on your server"
        description="Six steps take a fresh Ubuntu server to a working setup, with a test alert to prove it."
        breadcrumb="Deploy"
        status="Ubuntu 22.04 and 24.04"
      />
      <div className="stack-directory">
        <nav className="stack-index" aria-label="Sections">
          {SECTIONS.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {section.title}
            </a>
          ))}
          <a href={GUIDE} target="_blank" rel="noreferrer" className="guide-source">
            Full guide on GitHub <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </nav>
        <div className="guide">
          <section id="before" className="stack-category">
            <h2>Before you start</h2>
            <p>
              The installer changes system services, so take a snapshot first if the server is not
              new.
            </p>
            <Rows items={NEEDS} />
          </section>

          <section id="install" className="stack-category">
            <h2>Install</h2>
            <p>Run these on the server. Nothing is installed until step 4.</p>
            <ol className="guide-steps">
              <li>
                <h3>Get the code and create your settings</h3>
                <p>
                  This writes <code>deployment/.env</code> with new random passwords. It never
                  overwrites an existing file.
                </p>
                <Commands>{`git clone https://github.com/venkatvellapalem/BLUSOC.git
cd BLUSOC
python3 deployment/config.py init`}</Commands>
              </li>
              <li>
                <h3>Review the settings</h3>
                <p>
                  Open <code>deployment/.env</code> in an editor. The defaults keep DFIR-IRIS and
                  syslog private to the server. If you use Microsoft 365, also replace the example
                  proxy addresses in the detection rules with your own. Then check the file.
                </p>
                <Commands>{`python3 deployment/config.py check`}</Commands>
              </li>
              <li>
                <h3>Preview the plan</h3>
                <p>This lists what the installer would do, without changing anything.</p>
                <Commands>{`bash deployment/deploy.sh --dry-run`}</Commands>
              </li>
              <li>
                <h3>Install</h3>
                <p>
                  This sets up Wazuh, DFIR-IRIS, the adapter, and the status monitor. It stops if a
                  required check fails.
                </p>
                <Commands>{`sudo bash deployment/deploy.sh --non-interactive`}</Commands>
              </li>
              <li>
                <h3>Send a test alert</h3>
                <p>A harmless event goes in, and the command waits until it appears in DFIR-IRIS.</p>
                <Commands>{`sudo python3 deployment/config.py send-test-alert`}</Commands>
              </li>
              <li>
                <h3>Open DFIR-IRIS</h3>
                <p>
                  Run this on your own computer, then visit <code>https://localhost:8443</code>. Sign
                  in as <code>administrator</code> with <code>IRIS_ADMIN_PASSWORD</code> from your
                  settings file. Your browser will warn you about the certificate, because the server
                  signed it itself.
                </p>
                <Commands>{`ssh -L 8443:localhost:8443 YOUR_USER@YOUR_SERVER`}</Commands>
              </li>
            </ol>
          </section>

          <section id="network" className="stack-category">
            <h2>Network ports</h2>
            <p>
              The installer does not touch your firewall. Allow only the sources you need, and send
              syslog over a trusted network.
            </p>
            <Rows items={PORTS} />
          </section>

          <section id="commands" className="stack-category">
            <h2>Useful commands</h2>
            <p>
              You can run the installer again. It keeps your data and backs up the Wazuh
              configuration, but it rewrites the files it manages.
            </p>
            <div className="guide-commands">
              <h3>Continue after fixing an error</h3>
              <p>
                The installer works in six stages of its own. Replace 3 with the stage that failed.
              </p>
              <Rows items={STAGES} />
              <Commands>{`sudo bash deployment/deploy.sh --from-step 3 --non-interactive`}</Commands>
              <h3>Check that everything is healthy</h3>
              <Commands>{`sudo bash deployment/deploy.sh --step 6 --non-interactive`}</Commands>
              <h3>Look at the services</h3>
              <Commands>{`sudo systemctl status wazuh-manager blusoc-sync rsyslog`}</Commands>
            </div>
          </section>

          <section id="problems" className="stack-category">
            <h2>If something fails</h2>
            <p>
              The{" "}
              <a href={GUIDE} target="_blank" rel="noreferrer" className="text-link">
                full guide
              </a>{" "}
              also covers certificates, backups, and changing passwords.
            </p>
            <Rows items={PROBLEMS} />
          </section>
        </div>
      </div>
    </div>
  );
}
