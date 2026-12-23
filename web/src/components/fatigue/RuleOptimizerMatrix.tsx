"use client";

import rules from "@/data/rules.json";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, ChevronUp, Copy, FileCode, Info, Layers, Sliders } from "lucide-react";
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
  color: {
    bg: string;
    border: string;
    text: string;
    pill: string;
    bar: string;
  };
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
    color: {
      bg: "bg-indigo-400/10",
      border: "border-indigo-400/30",
      text: "text-indigo-300",
      pill: "bg-indigo-400/10 text-indigo-300 border-indigo-400/30",
      bar: "bg-indigo-500",
    },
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
    color: {
      bg: "bg-violet-400/10",
      border: "border-violet-400/30",
      text: "text-violet-300",
      pill: "bg-violet-400/10 text-violet-300 border-violet-400/30",
      bar: "bg-violet-500",
    },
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
    color: {
      bg: "bg-sky-400/10",
      border: "border-sky-400/30",
      text: "text-sky-300",
      pill: "bg-sky-400/10 text-sky-300 border-sky-400/30",
      bar: "bg-sky-500",
    },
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
    color: {
      bg: "bg-amber-400/10",
      border: "border-amber-400/30",
      text: "text-amber-300",
      pill: "bg-amber-400/10 text-amber-300 border-amber-400/30",
      bar: "bg-amber-500",
    },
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
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-400/10 text-blue-300 border border-blue-400/30">
              <Sliders className="h-4 w-4" />
            </span>
            <h3 className="text-lg font-bold text-brand-text-primary tracking-tight">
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
            className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/20 transition-colors"
          >
            All on
          </button>
          <button
            type="button"
            onClick={onDisableAll}
            className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-400/20 transition-colors"
          >
            All off
          </button>
        </div>
      </div>

      {/* Proportional Volume Comparison Bar Card */}
      <div className="rounded-xl border border-brand-border bg-brand-surface p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-brand-text-muted" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-brand-text-secondary">
                Daily queue
              </h4>
            </div>
            <p className="text-xs text-brand-text-muted">
              What the filters remove and what is left.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-xs text-brand-text-muted block font-mono">
                Current queue:
              </span>
              <span className="font-mono text-sm font-bold text-brand-text-primary">
                {currentVolume.toLocaleString()} / 14,280 alerts
              </span>
            </div>
            <div className="rounded-md border border-brand-border bg-brand-muted px-2.5 py-1 text-center">
              <span className="block text-xs text-brand-text-muted font-mono uppercase">
                Known noise filtered
              </span>
              <span className="font-mono text-xs font-bold text-emerald-300">
                {noiseReductionPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Proportional Bar */}
        <div className="space-y-2">
          <div className="h-6 w-full rounded-lg overflow-hidden flex bg-white/5 border border-brand-border p-0.5 gap-0.5">
            {/* Active Rules Segments */}
            {SUPPRESSION_RULES.map((rule) => {
              const isActive = activeRules[rule.id];
              if (!isActive) return null;
              const widthPct = (rule.eventsPerDay / totalBaseline) * 100;

              return (
                <div
                  key={rule.id}
                  style={{ width: `${widthPct}%` }}
                  className={`h-full ${rule.color.bar} rounded-sm transition-all duration-300 relative group cursor-pointer`}
                  title={`${rule.name}: -${rule.eventsPerDay.toLocaleString()} alerts/day (${rule.percentage}%)`}
                />
              );
            })}

            {/* Remaining Noise Segment */}
            {remainingNoise > 0 && (
              <div
                style={{ width: `${(remainingNoise / totalBaseline) * 100}%` }}
                className="h-full bg-rose-400/80 rounded-sm transition-all duration-300 relative group cursor-pointer"
                title={`Noise left: ${remainingNoise.toLocaleString()} alerts/day`}
              />
            )}

            {/* Preserved Actionable Alerts Segment */}
            <div
              style={{ width: `${(actionableBase / totalBaseline) * 100}%`, minWidth: "14px" }}
              className="h-full bg-emerald-600 rounded-sm transition-all duration-300 relative group cursor-pointer"
              title={`Review queue: ${actionableBase} alerts/day (180 threat signals and four benign events)`}
            />
          </div>

          {/* Bar Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs font-mono text-brand-text-secondary">
            {SUPPRESSION_RULES.map((rule) => {
              const isActive = activeRules[rule.id];
              return (
                <div key={rule.id} className="flex items-center gap-1.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-sm ${
                      isActive ? rule.color.bar : "bg-slate-600 opacity-60"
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
                <span className="text-rose-300 font-medium">
                  Noise left ({remainingNoise.toLocaleString()})
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5 ml-auto">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
              <span className="text-emerald-300 font-bold">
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
              className={`rounded-xl border transition-all duration-200 bg-brand-surface ${
                isActive
                  ? "border-brand-border shadow-card"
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
                        isActive ? "bg-emerald-600" : "bg-slate-600"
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
                      <span className="font-mono text-xs font-bold text-brand-text-primary">
                        Rule ID {rule.ruleNumber}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold border ${rule.color.pill}`}
                      >
                        {rule.component}
                      </span>
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-xs text-slate-300">
                        Level {rule.level}
                      </span>
                      <span className="text-xs font-mono text-brand-text-muted">
                        {rule.sensor}
                      </span>
                    </div>

                    <h4 className="text-base font-bold text-brand-text-primary">{rule.name}</h4>

                    <p className="text-xs sm:text-sm text-brand-text-secondary leading-relaxed">
                      {rule.summary}
                    </p>
                  </div>
                </div>

                {/* Right Side Impact Metric & Accordion Toggle */}
                <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-brand-border">
                  <div className="text-left md:text-right">
                    <span className="block text-xs uppercase font-mono text-brand-text-muted">
                      Example volume
                    </span>
                    <div className="flex items-baseline gap-1.5 md:justify-end">
                      <span
                        className={`font-mono text-base font-extrabold ${
                          isActive ? "text-emerald-300" : "text-slate-400 line-through"
                        }`}
                      >
                        -{rule.eventsPerDay.toLocaleString()}
                      </span>
                      <span className="text-xs font-mono text-brand-text-muted">
                        / day ({rule.percentage}%)
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedRuleId(isExpanded ? null : rule.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface-2 px-3 py-1.5 text-xs font-medium text-brand-text-secondary hover:text-brand-text-primary hover:bg-white/5 transition-colors shadow-subtle"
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
                    <div className="rounded-lg border border-blue-400/30 bg-blue-400/10 p-4 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Info className="h-4 w-4 text-blue-300 shrink-0" />
                        <span className="font-mono text-xs font-bold text-blue-300 uppercase tracking-wide">
                          Why it is safe
                        </span>
                      </div>
                      <p className="text-xs text-blue-300 leading-relaxed pl-6">
                        {rule.rationale}
                      </p>
                    </div>

                    {/* Code Container */}
                    <div className="rounded-lg border border-slate-700 bg-slate-900 text-slate-100 overflow-hidden shadow-card">
                      {/* Code Header Bar */}
                      <div className="flex items-center justify-between px-4 py-2 bg-slate-950/80 border-b border-slate-800">
                        <div className="flex items-center gap-2">
                          <FileCode className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="font-mono text-xs text-slate-300">
                            {SHIPPED[rule.ruleNumber].file}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(rule.id, ruleXml(rule))}
                          className="flex items-center gap-1.5 rounded bg-slate-800 hover:bg-slate-700 px-2 py-1 text-xs font-mono text-slate-200 transition-colors"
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
                      <pre className="p-4 font-mono text-xs text-emerald-300 overflow-x-auto leading-relaxed">
                        <code>{ruleXml(rule)}</code>
                      </pre>
                    </div>

                    {/* Rule Parameter Badges */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-mono text-brand-text-muted">
                        Rule Groups:
                      </span>
                      {rule.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-brand-surface-2 px-2 py-0.5 font-mono text-xs text-slate-300 border border-white/10 shadow-subtle"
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
