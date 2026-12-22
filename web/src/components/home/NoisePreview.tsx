"use client";

import { ArrowDownRight } from "lucide-react";
import { useState } from "react";

export function NoisePreview() {
  const [filtered, setFiltered] = useState(true);
  return (
    <div className="noise-preview">
      <div className="noise-preview-heading">
        <h3>One queue, two views</h3>
        <button
          type="button"
          role="switch"
          aria-checked={filtered}
          aria-label="Filter known noise"
          onClick={() => setFiltered(!filtered)}
        >
          <span />
          Filter noise
        </button>
      </div>
      <div
        className="noise-plot"
        aria-label={
          filtered
            ? "Illustration of a queue where only the six alerts worth a look remain"
            : "Illustration of a queue where six alerts worth a look are mixed with 84 harmless ones"
        }
      >
        {Array.from({ length: 90 }, (_, i) => (
          <span
            key={i}
            className={`${i % 17 === 3 ? "is-signal" : "is-noise"} ${filtered ? "is-filtered" : ""}`}
            style={{ transitionDelay: `${(i % 15) * 12}ms` }}
          />
        ))}
      </div>
      <div className="noise-legend">
        <span>
          <i />
          Known noise
        </span>
        <span>
          <i />
          Worth a look
        </span>
        <span className="noise-state">
          <ArrowDownRight size={15} aria-hidden="true" />
          {filtered ? "6 alerts to review" : "90 alerts to review"}
        </span>
      </div>
      <p className="noise-caption">
        An illustration, not a measurement.
      </p>
    </div>
  );
}
