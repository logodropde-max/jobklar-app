"use client";
import type { ComponentProps } from "react";

const basis =
  "w-full rounded-xl border border-linie bg-flaeche px-4 text-[16px] text-text placeholder:text-leise/70 focus:border-haupt focus:outline-none";

export function Feld({ label, className = "", ...rest }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-semibold text-leise">{label}</span>
      <input className={`${basis} min-h-12`} {...rest} />
    </label>
  );
}

export function Textfeld({ label, className = "", ...rest }: ComponentProps<"textarea"> & { label: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-semibold text-leise">{label}</span>
      <textarea className={`${basis} py-3 leading-relaxed`} {...rest} />
    </label>
  );
}

export function Auswahl({ label, className = "", children, ...rest }: ComponentProps<"select"> & { label: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-semibold text-leise">{label}</span>
      <select className={`${basis} min-h-12`} {...rest}>
        {children}
      </select>
    </label>
  );
}
