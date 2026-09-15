import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "rgb(var(--c-base) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        "surface-2": "rgb(var(--c-surface-2) / <alpha-value>)",
        elevated: "rgb(var(--c-elevated) / <alpha-value>)",
        edge: "rgb(var(--c-edge) / <alpha-value>)",
        "edge-strong": "rgb(var(--c-edge-strong) / <alpha-value>)",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        "ink-2": "rgb(var(--c-ink-2) / <alpha-value>)",
        "ink-3": "rgb(var(--c-ink-3) / <alpha-value>)",
        signal: "rgb(var(--c-signal) / <alpha-value>)",
        "signal-dim": "rgb(var(--c-signal-dim) / <alpha-value>)",
        critical: "rgb(var(--c-critical) / <alpha-value>)",
        high: "rgb(var(--c-high) / <alpha-value>)",
        medium: "rgb(var(--c-medium) / <alpha-value>)",
        low: "rgb(var(--c-low) / <alpha-value>)",
        ok: "rgb(var(--c-ok) / <alpha-value>)",
        warn: "rgb(var(--c-warn) / <alpha-value>)",
        violet: "rgb(var(--c-violet) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono Variable", "JetBrains Mono", "SFMono-Regular", "Consolas", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.01em" }],
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,0.35), 0 8px 24px -12px rgba(0,0,0,0.5)",
        float: "0 4px 12px rgba(0,0,0,0.4), 0 24px 64px -16px rgba(0,0,0,0.65)",
        glow: "0 0 0 1px rgb(var(--c-signal) / 0.35), 0 0 24px -6px rgb(var(--c-signal) / 0.45)",
        "glow-critical": "0 0 0 1px rgb(var(--c-critical) / 0.35), 0 0 24px -6px rgb(var(--c-critical) / 0.4)",
      },
      animation: {
        "pulse-dot": "pulse-dot 2.4s cubic-bezier(0.4,0,0.6,1) infinite",
        "scan-line": "scan-line 3.2s linear infinite",
        "fade-in": "fade-in 0.25s ease-out both",
        "rise-in": "rise-in 0.35s cubic-bezier(0.16,1,0.3,1) both",
        "shimmer": "shimmer 1.8s linear infinite",
      },
      keyframes: {
        "pulse-dot": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
        "scan-line": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "rise-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
} satisfies Config;
