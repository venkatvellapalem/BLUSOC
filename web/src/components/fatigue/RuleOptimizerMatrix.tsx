"use client";

import rules from "@/data/rules.json";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, ChevronUp, Copy, FileCode } from "lucide-react";
import { useState } from "react";

const SHIPPED: Record<string, { file: string; xml: string }> = rules;

export interface SuppressionRule {
  id: string;
  ruleNumber: number;
  companion?: number;
  name: string;
  component: string;
  eventsPerDay: number;
  percentage: number;
  sensor: string;
  level: number;
  summary: string;
  rationale: string;
  tags: string[];
  bar: string;
}

export const SUPPRESSION_RULES: SuppressionRule[] = [
  {
    id: "rule-100010",
    ruleNumber: 100010,
    name: "CrowdStrike heartbeats",
    component: "CrowdStrike Falcon EDR",
    eventsPerDay: 6840,
    percentage: 47.9,
    sensor: "Endpoints",
    level: 0,
    summary: "Drops sensor heartbeats that have no hostname.",
    rationale:
      "The rule needs the vendor, a missing hostname, and a heartbeat event name together. A detection with a missing hostname still raises an alert.",
    tags: ["crowdstrike", "noise_suppression", "parent_rule", "endpoint"],
    bar: "bg-[#3f5f9c]",
  },
  {
    id: "rule-110011",
    ruleNumber: 110011,
    companion: 110012,
    name: "Suricata decoder notices",
    component: "Suricata",
    eventsPerDay: 3210,
    percentage: 22.5,
    sensor: "Network",
    level: 0,
    summary:
      "Drops notices about unknown frame types and invalid checksums.",
    rationale:
      "These notices usually come from how the sensor captures traffic, not from an attack. Confirm that on your own sensor first.",
    tags: ["suricata", "noise_suppression", "link_layer", "dpi"],
    bar: "bg-[#5b7db8]",
  },
  {
    id: "rule-110078",
    ruleNumber: 110078,
    name: "Office sign-ins",
    component: "Microsoft 365",
    eventsPerDay: 2980,
    percentage: 20.9,
    sensor: "Identity",
    level: 0,
    summary:
      "Drops successful sign-ins that come through your own proxies.",
    rationale:
      "Failed sign-ins and mailbox changes from the same proxies still raise alerts. The two addresses are placeholders; replace them with your own.",
    tags: ["office365", "proxy_tuning", "suppression", "identity"],
    bar: "bg-[#86a3d3]",
  },
  {
    id: "rule-100550",
    ruleNumber: 100550,
    name: "Uptime checks",
    component: "Cloudflare",
    eventsPerDay: 1066,
    percentage: 7.5,
    sensor: "Web edge",
    level: 0,
    summary:
      "Drops health checks and uptime monitors.",
    rationale:
      "Anyone can fake a user agent, so a request that Cloudflare blocked is never dropped by this rule.",
    tags: ["cloudflare", "noise_suppression", "synthetic_monitoring", "waf"],
    bar: "bg-[#b3c6e6]",
  },
];

export interface RuleOptimizerMatrixProps {
  activeRules: Record<string, boolean>;
  onToggleRule: (ruleId: string) => void;
  onEnableAll: () => void;
  onDisableAll: () => void;
}

