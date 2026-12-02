import { describe, expect, it, beforeEach } from "vitest";
import { ereignisVerarbeiten } from "@/lib/zahlung/webhook";

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Sehr kleine Nachbildung des Supabase-Clients für Zustandsübergänge. */
function fakeDb() {
  const tabellen: Record<string, any[]> = { abos: [], rechnungen: [], foto_guthaben: [] };
  const sb: any = {
    tabellen,
    from(name: string) {
      const filter: [string, any][] = [];
      let ord: string | null = null;
      const zeilen = () => tabellen[name].filter((z) => filter.every(([k, v]) => z[k] === v));
      const q: any = {
        select: () => q,
        eq: (k: string, v: any) => (filter.push([k, v]), q),
        order: (k: string) => ((ord = k), q),
        limit: () => q,
        maybeSingle: async () => ({ data: (ord ? [...zeilen()].sort((a, b) => String(b[ord!]).localeCompare(String(a[ord!]))) : zeilen())[0] ?? null }),
        insert: async (z: any) => (tabellen[name].push({ ...z }), { error: null }),
        upsert: async (z: any, o?: { onConflict?: string }) => {
          const key = o?.onConflict ?? "nutzer_id";
          const i = tabellen[name].findIndex((x) => x[key] === z[key]);
          if (i >= 0) tabellen[name][i] = { ...tabellen[name][i], ...z };
          else tabellen[name].push({ ...z });
          return { error: null };
        },
        update: (w: any) => {
          const u: any = {
            eq: async (k: string, v: any) => {
              tabellen[name].filter((z) => z[k] === v).forEach((z) => Object.assign(z, w));
              return { error: null };
            },
          };
          return u;
        },
      };
      return q;
    },
  };
  return sb;
}

const nutzer = "00000000-0000-0000-0000-000000000001";

describe("Webhook-Verarbeitung", () => {
  beforeEach(() => {
    process.env.LEMONSQUEEZY_VARIANT_MONATLICH = "111";
    process.env.LEMONSQUEEZY_VARIANT_3MONATE = "222";
    process.env.LEMONSQUEEZY_VARIANT_FOTOSET = "333";
  });

  it("Monatsabo: angelegt → gekündigt → abgelaufen", async () => {
    const sb = fakeDb();
    const sub = (status: string, extra: any = {}) => ({
      meta: { event_name: `subscription_${status}`, custom_data: { nutzer_id: nutzer } },
      data: { type: "subscriptions", id: "sub_1", attributes: { status, renews_at: "2027-01-02T00:00:00Z", customer_id: 5, ...extra } },
    });
    expect(await ereignisVerarbeiten(sb, sub("active"))).toBe("abo_aktiv");
    expect(sb.tabellen.abos[0]).toMatchObject({ status: "aktiv", plan: "monatlich", verlaengert_am: "2027-01-02T00:00:00Z" });
    await ereignisVerarbeiten(sb, sub("cancelled", { ends_at: "2027-01-02T00:00:00Z" }));
    expect(sb.tabellen.abos).toHaveLength(1);
    expect(sb.tabellen.abos[0]).toMatchObject({ status: "gekuendigt", zugang_bis: "2027-01-02T00:00:00Z", verlaengert_am: null });
    // Folge-Ereignis ohne custom_data findet den Nutzer über die Abo-ID
    const ohne = sub("expired", { ends_at: "2027-01-02T00:00:00Z" });
    delete (ohne.meta as any).custom_data;
    await ereignisVerarbeiten(sb, ohne);
    expect(sb.tabellen.abos[0].status).toBe("abgelaufen");
  });

  it("3 Monate: bezahlte Bestellung schaltet frei, ohne Verlängerung", async () => {
    const sb = fakeDb();
    await ereignisVerarbeiten(sb, {
      meta: { event_name: "order_created", custom_data: { nutzer_id: nutzer } },
      data: { type: "orders", id: "o1", attributes: { status: "paid", total: 1499, currency: "EUR", first_order_item: { variant_id: 222 }, urls: { receipt: "https://x" } } },
    });
    expect(sb.tabellen.abos[0]).toMatchObject({ plan: "drei_monate", status: "aktiv", verlaengert_am: null, ls_order_id: "o1" });
    expect(new Date(sb.tabellen.abos[0].zugang_bis).getTime()).toBeGreaterThan(Date.now() + 80 * 24 * 3600 * 1000);
    expect(sb.tabellen.rechnungen[0]).toMatchObject({ betrag_cent: 1499, beschreibung: "3 Monate Zugang" });
  });

  it("Fotoset: Guthaben +1, Erstattung −1", async () => {
    const sb = fakeDb();
    const order = (event: string) => ({
      meta: { event_name: event, custom_data: { nutzer_id: nutzer } },
      data: { type: "orders", id: "o2", attributes: { status: "paid", total: 499, first_order_item: { variant_id: 333 } } },
    });
    await ereignisVerarbeiten(sb, order("order_created"));
    expect(sb.tabellen.foto_guthaben[0].zusatz_sets).toBe(1);
    await ereignisVerarbeiten(sb, order("order_refunded"));
    expect(sb.tabellen.foto_guthaben[0].zusatz_sets).toBe(0);
  });

  it("ohne Nutzer wird nichts gespeichert", async () => {
    const sb = fakeDb();
    const r = await ereignisVerarbeiten(sb, { meta: { event_name: "order_created" }, data: { type: "orders", id: "o3", attributes: { status: "paid" } } });
    expect(r).toBe("ohne_nutzer");
    expect(sb.tabellen.rechnungen).toHaveLength(0);
  });
});
