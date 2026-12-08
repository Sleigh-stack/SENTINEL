import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, Server, Shield, Database, Cloud } from "lucide-react";
import type { AttackPath } from "@/types";
import { severityHex, severityMeta } from "@/lib/meta";
import { cn } from "@/lib/utils";

const KIND_X: Record<string, number> = { internet: 52, entry: 222, internal: 400, identity: 582, crown: 748 };
const KIND_ICON: Record<string, typeof Globe> = { internet: Globe, entry: Server, internal: Server, identity: Shield, crown: Database };
const KIND_COLOR: Record<string, string> = { internet: "#94a0b4", entry: "#ff5266", internal: "#5ea9ff", identity: "#a18aff", crown: "#ffcd5c" };

export function NetworkGraph({ path, className }: { path: AttackPath; className?: string }) {
  const navigate = useNavigate();
  const [hoverNode, setHoverNode] = useState<string | null>(null);
  const [hoverEdge, setHoverEdge] = useState<string | null>(null);

  const W = 800;
  const H = 230;

  const nodes = useMemo(() => {
    const byKind = new Map<string, typeof path.nodes>();
    for (const n of path.nodes) {
      const arr = byKind.get(n.kind) ?? [];
      arr.push(n);
      byKind.set(n.kind, arr);
    }
    return path.nodes.map((n, i) => {
      const group = byKind.get(n.kind) ?? [];
      const idx = group.indexOf(n);
      const spread = group.length > 1 ? 64 : 0;
      const y = H / 2 + (idx - (group.length - 1) / 2) * spread;
      return { node: n, x: KIND_X[n.kind], y, i };
    });
  }, [path]);

  function edgePath(e: { from: string; to: string }) {
    const a = nodes.find((n) => n.node.id === e.from);
    const b = nodes.find((n) => n.node.id === e.to);
    if (!a || !b) return "";
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 - 14;
    return `M ${a.x + 34} ${a.y} Q ${mx} ${my}, ${b.x - 34} ${b.y}`;
  }

  return (
    <div className={cn("overflow-x-auto thin-scroll", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[640px] w-full">
        <defs>
          {["critical", "high", "medium", "low"].map((s) => (
            <linearGradient key={s} id={`edge-${s}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={severityHex(s as never)} stopOpacity="0.25" />
              <stop offset="100%" stopColor={severityHex(s as never)} />
            </linearGradient>
          ))}
        </defs>

        {path.edges.map((e, i) => {
          const key = `${e.from}-${e.to}`;
          const active = hoverNode === e.from || hoverNode === e.to || hoverEdge === key;
          const sev = e.severity ?? "high";
          const isCritical = sev === "critical";
          return (
            <g key={i} onMouseEnter={() => setHoverEdge(key)} onMouseLeave={() => setHoverEdge(null)}>
              <path d={edgePath(e)} fill="none" stroke={`url(#edge-${sev})`} strokeWidth={active ? 2.4 : 1.6} opacity={hoverNode && !active ? 0.25 : 0.9} />
              {isCritical && (
                <path d={edgePath(e)} fill="none" stroke={severityHex(sev)} strokeWidth="1.2" strokeDasharray="4 6" opacity={active ? 0.9 : 0.5} className="animate-[dashflow_1.2s_linear_infinite]" style={{ animation: "dashflow 1.4s linear infinite" }} />
              )}
            </g>
          );
        })}

        {/* Edge labels */}
        {path.edges.map((e, i) => {
          const a = nodes.find((n) => n.node.id === e.from);
          const b = nodes.find((n) => n.node.id === e.to);
          if (!a || !b) return null;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2 - 24;
          const active = hoverNode === e.from || hoverNode === e.to || hoverEdge === `${e.from}-${e.to}`;
          if (!active && !e.severity) return null;
          return (
            <g key={`lbl-${i}`} opacity={hoverNode && !active ? 0.3 : 0.92} pointerEvents="none">
              <rect x={mx - (e.label?.length ?? 4) * 3 - 5} y={my - 9} width={(e.label?.length ?? 8) * 6 + 10} height={15} rx={7.5} fill="rgb(var(--c-elevated))" stroke={active ? severityHex(e.severity ?? "high") : "rgb(var(--c-edge-strong))"} strokeWidth="0.8" />
              <text x={mx} y={my + 2} textAnchor="middle" className={active ? "fill-ink" : "fill-ink-2"} fontSize="8.5" fontFamily="JetBrains Mono Variable, monospace">
                {e.label}
              </text>
            </g>
          );
        })}

        {nodes.map(({ node, x, y }) => {
          const Icon = KIND_ICON[node.kind];
          const color = KIND_COLOR[node.kind];
          const active = hoverNode === node.id;
          const w = node.kind === "entry" ? 92 : node.kind === "crown" ? 96 : 80;
          const vuln = node.vulnId;
          return (
            <g key={node.id} onMouseEnter={() => setHoverNode(node.id)} onMouseLeave={() => setHoverNode(null)}>
              {hoverNode && hoverNode !== node.id ? (
                <line x1={x} y1={y} x2={x} y2={y} stroke="transparent" />
              ) : null}
              <g
                className="cursor-pointer"
                onClick={() => {
                  if (node.assetId) navigate(`/assets/${node.assetId}`);
                  else if (node.vulnId) navigate(`/vulnerabilities?q=${node.vulnId}`);
                }}
              >
                <rect
                  x={x - w / 2}
                  y={y - 22}
                  width={w}
                  height={44}
                  rx="9"
                  fill="rgb(var(--c-surface-2))"
                  stroke={active ? color : "rgb(var(--c-edge-strong))"}
                  strokeWidth={active ? 1.6 : 1}
                  style={active ? { filter: `drop-shadow(0 0 10px ${color}55)` } : undefined}
                />
                <circle cx={x - w / 2 + 14} cy={y} r="9" fill={`${color}22`} stroke={`${color}88`} strokeWidth="1">
                  <animate attributeName="r" values={active ? "10;12;10" : "9"} dur="2s" repeatCount="indefinite" />
                </circle>
                <Icon x={x - w / 2 + 9.5} y={y - 5.5} width={9} height={9} color={color} />
                <text x={x - w / 2 + 28} y={y - 2} className="fill-ink" fontSize="10.5" fontWeight="600" fontFamily="Inter Variable, sans-serif">
                  {node.label}
                </text>
                <text x={x - w / 2 + 28} y={y + 11} className="fill-ink-3" fontSize="8.5" fontFamily="JetBrains Mono Variable, monospace">
                  {node.kind === "crown" ? "crown jewel" : node.assetId?.toUpperCase() ?? node.kind}
                </text>
              </g>
              {vuln ? (
                <g>
                  <rect x={x - w / 2} y={y + 26} width={w} height={15} rx="5" fill="#ff526622" stroke="#ff526655" strokeWidth="0.8" />
                  <text x={x} y={y + 36.5} textAnchor="middle" className="fill-[#ff8f9c]" fontSize="8.5" fontFamily="JetBrains Mono Variable, monospace">
                    {vuln} · KEV
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}
      </svg>
      <style>{`@keyframes dashflow { to { stroke-dashoffset: -20; } }`}</style>
    </div>
  );
}
