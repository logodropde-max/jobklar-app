import { Check, X } from "lucide-react";
import { texte } from "@/i18n";
import { cn } from "@/lib/utils";
import { Karte } from "@/components/ui/Karte";

/** Einfache Skizze statt Fremdbildern: gutes und schlechtes Beispiel. */
function Skizze({ gut }: { gut: boolean }) {
  return (
    <svg viewBox="0 0 120 150" className="h-24 w-auto shrink-0 sm:h-28" aria-hidden>
      <rect x="2" y="2" width="116" height="146" rx="14" fill={gut ? "var(--haupt-hell)" : "#f3efe9"} stroke={gut ? "var(--haupt)" : "#c9c2b7"} strokeWidth="2" />
      <circle cx="60" cy="62" r="26" fill={gut ? "#e4c6a8" : "#7d6b5a"} />
      <path d="M22 148c4-28 20-40 38-40s34 12 38 40" fill={gut ? "#9fb6ae" : "#6b625a"} />
      {gut ? (
        <>
          <circle cx="51" cy="60" r="2.6" fill="#2b2622" />
          <circle cx="69" cy="60" r="2.6" fill="#2b2622" />
          <path d="M52 72q8 6 16 0" stroke="#2b2622" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="40" y="54" width="17" height="11" rx="4" fill="#1c1b19" />
          <rect x="63" y="54" width="17" height="11" rx="4" fill="#1c1b19" />
          <path d="M57 59h6" stroke="#1c1b19" strokeWidth="2" />
          <circle cx="98" cy="40" r="12" fill="#a79a8c" />
        </>
      )}
    </svg>
  );
}

export function FotoAnleitung() {
  const tx = texte().fotos.anleitung;
  return (
    <Karte>
      <h2 className="text-xl font-bold tracking-tight">{tx.titel}</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {[tx.gut, tx.schlecht].map((b, i) => {
          const gut = i === 0;
          const Zeichen = gut ? Check : X;
          return (
            <div key={b.titel} className={cn("flex gap-4 rounded-md border p-4", gut ? "border-haupt/20 bg-haupt-hell/50" : "border-linie bg-grund")}>
              <Skizze gut={gut} />
              <div className="min-w-0">
                <p className={cn("font-bold", gut ? "text-haupt-dunkel" : "text-fehler")}>{b.titel}</p>
                <ul className="mt-2 space-y-1.5 text-[15px] text-leise">
                  {b.punkte.map((p) => (
                    <li key={p} className="flex gap-2">
                      <Zeichen aria-hidden className={cn("mt-1 size-4 shrink-0", gut ? "text-haupt" : "text-fehler")} strokeWidth={2.5} />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </Karte>
  );
}
