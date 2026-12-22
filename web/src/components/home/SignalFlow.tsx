"use client";

import { Check, Filter } from "lucide-react";
import { useState, type CSSProperties } from "react";

const SCENARIOS = [
  {
    id: "alert",
    label: "Blocklisted address",
    outcome: "Opens an alert in DFIR-IRIS",
    detail: "Suricata reports a known bad address. Rule 110001 sends it to an analyst.",
    color: "#7aa8ff",
    icon: Check,
  },
  {
    id: "noise",
    label: "Sensor heartbeat",
    outcome: "Filtered out by Wazuh",
    detail: "A sensor says it is still running. Rule 100010 drops it, so no one is interrupted.",
    color: "#f5c56b",
    icon: Filter,
  },
] as const;

export function SignalFlow() {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const scenario = SCENARIOS[scenarioIndex];
  const OutcomeIcon = scenario.icon;
  const isNoise = scenario.id === "noise";
  return (
    <div className="signal-lab">
      <div className="signal-lab-heading">
        <span className="signal-symbol" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>Where does an event go?</span>
      </div>
      <div className="signal-diagram">
        <svg
          viewBox="0 0 520 335"
          role="img"
          aria-label={
            isNoise
              ? "Events reach Wazuh, which filters out known noise."
              : "Events reach Wazuh. The adapter sends serious alerts to DFIR-IRIS."
          }
        >
          <defs>
            <linearGradient id="signal-ribbon" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#2f6df0" stopOpacity="0" />
              <stop offset="1" stopColor="#2f6df0" stopOpacity=".35" />
            </linearGradient>
          </defs>
          <path
            d="M82 92 C82 122 228 100 228 137 L292 137 C292 100 438 122 438 92Z"
            fill="url(#signal-ribbon)"
          />
          {[82, 200, 320, 438].map((x, i) => (
            <g key={x}>
              <path
                d={`M${x} 92 C${x} 120 260 100 260 138`}
                fill="none"
                stroke="#34507f"
                strokeWidth="1.5"
              />
              <circle r="3" fill={scenario.color} className="signal-packet">
                <animateMotion
                  dur={`${2.4 + i * 0.2}s`}
                  repeatCount="indefinite"
                  path={`M${x} 92 C${x} 120 260 100 260 138`}
                />
              </circle>
            </g>
          ))}
          {[
            { x: 82, logo: "/logos/suricata.png", label: "Network" },
            { x: 200, logo: "/logos/crowdstrike.png", label: "Endpoints" },
            { x: 320, logo: "/logos/microsoft-365.svg", label: "Identity" },
            { x: 438, logo: "/logos/cloudflare.svg", label: "Cloud" },
          ].map((source) => (
            <g key={source.label}>
              <rect
                x={source.x - 24}
                y="14"
                width="48"
                height="46"
                rx="12"
                fill="white"
                stroke="#dce5f2"
              />
              <image
                href={source.logo}
                x={source.x - 12}
                y="25"
                width="24"
                height="24"
                preserveAspectRatio="xMidYMid meet"
              />
              <text x={source.x} y="82" textAnchor="middle" className="diagram-source">
                {source.label}
              </text>
            </g>
          ))}
          <rect x="187" y="137" width="146" height="56" rx="13" fill="#2463eb" />
          <image
            style={{ filter: "brightness(0) invert(1)" }}
            href="/logos/wazuh.svg"
            x="203"
            y="153"
            width="25"
            height="25"
          />
          <text
            x="241"
            y="161"
            fill="white"
            fontSize="16"
            className="diagram-main"
            fontWeight="700"
          >
            Wazuh
          </text>
          <text x="241" y="178" fill="#dbe8ff" fontSize="12" className="diagram-detail">
            Applies rules
          </text>
          <path
            d="M260 193 V223 Q260 235 244 235 H175 V253"
            stroke={isNoise ? "#2b3a55" : scenario.color}
            strokeWidth="2"
            fill="none"
            className={isNoise ? "" : "signal-active-line"}
          />
          <path
            d="M333 165 H394 Q410 165 410 181 V207"
            stroke={isNoise ? scenario.color : "#2b3a55"}
            strokeWidth="1.5"
            fill="none"
          />
          <circle cx="410" cy="217" r="11" fill={isNoise ? "#33270f" : "#1b2840"} />
          <path d="M406 217 H414" stroke={isNoise ? scenario.color : "#a3b2c9"} strokeWidth="2" />
          <text
            x="410"
            y="243"
            textAnchor="middle"
            fontSize="13"
            fill={isNoise ? "#f5c56b" : "#a3b2c9"}
          >
            Filtered out
          </text>
          <g opacity={isNoise ? 0.42 : 1}>
            <rect x="97" y="254" width="154" height="57" rx="12" fill="#121d31" stroke="#34507f" />
            <rect x="107" y="267" width="31" height="31" rx="8" fill="#f3f7ff" />
            <image href="/hawk.png" x="110" y="270" width="25" height="25" />
            <text
              x="147"
              y="279"
              fill="#eef3fc"
              fontSize="14"
              className="diagram-main"
              fontWeight="700"
            >
              Adapter
            </text>
            <text x="147" y="295" fill="#a3b2c9" fontSize="12" className="diagram-detail">
              Sets severity
            </text>
            <path d="M251 282 H290" stroke={scenario.color} strokeWidth="2" />
            <path
              d="M283 278 L290 282 L283 286"
              stroke={scenario.color}
              strokeWidth="1.5"
              fill="none"
            />
            <rect x="291" y="254" width="165" height="57" rx="12" fill="#121d31" stroke="#34507f" />
            <rect x="302" y="267" width="31" height="31" rx="8" fill="#f3f7ff" />
            <svg x="306" y="271" width="23" height="23" viewBox="0 20 225 225">
              <image href="/logos/dfir-iris.png" width="783" height="263" />
            </svg>
            <text
              x="341"
              y="279"
              fill="#eef3fc"
              fontSize="14"
              className="diagram-main"
              fontWeight="700"
            >
              DFIR-IRIS
            </text>
            <text x="341" y="295" fill="#a3b2c9" fontSize="12" className="diagram-detail">
              Opens the alert
            </text>
          </g>
        </svg>
      </div>
      <div
        className="signal-result"
        style={{ "--result-color": scenario.color } as CSSProperties}
        aria-live="polite"
      >
        <span className="signal-result-icon">
          <OutcomeIcon size={19} aria-hidden="true" />
        </span>
        <div>
          <strong>{scenario.outcome}</strong>
          <p>{scenario.detail}</p>
        </div>
      </div>
      <fieldset className="signal-scenarios">
        <legend>Choose an event</legend>
        <div>
          {SCENARIOS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={scenarioIndex === index}
              onClick={() => setScenarioIndex(index)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
