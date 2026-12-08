import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  ChevronDown,
  Crosshair,
  Database,
  GitBranch,
  Lightbulb,
  Radar,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
} from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import { analyze, type AnalystResponse, type EvidenceItem } from "@/lib/analystEngine";
import { Card, CardBody, CardHeader } from "@/components/ui/core";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { riskColor } from "@/lib/meta";

interface Message {
  id: number;
  role: "user" | "analyst";
  text?: string;
  response?: AnalystResponse;
}

const SUGGESTIONS = [
  "What are the highest-risk assets?",
  "Why did our risk score increase?",
  "Which vulnerabilities should we remediate first?",
  "Show me suspicious activity from the last 24 hours",
  "Explain INC-2026-014",
  "What attack path is most concerning?",
];

const EVIDENCE_ICON = {
  asset: Server,
  vuln: ShieldAlert,
  incident: Siren,
  detection: Radar,
  actor: Crosshair,
  metric: Activity,
  path: GitBranch,
} as const;

let msgSeq = 1;

export function AnalystPage() {
  const store = useSentinelStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [showReasoning, setShowReasoning] = useState<Record<number, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const health = store.health!;

  const run = useMemo(() => {
    const ask = params.get("ask");
    return ask ? { text: ask, id: Date.now() } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (run) send(run.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  function send(text: string) {
    const t = text.trim();
    if (!t || thinking) return;
    const userMsg: Message = { id: msgSeq++, role: "user", text: t };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setThinking(true);
    const t0 = performance.now();
    window.setTimeout(() => {
      const response = analyze(t);
      const elapsed = performance.now() - t0;
      const minDelay = Math.max(0, 620 - elapsed);
      window.setTimeout(() => {
        setMessages((m) => [...m, { id: msgSeq++, role: "analyst", response }]);
        setThinking(false);
      }, minDelay);
    }, 60);
  }

  return (
    <div className="grid h-full grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Conversation */}
      <Card className="flex min-h-[70vh] flex-col xl:col-span-8 xl:min-h-0">
        <div className="flex items-center justify-between border-b border-edge px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-signal/30 bg-signal/10 text-signal">
              <BrainCircuit className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-[13px] font-semibold text-ink">SENTINEL Security Analyst</p>
              <p className="text-[10.5px] text-ink-3">Grounded in live intelligence · answers cite real entities</p>
            </div>
          </div>
          <Badge tone="ok"><span className="mr-1 h-1.5 w-1.5 rounded-full bg-ok" /> live data</Badge>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto thin-scroll px-5 py-5">
          {messages.length === 0 && !thinking ? (
            <Welcome onAsk={send} />
          ) : (
            messages.map((m) =>
              m.role === "user" ? (
                <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md border border-signal/25 bg-signal/10 px-4 py-2.5 text-[13px] text-ink">
                    {m.text}
                  </div>
                </motion.div>
              ) : m.response ? (
                <AnalystMessage
                  key={m.id}
                  msg={m}
                  showReasoning={!!showReasoning[m.id]}
                  onToggleReasoning={() => setShowReasoning((s) => ({ ...s, [m.id]: !s[m.id] }))}
                  onNavigate={navigate}
                />
              ) : null,
            )
          )}
          {thinking ? (
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-signal/30 bg-signal/10 text-signal">
                <BrainCircuit className="h-4 w-4" />
              </span>
              <div className="flex items-center gap-1.5 rounded-full border border-edge bg-surface-2 px-4 py-2.5">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="h-1.5 w-1.5 rounded-full bg-signal"
                    animate={{ opacity: [0.25, 1, 0.25] }}
                    transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18 }}
                  />
                ))}
                <span className="ml-2 font-mono text-[10.5px] text-ink-3">correlating telemetry…</span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-edge p-4">
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {SUGGESTIONS.slice(0, 4).map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="inline-flex items-center gap-1.5 rounded-full border border-edge-strong bg-surface-2 px-3 py-1.5 text-[11px] text-ink-2 transition-colors hover:border-signal/40 hover:text-signal"
              >
                <Sparkles className="h-3 w-3" /> {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-end gap-2"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={2}
              placeholder="Ask about posture, risk, incidents, assets, findings…"
              className="min-h-[52px] flex-1 resize-none rounded-xl border border-edge-strong bg-surface-2 px-3.5 py-2.5 text-[13px] text-ink placeholder:text-ink-3 transition-colors focus:border-signal/50 focus:outline-none"
            />
            <Button type="submit" variant="primary" disabled={!input.trim() || thinking} className="h-[52px]">
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <p className="mt-2 font-mono text-[9.5px] text-ink-3">
            The analyst answers from the live SENTINEL data graph — posture, findings, incidents, detections and threat intel. It does not invent entities.
          </p>
        </div>
      </Card>

      {/* Context panel */}
      <div className="hidden space-y-4 xl:col-span-4 xl:block">
        <Card>
          <CardHeader title="Live context" subtitle="What the analyst sees" />
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-edge bg-surface-2/50 px-3 py-2.5">
              <span className="text-xs text-ink-2">Risk score</span>
              <span className="font-mono text-lg font-semibold tabular" style={{ color: riskColor(health.risk) }}>{health.risk}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Posture", value: health.score, color: "#4ed694" },
                { label: "Critical findings", value: health.criticalOpen, color: "#ff5266" },
                { label: "Active incidents", value: health.activeIncidents, color: "#ff9f43" },
                { label: "KEV unpatched", value: health.kevOpen, color: "#ffcd5c" },
              ].map((m) => (
                <div key={m.label} className="rounded-lg border border-edge bg-surface-2/50 px-3 py-2">
                  <p className="font-mono text-base font-semibold tabular" style={{ color: m.color }}>{m.value}</p>
                  <p className="text-[9.5px] uppercase tracking-wider text-ink-3">{m.label}</p>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-edge bg-surface-2/40 px-3 py-2.5">
              <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                <Lightbulb className="h-3 w-3" /> Focus
              </p>
              <p className="text-xs leading-relaxed text-ink-2">
                The active MOVEit incident ({store.incidents.find((i) => i.id === "INC-2026-014")?.status}) plus {health.kevOpen} unpatched KEV items are the dominant risk drivers right now.
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Suggested questions" />
          <CardBody className="space-y-1">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="group flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-ink-2 transition-colors hover:bg-signal/8 hover:text-signal"
              >
                <ArrowRight className="h-3 w-3 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-signal" />
                {s}
              </button>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Capabilities" />
          <CardBody className="space-y-2 text-xs text-ink-2">
            {[
              "Prioritize remediation across the finding backlog",
              "Explain incidents with kill chains and evidence",
              "Decompose risk changes into their drivers",
              "Assess attack paths to crown jewels",
              "Profile threat actors and correlate activity",
            ].map((c) => (
              <p key={c} className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-signal" /> {c}</p>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Welcome({ onAsk }: { onAsk: (t: string) => void }) {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-signal/25 bg-signal/8 text-signal">
        <BrainCircuit className="h-7 w-7" />
      </span>
      <h2 className="text-lg font-bold tracking-tight text-ink">Ask the analyst</h2>
      <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-ink-2">
        The analyst answers from live SENTINEL data — posture, risk drivers, findings, incidents, detections and threat actors — and cites the exact entities behind every conclusion.
      </p>
      <div className="mt-5 grid w-full max-w-md grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTIONS.slice(0, 4).map((s) => (
          <button
            key={s}
            onClick={() => onAsk(s)}
            className="rounded-xl border border-edge bg-surface-2/60 px-3.5 py-3 text-left text-xs text-ink-2 transition-colors hover:border-signal/40 hover:bg-signal/5 hover:text-ink"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function AnalystMessage({
  msg,
  showReasoning,
  onToggleReasoning,
  onNavigate,
}: {
  msg: Message;
  showReasoning: boolean;
  onToggleReasoning: () => void;
  onNavigate: ReturnType<typeof useNavigate>;
}) {
  const r = msg.response!;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-signal/30 bg-signal/10 text-signal">
          <BrainCircuit className="h-4 w-4" />
        </span>
        <span className="text-xs font-semibold text-ink">SENTINEL Security Analyst</span>
        <Badge tone={r.confidence === "high" ? "ok" : r.confidence === "medium" ? "warn" : "neutral"}>
          {r.confidence} confidence
        </Badge>
        <span className="ml-auto font-mono text-[9.5px] text-ink-3">{r.sources.join(" · ")}</span>
      </div>

      <div className="space-y-2.5 rounded-2xl rounded-tl-md border border-edge bg-surface-2/30 p-4">
        {r.summary.map((p, i) => (
          <p key={i} className="text-[13px] leading-relaxed text-ink-2">{p}</p>
        ))}

        {r.evidence.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {r.evidence.map((e, i) => (
              <EvidenceCard key={i} item={e} onNavigate={onNavigate} />
            ))}
          </div>
        ) : null}

        {r.actions.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {r.actions.map((a, i) => (
              <Button key={i} size="sm" variant={i === 0 ? "primary" : "secondary"} onClick={() => onNavigate(a.to)}>
                {a.label} <ArrowRight className="h-3 w-3" />
              </Button>
            ))}
          </div>
        ) : null}

        <button onClick={onToggleReasoning} className="mt-2 flex items-center gap-1 font-mono text-[10.5px] text-ink-3 transition-colors hover:text-ink-2">
          <ChevronDown className={cn("h-3 w-3 transition-transform", showReasoning && "rotate-180")} />
          reasoning
        </button>
        <AnimatePresence initial={false}>
          {showReasoning ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <ul className="space-y-1.5 rounded-lg border border-edge bg-base/60 px-3.5 py-3">
                {r.reasoning.map((s, i) => (
                  <li key={i} className="flex gap-2 text-[11.5px] leading-relaxed text-ink-3">
                    <span className="font-mono text-signal">{i + 1}.</span>
                    {s}
                  </li>
                ))}
              </ul>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function EvidenceCard({ item, onNavigate }: { item: EvidenceItem; onNavigate: ReturnType<typeof useNavigate> }) {
  const Icon = EVIDENCE_ICON[item.kind] ?? Database;
  const inner = (
    <div className="group flex items-center gap-2.5 rounded-lg border border-edge bg-base/50 px-3 py-2.5 transition-colors hover:border-edge-strong">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-2" style={{ color: item.color ?? "rgb(var(--c-signal))" }}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-ink group-hover:text-signal">{item.label}</p>
        <p className="truncate text-[10px] text-ink-3">{item.detail}</p>
      </div>
      {item.value ? (
        <span className="shrink-0 font-mono text-xs font-semibold tabular" style={{ color: item.color ?? "rgb(var(--c-signal))" }}>
          {item.value}
        </span>
      ) : null}
    </div>
  );
  if (item.to) {
    return (
      <button onClick={() => onNavigate(item.to!)} className="text-left">
        {inner}
      </button>
    );
  }
  return inner;
}
