"use client";

import type { Sample } from "@/lib/samples";
import { useState } from "react";

type Incident = Sample & { iris: NonNullable<Sample["iris"]> };

export function IncidentView({ samples }: { samples: Sample[] }) {
  const incidents = samples.filter((sample): sample is Incident => sample.iris !== null);
  const [selected, setSelected] = useState(0);
  const [evidence, setEvidence] = useState<"event" | "alert" | "iris">("event");
  const incident = incidents[selected];
  const code = evidence === "iris" ? incident.iris.payload : incident[evidence];
  return (
    <div className="incident">
      <div className="incident-list" role="group" aria-label="Choose an alert">
        {incidents.map((item, index) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
          >
            <i data-severity={item.iris.severity} aria-hidden="true" />
            <span>
              <strong>{item.name}</strong>
              <span>
                {item.iris.severity} · {item.source}
              </span>
            </span>
          </button>
        ))}
      </div>
      <article className="incident-body">
        <header>
          <span className="severity" data-severity={incident.iris.severity}>
            {incident.iris.severity}
          </span>
          <h2>{incident.description}</h2>
          <p>{incident.summary}</p>
          <dl>
            <div>
              <dt>Source address</dt>
              <dd>{incident.iris.address ?? "Not reported"}</dd>
            </div>
            <div>
              <dt>Wazuh rule</dt>
              <dd>
                {incident.rule.id}, level {incident.level}
              </dd>
            </div>
            <div>
              <dt>MITRE ATT&amp;CK</dt>
              <dd>{incident.iris.tags.filter((tag) => /^T\d/.test(tag)).join(", ")}</dd>
            </div>
          </dl>
        </header>
        <section>
          <h3>What to check</h3>
          <ol className="incident-checks">
            {incident.checks.map((check) => (
              <li key={check}>{check}</li>
            ))}
          </ol>
          <a
            className="text-link"
            href="https://github.com/venkatvellapalem/BLUSOC/blob/main/docs/incident_response_playbook.md"
          >
            Read the full playbook
          </a>
        </section>
        <section>
          <h3>Evidence</h3>
          <div className="incident-tabs" role="group" aria-label="Choose evidence">
            {(
              [
                ["event", "Original event"],
                ["alert", "Wazuh alert"],
                ["iris", "Sent to DFIR-IRIS"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={evidence === id}
                onClick={() => setEvidence(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <pre tabIndex={0}>{code}</pre>
        </section>
      </article>
    </div>
  );
}
