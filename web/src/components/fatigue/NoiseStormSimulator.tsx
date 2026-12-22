"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface NoiseStormSimulatorProps {
  suppressionRatio: number;
}

type Dot = {
  id: number;
  lane: number;
  kind: "noise" | "signal";
  label: string;
  duration: number;
  delay: number;
  size: number;
  blocked: boolean;
};

const NOISE_LABELS = ["CS Null Host", "Suricata QinQ", "O365 Proxy", "Cloudflare Health"];
const SIGNAL_LABELS = ["ET DROP IOC", "GPL RCE", "Mimikatz", "WAF SQLi"];

export function NoiseStormSimulator({ suppressionRatio }: NoiseStormSimulatorProps) {
  const [dots, setDots] = useState<Dot[]>([]);
  const [absorbed, setAbsorbed] = useState(0);
  const [passed, setPassed] = useState(0);
  const idRef = useRef(1);
  const lanes = 5;

  const targetSuppression = Math.max(0, Math.min(100, suppressionRatio));
  const isFiltering = targetSuppression > 0;
  const [paused, setPaused] = useState(true);
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    if (paused) return;
    let alive = true;
    const timers = new Set<number>();
    const schedule = (callback: () => void, delay: number) => {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        callback();
      }, delay);
      timers.add(timer);
    };
    const tick = () => {
      if (!alive) return;
      const count = 2;
      const batch: Dot[] = Array.from({ length: count }).map(() => {
        const isNoise = Math.random() < 0.82;
        const labels = isNoise ? NOISE_LABELS : SIGNAL_LABELS;
        return {
          id: idRef.current++,
          lane: Math.floor(Math.random() * lanes),
          kind: isNoise ? "noise" : "signal",
          label: labels[Math.floor(Math.random() * labels.length)],
          duration: 2.8 + Math.random() * 1.6,
          delay: Math.random() * 0.25,
          size: isNoise ? 7 : 8,
          blocked: isNoise && Math.random() * 100 < targetSuppression,
        };
      });

      setDots((prev) => [...prev.slice(-26), ...batch]);

      batch.forEach((d) => {
        const blocked = d.blocked;
        const resolveMs = (d.delay + d.duration * 0.48) * 1000;
        schedule(() => {
          if (!alive) return;
          if (blocked) setAbsorbed((value) => value + 1);
          else setPassed((value) => value + 1);
        }, resolveMs);
        schedule(
          () => {
            if (alive) setDots((previous) => previous.filter((dot) => dot.id !== d.id));
          },
          (d.delay + d.duration) * 1000 + 120,
        );
      });
    };

    tick();
    const interval = window.setInterval(tick, 700);
    return () => {
      alive = false;
      window.clearInterval(interval);
      timers.forEach(window.clearTimeout);
    };
  }, [targetSuppression, paused, generation]);

  const reset = () => {
    setGeneration((value) => value + 1);
    setDots([]);
    setAbsorbed(0);
    setPassed(0);
  };

  return (
    <div className="rounded-md border border-brand-border bg-brand-surface overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border bg-brand-surface px-5 sm:px-6 py-4">
        <div className="flex items-center gap-3">
          <div>
            <h3 className="text-sm sm:text-[15px] font-semibold text-brand-text-primary">
              Watch the filters at work
            </h3>
            <p className="text-xs text-brand-text-secondary">
              A simulated stream. Start or pause the animation, then compare your active filters.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDots([]);
              setPaused((value) => !value);
            }}
            className="min-h-10 rounded border border-brand-border bg-brand-surface-2 px-3 text-xs font-semibold"
          >
            {paused ? "Play simulation" : "Pause simulation"}
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded border border-brand-border bg-brand-surface-2 px-2.5 py-1.5 text-xs font-semibold text-brand-text-secondary hover:bg-brand-muted transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <div className="relative h-[320px] rounded-md border border-slate-800 bg-[#0A1220] overflow-hidden">
          {/* flow lanes */}
          <div className="absolute inset-x-0 top-10 bottom-10 px-6 sm:px-10 flex flex-col justify-between">
            {Array.from({ length: lanes }).map((_, i) => (
              <div
                key={i}
                className="h-px w-full bg-slate-700/50"
              />
            ))}
          </div>

          {/* zones */}
          <div className="absolute left-4 top-3 sm:left-6 sm:top-4 flex items-center gap-2 text-xs text-slate-400">
            Incoming events
          </div>
          <div className="absolute right-4 top-3 sm:right-6 sm:top-4 flex items-center gap-2 text-xs text-slate-400">
            Alerts to review
          </div>

          {/* shield */}
          <div
            className={`absolute top-4 bottom-4 left-1/2 flex w-[88px] -translate-x-1/2 flex-col items-center justify-center gap-1 rounded border sm:w-[110px] ${isFiltering ? "border-blue-400/60 bg-[#101f3a]" : "border-dashed border-slate-600"}`}
          >
            <span className="text-center text-xs font-semibold text-white/90">
              {isFiltering ? "Filter on" : "Filter off"}
            </span>
            <span className="text-xs text-slate-300">
              {isFiltering ? `${targetSuppression.toFixed(2)}%` : "0.0%"}
            </span>
          </div>

          {/* particles */}
          <AnimatePresence>
            {dots.map((d) => {
              const blocked = d.blocked;
              const y = 29 + d.lane * 60;
              const endX = blocked ? "46%" : "104%";
              const midScale = blocked ? [1, 1, 0.2] : [1, 1, 1];
              const midOpacity = [0, 1, 1, 0];
              return (
                <motion.div
                  key={d.id}
                  initial={{ left: "-6%", top: y, opacity: 0, scale: 0.7 }}
                  animate={{ left: ["-6%", "46%", endX], opacity: midOpacity, scale: midScale }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: d.duration,
                    delay: d.delay,
                    ease: "linear",
                    times: [0, 0.45, 1],
                    opacity: { duration: d.duration, delay: d.delay, times: [0, 0.1, 0.85, 1] },
                  }}
                  className="absolute flex items-center gap-1.5 pointer-events-none"
                >
                  <span
                    className={`rounded-full ring-2 ${d.kind === "signal" ? "bg-rose-500 ring-rose-400/30" : "bg-slate-300 ring-slate-400/20"}`}
                    style={{ width: d.size, height: d.size }}
                  />
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded border whitespace-nowrap ${d.kind === "signal" ? "bg-rose-950/70 text-rose-100 border-rose-500/40" : "bg-slate-900/70 text-slate-300 border-slate-700"}`}
                  >
                    {d.label}
                  </span>
                </motion.div>
              );
            })}
          </AnimatePresence>

        </div>

        <p className="mt-4 text-sm text-brand-text-secondary">
          <strong className="text-brand-text-primary">{absorbed.toLocaleString("en-US")}</strong>{" "}
          filtered, <strong className="text-brand-text-primary">{passed.toLocaleString("en-US")}</strong>{" "}
          reached the queue.
        </p>
      </div>
    </div>
  );
}
