"use client";

import { motion } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Filter,
  Minus,
  ShieldAlert,
  Zap,
} from "lucide-react";

export interface ImpactCounterGridProps {
  dailyVolume: number;
  falsePositiveRate: number;
  mttrMinutes: number;
  hoursSaved: number;
  signalToNoiseRatio: string;
  isTuned: boolean;
  mode: "raw" | "tuned" | "custom";
}

export function ImpactCounterGrid({
  dailyVolume,
  falsePositiveRate,
  mttrMinutes,
  hoursSaved,
  signalToNoiseRatio,
  isTuned,
  mode,
}: ImpactCounterGridProps) {
  const cards = [
    {
      id: "volume",
      title: "Alerts per day",
      value: dailyVolume.toLocaleString(),
      unit: "alerts / day",
      baseline: "14,280 alerts / day",
      target: "184 alerts / day",
      delta:
        dailyVolume === 14280
          ? "No filters"
          : `-${(((14280 - dailyVolume) / 14280) * 100).toFixed(1)}% volume`,
      deltaType: dailyVolume < 14280 ? "positive" : "neutral",
      icon: Activity,
      iconBg: "bg-blue-400/10 text-blue-300 border-blue-400/30",
      description: "Alerts that reach the queue.",
    },
    {
      id: "fp-rate",
      title: "Harmless alerts",
      value: `${falsePositiveRate.toFixed(1)}%`,
      unit: "of the queue",
      baseline: "98.7%",
      target: "2.2%",
      delta:
        dailyVolume === 14280
          ? "No filters"
          : `-${(98.7395 - falsePositiveRate).toFixed(1)} points`,
      deltaType: falsePositiveRate < 90 ? "positive" : "negative",
      icon: Filter,
      iconBg: "bg-purple-400/10 text-purple-300 border-purple-400/30",
      description: "Share of the queue that needs no action.",
    },
    {
      id: "mttr",
      title: "Response time",
      value: `${mttrMinutes} min`,
      unit: "per alert",
      baseline: "42 min",
      target: "8 min",
      delta:
        mttrMinutes === 42
          ? "No filters"
          : `-${Math.round(((42 - mttrMinutes) / 42) * 100)}% time`,
      deltaType: mttrMinutes <= 15 ? "positive" : mttrMinutes < 30 ? "neutral" : "negative",
      icon: Clock,
      iconBg: "bg-amber-400/10 text-amber-300 border-amber-400/30",
      description: "Assumed to fall as the queue gets shorter.",
    },
    {
      id: "hours-saved",
      title: "Hours freed",
      value: `${hoursSaved.toFixed(1)} hrs`,
      unit: "per day",
      baseline: "0.0 hrs",
      target: "32.5 hrs / day",
      delta: hoursSaved === 0 ? "0.0 hrs recovered" : `+${hoursSaved.toFixed(1)} hours`,
      deltaType: hoursSaved > 0 ? "positive" : "neutral",
      icon: Zap,
      iconBg: "bg-emerald-400/10 text-emerald-300 border-emerald-400/30",
      description: "Time no longer spent closing noise.",
    },
    {
      id: "snr",
      title: "Useful to harmless",
      value: signalToNoiseRatio,
      unit: "ratio",
      baseline: "1 : 78",
      target: "45 : 1",
      delta:
        signalToNoiseRatio === "1:78" || signalToNoiseRatio === "1 : 78"
          ? "No filters"
          : isTuned
            ? "Known noise filtered"
            : "Signal ratio improving",
      deltaType: isTuned ? "positive" : dailyVolume < 10000 ? "neutral" : "negative",
      icon: ShieldAlert,
      iconBg: "bg-sky-400/10 text-sky-300 border-sky-400/30",
      description: "Alerts worth a look for each harmless one.",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-brand-text-muted">
            What changes
          </h3>
          <p className="text-xs text-brand-text-secondary mt-0.5">
            Example results for the filters you chose.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <span className="text-xs font-mono text-brand-text-muted">Filters:</span>
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold border ${
              mode === "tuned"
                ? "bg-emerald-400/10 text-emerald-300 border-emerald-400/30"
                : mode === "raw"
                  ? "bg-rose-400/10 text-rose-300 border-rose-400/30"
                  : "bg-amber-400/10 text-amber-300 border-amber-400/30"
            }`}
          >
            {mode === "tuned" ? "All on" : mode === "raw" ? "All off" : "Some on"}
          </span>
        </div>
      </div>

      {/* Grid of 5 Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card, idx) => {
          const Icon = card.icon;

          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
              className="relative flex flex-col justify-between rounded-xl border border-brand-border bg-brand-surface p-5 shadow-card hover:border-white/10 transition-colors"
            >
              {/* Header */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border ${card.iconBg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  {/* Delta Pill */}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold border ${
                      card.deltaType === "positive"
                        ? "bg-emerald-400/10 text-emerald-300 border-emerald-400/30"
                        : card.deltaType === "negative"
                          ? "bg-rose-400/10 text-rose-300 border-rose-400/30"
                          : "bg-white/5 text-slate-300 border-white/10"
                    }`}
                  >
                    {card.deltaType === "positive" && <ArrowUpRight className="h-3 w-3" />}
                    {card.deltaType === "negative" && <ArrowDownRight className="h-3 w-3" />}
                    {card.deltaType === "neutral" && <Minus className="h-3 w-3" />}
                    <span>{card.delta}</span>
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-brand-text-secondary">{card.title}</h4>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-extrabold tracking-tight text-brand-text-primary">
                      {card.value}
                    </span>
                    <span className="text-xs font-medium text-brand-text-muted">
                      {card.unit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer Meta */}
              <div className="mt-4 pt-3 border-t border-brand-border/70 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-brand-text-muted">
                  <span>Baseline:</span>
                  <span className="font-semibold text-brand-text-secondary">{card.baseline}</span>
                </div>
                <p className="text-xs text-brand-text-muted leading-snug line-clamp-2">
                  {card.description}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
