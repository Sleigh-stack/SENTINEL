import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BrainCircuit, CornerDownLeft, Crosshair, FileSearch, Radar, Search, Server, ShieldAlert, Siren } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import { useUiStore } from "@/store/useUiStore";
import { NAV_ITEMS, QUICK_ACTIONS } from "./nav";
import { severityMeta } from "@/lib/meta";
import { cn } from "@/lib/utils";

interface Result {
  id: string;
  group: string;
  icon: typeof Search;
  title: string;
  sub: string;
  to: string;
  tone?: string;
}

export function CommandPalette() {
  const open = useUiStore((s) => s.paletteOpen);
  const setOpen = useUiStore((s) => s.setPaletteOpen);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const assets = useSentinelStore((s) => s.assets);
  const vulns = useSentinelStore((s) => s.vulnerabilities);
  const incidents = useSentinelStore((s) => s.incidents);
  const detections = useSentinelStore((s) => s.detections);
  const actors = useSentinelStore((s) => s.actors);

  const results = useMemo<Result[]>(() => {
    const ql = q.trim().toLowerCase();
    const out: Result[] = [];
    if (!ql) {
      for (const item of NAV_ITEMS) {
        out.push({ id: `nav-${item.to}`, group: "Navigate", icon: item.icon, title: item.label, sub: "Go to section", to: item.to });
      }
      for (const a of QUICK_ACTIONS) {
        if (a.to) out.push({ id: `qa-${a.label}`, group: "Actions", icon: ArrowRight, title: a.label, sub: a.hint, to: a.to });
      }
    } else {
      for (const a of assets.filter((x) => `${x.name} ${x.hostname} ${x.ip} ${x.tags.join(" ")}`.toLowerCase().includes(ql)).slice(0, 4)) {
        out.push({ id: a.id, group: "Assets", icon: Server, title: a.name, sub: `${a.hostname} · ${a.ip} · ${a.category}`, to: `/assets/${a.id}` });
      }
      for (const v of vulns.filter((x) => `${x.cveId} ${x.title} ${x.id}`.toLowerCase().includes(ql)).slice(0, 4)) {
        out.push({ id: v.id, group: "Vulnerabilities", icon: ShieldAlert, title: `${v.cveId} — ${v.title}`, sub: `${v.id} · ${severityMeta(v.severity).label} · CVSS ${v.cvss}`, to: `/vulnerabilities/${v.id}`, tone: severityMeta(v.severity).hex });
      }
      for (const i of incidents.filter((x) => `${x.id} ${x.title}`.toLowerCase().includes(ql)).slice(0, 4)) {
        out.push({ id: i.id, group: "Incidents", icon: Siren, title: i.title, sub: `${i.id} · ${i.status}`, to: `/incidents/${i.id}`, tone: severityMeta(i.severity).hex });
      }
      for (const d of detections.filter((x) => `${x.id} ${x.title}`.toLowerCase().includes(ql)).slice(0, 4)) {
        out.push({ id: d.id, group: "Detections", icon: Radar, title: d.title, sub: `${d.id} · ${d.source}`, to: `/detections/${d.id}`, tone: severityMeta(d.severity).hex });
      }
      for (const a of actors.filter((x) => `${x.name} ${x.aliases.join(" ")}`.toLowerCase().includes(ql)).slice(0, 3)) {
        out.push({ id: a.id, group: "Threat Actors", icon: Crosshair, title: a.name, sub: `${a.motivation} · ${a.origin}`, to: `/threats/${a.id}` });
      }
      if (!out.length) {
        out.push({ id: "none", group: "", icon: FileSearch, title: "No results", sub: "Try an asset, CVE, incident or detection", to: "" });
      }
    }
    return out;
  }, [q, assets, vulns, incidents, detections, actors]);

  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  function choose(r: Result) {
    if (!r.to) return;
    setOpen(false);
    navigate(r.to);
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-black/60 px-4 pt-[14vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[600px] overflow-hidden rounded-2xl border border-edge-strong bg-surface shadow-float"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === "Enter") { const r = results[sel]; if (r) choose(r); }
            }}
          >
            <div className="flex items-center gap-2.5 border-b border-edge px-4">
              <Search className="h-4 w-4 text-ink-3" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => { setQ(e.target.value); setSel(0); }}
                placeholder="Search assets, CVEs, incidents, detections…"
                className="h-12 w-full bg-transparent text-sm text-ink placeholder:text-ink-3 focus:outline-none"
              />
              <kbd className="rounded border border-edge-strong bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-ink-3">esc</kbd>
            </div>
            <div className="max-h-[46vh] overflow-y-auto thin-scroll p-2">
              {results.map((r, i) => (
                <button
                  key={r.id}
                  onClick={() => choose(r)}
                  onMouseEnter={() => setSel(i)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left",
                    sel === i ? "bg-signal/10" : "",
                  )}
                >
                  <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md border", sel === i ? "border-signal/40 bg-signal/15 text-signal" : "border-edge bg-surface-2 text-ink-3")}>
                    <r.icon className="h-3.5 w-3.5" style={r.tone ? { color: r.tone } : undefined} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[13px]", sel === i ? "text-ink" : "text-ink-2")}>{r.title}</span>
                    {r.sub ? <span className="block truncate font-mono text-[10px] text-ink-3">{r.sub}</span> : null}
                  </span>
                  {r.group ? <span className="shrink-0 text-[10px] uppercase tracking-wider text-ink-3">{r.group}</span> : null}
                  {sel === i && r.to ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-signal" /> : null}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 border-t border-edge px-4 py-2 text-[10px] text-ink-3">
              <span className="flex items-center gap-1"><CornerDownLeft className="h-3 w-3" /> select</span>
              <span>↑↓ navigate</span>
              <span className="ml-auto flex items-center gap-1"><BrainCircuit className="h-3 w-3" /> SENTINEL command core</span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
