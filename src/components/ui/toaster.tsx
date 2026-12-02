"use client";

/**
 * Zentrale Meldungen für die ganze App (Ark UI Toast, MIT-Lizenz).
 * Vorlage: 21st.dev „Toast“ (Ark UI), angepasst an Farben und Texte des Projekts.
 *
 * Nutzung:
 *   melde.erfolg("Gespeichert");
 *   const id = melde.laden("PDF wird erstellt …");
 *   melde.fertig(id, "PDF fertig");   // oder melde.fehlgeschlagen(id, "…")
 */
import { Toast, Toaster, createToaster } from "@ark-ui/react/toast";
import { Portal } from "@ark-ui/react/portal";
import { Check, CircleAlert, Info, Loader2, X } from "lucide-react";
import { texte } from "@/i18n";

const toaster = createToaster({ placement: "bottom", gap: 12, overlap: false, max: 4, duration: 5000 });

type Art = "success" | "error" | "info" | "loading";

function neu(type: Art, title: string, description?: string, duration?: number): string {
  return toaster.create({ type, title, description, duration: duration ?? (type === "loading" ? Infinity : type === "error" ? 8000 : 5000) }) as string;
}

export const melde = {
  erfolg: (titel: string, text?: string) => neu("success", titel, text),
  fehler: (titel: string, text?: string) => neu("error", titel, text),
  info: (titel: string, text?: string) => neu("info", titel, text),
  /** Bleibt stehen, bis `fertig`, `fehlgeschlagen` oder `weg` aufgerufen wird. */
  laden: (titel: string, text?: string) => neu("loading", titel, text),
  fertig: (id: string, titel: string, text?: string) => {
    toaster.update(id, { type: "success", title: titel, description: text, duration: 5000 });
  },
  fehlgeschlagen: (id: string, titel: string, text?: string) => {
    toaster.update(id, { type: "error", title: titel, description: text, duration: 8000 });
  },
  weg: (id: string) => toaster.dismiss(id),
};

/** Einmal im Layout einbinden. Am Handy unten mittig, am Desktop unten rechts. */
export function Meldungen() {
  const schliessen = texte().allgemein.schliessen;
  return (
    <Portal>
      <Toaster toaster={toaster} className="sm:!items-end">
        {(toast) => (
          <Toast.Root
            className={`relative z-(--z-index) h-(--height) w-[min(24rem,calc(100vw-2rem))] translate-x-(--x) translate-y-(--y) scale-(--scale) rounded-lg border bg-flaeche p-4 pr-12 opacity-(--opacity) shadow-lg transition-all duration-300 will-change-transform ${
              toast.type === "error" ? "border-fehler/40" : "border-linie"
            }`}
          >
            <div className="flex items-start gap-3">
              {toast.type === "loading" && <Loader2 aria-hidden className="mt-0.5 size-5 shrink-0 animate-spin text-haupt" />}
              {toast.type === "success" && (
                <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-haupt text-white">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
              )}
              {toast.type === "error" && <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-fehler" />}
              {toast.type === "info" && <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-haupt" />}
              <div className="min-w-0 flex-1">
                <Toast.Title className={`text-[15px] font-bold leading-snug ${toast.type === "error" ? "text-fehler" : "text-text"}`}>{toast.title}</Toast.Title>
                {toast.description && <Toast.Description className="mt-1 text-sm leading-snug text-leise">{toast.description}</Toast.Description>}
                {toast.type === "loading" && (
                  <div aria-hidden className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-linie">
                    <div className="h-full w-3/5 animate-pulse rounded-full bg-haupt" />
                  </div>
                )}
              </div>
            </div>
            <Toast.CloseTrigger
              aria-label={schliessen}
              className="absolute top-1 right-1 grid size-11 place-items-center rounded-full text-leise transition-colors hover:bg-grund hover:text-text"
            >
              <X aria-hidden className="size-4" />
            </Toast.CloseTrigger>
          </Toast.Root>
        )}
      </Toaster>
    </Portal>
  );
}
