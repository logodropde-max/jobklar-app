import { Fragment, type ReactNode } from "react";
import Link from "next/link";

/**
 * Setzt in einen Text aus src/i18n echte Links ein.
 * Beispiel: text = "Mehr in der {datenschutz}.", links = { datenschutz: { href: "/datenschutz", text: "Datenschutzerklärung" } }
 */
export function TextMitLinks({
  text,
  links,
  linkKlasse = "font-semibold text-haupt underline underline-offset-2 hover:no-underline",
}: {
  text: string;
  links: Record<string, { href: string; text: string }>;
  linkKlasse?: string;
}): ReactNode {
  const teile = text.split(/\{(\w+)\}/g);
  return (
    <>
      {teile.map((teil, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{teil}</Fragment>;
        const link = links[teil];
        if (!link) return <Fragment key={i}>{`{${teil}}`}</Fragment>;
        return (
          <Link key={i} href={link.href} className={linkKlasse}>
            {link.text}
          </Link>
        );
      })}
    </>
  );
}