export function RuleOptimizerMatrix({
  activeRules,
  onToggleRule,
  onEnableAll,
  onDisableAll,
}: RuleOptimizerMatrixProps) {
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);

  const totalBaseline = 14280;
  const actionableBase = 184;

  // Calculate Suppressed Volume
  const suppressedVolume = SUPPRESSION_RULES.reduce((acc, rule) => {
    return activeRules[rule.id] ? acc + rule.eventsPerDay : acc;
  }, 0);

  // Current Ingested Volume
  const currentVolume = totalBaseline - suppressedVolume;
  const remainingNoise = Math.max(0, currentVolume - actionableBase);
  const totalNoiseMax = totalBaseline - actionableBase; // 14,096
  const noiseReductionPercent = ((suppressedVolume / totalNoiseMax) * 100).toFixed(1);

  const ruleXml = (rule: SuppressionRule) =>
    [rule.ruleNumber, rule.companion]
      .filter((id) => id !== undefined)
      .map((id) => SHIPPED[id].xml)
      .join("\n\n");

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setCopyError(false);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <div className="space-y-6">
      {copyError && (
        <p role="status" className="text-sm text-rose-300">
          Copy unavailable. Select the rule text to copy it manually.
        </p>
      )}
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-brand-text-primary">
              Choose your filters
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-brand-text-secondary mt-1">
            Switch each rule on or off, and open it to read the code.
          </p>
        </div>

        {/* Global Batch Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEnableAll}
            className="rounded border border-brand-border bg-brand-surface-2 px-3 py-1.5 text-xs font-semibold text-brand-text-primary hover:bg-brand-muted transition-colors"
          >
            All on
          </button>
          <button
            type="button"
            onClick={onDisableAll}
            className="rounded border border-brand-border bg-brand-surface-2 px-3 py-1.5 text-xs font-semibold text-brand-text-primary hover:bg-brand-muted transition-colors"
          >
            All off
          </button>
        </div>
      </div>

      {/* Proportional Volume Comparison Bar Card */}
      <div className="rounded-md border border-brand-border bg-brand-surface p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-semibold text-brand-text-secondary">
                Daily queue
              </h4>
            </div>
            <p className="text-xs text-brand-text-muted">
              What the filters remove and what is left.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-xs text-brand-text-muted block">
                Current queue:
              </span>
              <span className="text-sm font-semibold text-brand-text-primary">
                {currentVolume.toLocaleString()} / 14,280 alerts
              </span>
            </div>
            <div className="rounded-md border border-brand-border bg-brand-muted px-2.5 py-1 text-center">
              <span className="block text-xs text-brand-text-muted">
                Known noise filtered
              </span>
              <span className="text-xs font-semibold text-brand-text-primary">
                {noiseReductionPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Proportional Bar */}
        <div className="space-y-2">
          <div className="h-6 w-full rounded overflow-hidden flex bg-white/5 border border-brand-border p-0.5 gap-0.5">
            {/* Active Rules Segments */}
            {SUPPRESSION_RULES.map((rule) => {
              const isActive = activeRules[rule.id];
              if (!isActive) return null;
              const widthPct = (rule.eventsPerDay / totalBaseline) * 100;

              return (
                <div
                  key={rule.id}
                  style={{ width: `${widthPct}%` }}
                  className={`h-full ${rule.bar} rounded-sm transition-all duration-300`}
                  title={`${rule.name}: -${rule.eventsPerDay.toLocaleString()} alerts/day (${rule.percentage}%)`}
                />
              );
            })}

            {/* Remaining Noise Segment */}
            {remainingNoise > 0 && (
              <div
                style={{ width: `${(remainingNoise / totalBaseline) * 100}%` }}
                className="h-full bg-rose-400/80 rounded-sm transition-all duration-300"
                title={`Noise left: ${remainingNoise.toLocaleString()} alerts/day`}
              />
            )}

            {/* Preserved Actionable Alerts Segment */}
            <div
              style={{ width: `${(actionableBase / totalBaseline) * 100}%`, minWidth: "14px" }}
              className="h-full bg-[#ffb27a] rounded-sm transition-all duration-300"
              title={`Review queue: ${actionableBase} alerts/day (180 threat signals and four benign events)`}
            />
          </div>

          {/* Bar Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-brand-text-secondary">
            {SUPPRESSION_RULES.map((rule) => {
              const isActive = activeRules[rule.id];
              return (
                <div key={rule.id} className="flex items-center gap-1.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-sm ${
                      isActive ? rule.bar : "bg-slate-600 opacity-60"
                    }`}
                  />
                  <span
                    className={
                      isActive
                        ? "text-brand-text-primary font-medium"
                        : "text-brand-text-muted line-through"
                    }
                  >
                    Rule {rule.ruleNumber} ({rule.eventsPerDay.toLocaleString()})
                  </span>
                </div>
              );
            })}

            {remainingNoise > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
                <span className="text-brand-text-primary font-medium">
                  Noise left ({remainingNoise.toLocaleString()})
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5 ml-auto">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#ffb27a]" />
              <span className="text-brand-text-primary font-semibold">
                Alerts for review ({actionableBase})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 gap-4">
        {SUPPRESSION_RULES.map((rule) => {
          const isActive = !!activeRules[rule.id];
          const isExpanded = expandedRuleId === rule.id;

          return (
            <motion.div
              key={rule.id}
              layout
              className={`rounded-md border transition-all duration-200 bg-brand-surface ${
                isActive
                  ? "border-brand-border"
                  : "border-white/10 bg-white/5 opacity-80"
              }`}
            >
              {/* Card Header & Switch */}
              <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4 flex-1">
                  {/* Toggle Switch */}
                  <div className="pt-0.5 shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isActive}
                      onClick={() => onToggleRule(rule.id)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 ${
                        isActive ? "bg-[#2463eb]" : "bg-slate-600"
                      }`}
                    >
                      <span className="sr-only">Toggle {rule.name}</span>
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          isActive ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Rule Metadata */}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-brand-text-secondary">
                        Rule {rule.ruleNumber}, level {rule.level}, {rule.sensor}
                      </span>
                    </div>

                    <h4 className="text-base font-semibold text-brand-text-primary">{rule.name}</h4>

                    <p className="text-xs sm:text-sm text-brand-text-secondary leading-relaxed">
                      {rule.summary}
                    </p>
                  </div>
                </div>

                {/* Right Side Impact Metric & Accordion Toggle */}
                <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-brand-border">
                  <div className="text-left md:text-right">
                    <span className="block text-xs text-brand-text-muted">
                      Example volume
                    </span>
                    <div className="flex items-baseline gap-1.5 md:justify-end">
                      <span
                        className={` text-base font-semibold ${
                          isActive ? "text-brand-text-primary" : "text-slate-400 line-through"
                        }`}
                      >
                        -{rule.eventsPerDay.toLocaleString()}
                      </span>
                      <span className="text-xs text-brand-text-muted">
                        / day ({rule.percentage}%)
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedRuleId(isExpanded ? null : rule.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface-2 px-3 py-1.5 text-xs font-medium text-brand-text-secondary hover:text-brand-text-primary hover:bg-white/5 transition-colors"
                  >
                    <FileCode className="h-3.5 w-3.5 text-blue-300" />
                    <span>{isExpanded ? "Hide the rule" : "Show the rule"}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5 text-brand-text-muted" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-brand-text-muted" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expandable XML & Engineering Rationale Drawer */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden border-t border-brand-border bg-white/5 p-5 sm:p-6 space-y-4"
                  >
                    {/* Engineering Rationale Callout */}
                    <div className="space-y-1">
                      <h5 className="text-sm font-semibold text-brand-text-primary">Why it is safe</h5>
                      <p className="text-sm text-brand-text-secondary leading-relaxed">
                        {rule.rationale}
                      </p>
                    </div>

                    {/* Code Container */}
                    <div className="rounded border border-slate-700 bg-slate-900 text-slate-100 overflow-hidden">
                      {/* Code Header Bar */}
                      <div className="flex items-center justify-between px-4 py-2 bg-slate-950/80 border-b border-slate-800">
                        <div className="flex items-center gap-2">
                          <FileCode className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-xs text-slate-300">
                            {SHIPPED[rule.ruleNumber].file}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(rule.id, ruleXml(rule))}
                          className="flex items-center gap-1.5 rounded bg-slate-800 hover:bg-slate-700 px-2 py-1 text-xs text-slate-200 transition-colors"
                        >
                          {copiedId === rule.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-slate-400" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Code Body */}
                      <pre className="p-4  text-xs text-slate-200 overflow-x-auto leading-relaxed">
                        <code>{ruleXml(rule)}</code>
                      </pre>
                    </div>

                    {/* Rule Parameter Badges */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs text-brand-text-muted">
                        Rule Groups:
                      </span>
                      {rule.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-brand-surface-2 px-2 py-0.5 text-xs text-slate-300 border border-white/10"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
