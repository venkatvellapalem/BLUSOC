"use client";

import type { Sample } from "@/lib/samples";
import { useState } from "react";

export function SignalTrace({ samples }: { samples: Sample[] }) {
  const [sampleKey, setSampleKey] = useState(samples[0].key);
  const [selectedStep, setSelectedStep] = useState(1);
  const sample = samples.find((item) => item.key === sampleKey)!;
  const steps = [
    {
      title: "Event",
      result: `${sample.source} reports it`,
      detail: "The log entry as Wazuh receives it. This one is made up for the demo.",
      file: "Input",
      code: sample.event,
    },
    {
      title: "Rule",
      result: `Rule ${sample.rule.id} matches`,
      detail: "The rule in the repository that decides what this event means.",
      file: sample.rule.file,
      code: sample.rule.xml,
    },
    {
      title: "Wazuh alert",
      result: sample.level ? `Level ${sample.level}` : "Level 0, no alert",
      detail: sample.level
        ? "What Wazuh 4.14.10 recorded for this event."
        : "Wazuh matched the event, then dropped it without raising an alert. This is its test output.",
      file: "Wazuh output",
      code: sample.alert,
    },
    {
      title: "DFIR-IRIS",
      result: sample.iris ? `${sample.iris.severity} severity` : "Not sent",
      detail: sample.iris
        ? "What the Python adapter sends to open an alert for an analyst."
        : "Only level 6 and above is sent, so no one is interrupted.",
      file: "Adapter output",
      code: sample.iris?.payload,
    },
  ];
  // A shorter path can hide the step that was open for the previous event.
  const step = steps[selectedStep];

  return (
    <div className="trace">
      <fieldset className="trace-samples">
        <legend>Choose an event</legend>
        <div>
          {samples.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={item.key === sampleKey}
              onClick={() => setSampleKey(item.key)}
            >
              <strong>{item.name}</strong>
              <span>{item.source}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <p className="trace-summary" aria-live="polite">
        {sample.summary} <strong data-level={outcomeTone(sample)}>{sample.outcome}</strong>
      </p>
      <ol className="trace-steps" key={sample.key}>
        {steps.map((item, index) => (
          <li key={item.title} data-stopped={index === 3 && !sample.iris ? "" : undefined}>
            <button
              type="button"
              aria-pressed={index === selectedStep}
              onClick={() => setSelectedStep(index)}
            >
              <span>{index + 1}</span>
              <strong>{item.title}</strong>
              <small>{item.result}</small>
            </button>
          </li>
        ))}
      </ol>
      <div className="trace-detail">
        <div>
          <h2>{step.title}</h2>
          <p>{step.detail}</p>
        </div>
        {step.code ? (
          <figure>
            <figcaption>{step.file}</figcaption>
            <pre tabIndex={0}>{step.code}</pre>
          </figure>
        ) : (
          <p className="trace-empty">Nothing was sent. The event stops before this step.</p>
        )}
      </div>
    </div>
  );
}

function outcomeTone(sample: Sample) {
  return sample.iris ? "sent" : sample.level ? "kept" : "filtered";
}
