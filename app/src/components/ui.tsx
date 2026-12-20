import React from 'react';

export const COUNTRY: Record<string, string> = { NGA: 'Nigeria', DZA: 'Algeria', EGY: 'Egypt', GHA: 'Ghana', KEN: 'Kenya', MAR: 'Morocco', RWA: 'Rwanda', ZAF: 'South Africa' };
export const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
export const fmt = (v: number | null | undefined, d = 1) => (v == null || Number.isNaN(v) ? '–' : v.toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: d }));

export function Figure({ title, sub, caption, children }: { title: string; sub?: string; caption?: React.ReactNode; children: React.ReactNode }) {
  return (
    <figure>
      <p className="fig-title">{title}</p>
      {sub && <p className="fig-sub">{sub}</p>}
      {children}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dash?: boolean }[] }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label}><span className="sw" style={{ background: i.dash ? 'transparent' : i.color, border: i.dash ? `2px dashed ${i.color}` : undefined }} />{i.label}</span>
      ))}
    </div>
  );
}

/** Shared tooltip: label + one row per series, values formatted by `f`. */
export function Tip({ active, payload, label, f, unit = '' }: any) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p: any) => p.value != null && !String(p.dataKey).startsWith('band'));
  return (
    <div className="tt">
      <b>{label}</b>
      {rows.map((p: any) => (
        <div className="row" key={p.dataKey}><span><span className="sw" style={{ background: p.color || p.stroke }} />{p.name}</span><span className="num">{f ? f(p.value) : fmt(p.value)}{unit}</span></div>
      ))}
    </div>
  );
}
