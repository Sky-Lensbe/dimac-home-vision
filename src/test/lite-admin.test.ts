import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      getSession: async () => ({ data: { session: null }, error: null }),
    },
  },
}));

describe("Lite admin dashboard", () => {
  let admin: HTMLElement & {
    session: object;
    isAdmin: boolean;
    loading: boolean;
    leads: object[];
    openLead: string | null;
    requestRender: () => void;
    rendered: Promise<unknown>;
  };

  beforeAll(async () => {
    vi.stubGlobal("CSSStyleSheet", class {
      replaceSync() {}
      async replace() { return this; }
    });
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, text: async () => "" })));
    document.head.innerHTML = '<style id="dimac-shared-styles">:host { display: block; }</style>';
    const { loadRouteStyles } = await import("@/lite/shared");
    await loadRouteStyles("admin");
    await import("@/lite/elements/admin");
    admin = document.createElement("dimac-admin") as typeof admin;
    document.body.append(admin);
    await admin.rendered;
    await new Promise((resolve) => setTimeout(resolve, 0));
    admin.session = { user: { id: "local-test" } };
    admin.isAdmin = true;
    admin.loading = false;
    admin.leads = [
      { id: "one", first_name: "Test", last_name: "Voorbeeld", municipality: "Diest", email: "test@example.invalid", status: "nieuw", created_at: "2026-01-01", marketing_consent: false, quickscan_reports: [] },
      { id: "two", first_name: "Ander", last_name: "Voorbeeld", municipality: "Paal", email: "other@example.invalid", status: "nieuw", created_at: "2026-01-01", marketing_consent: false, quickscan_reports: [] },
    ];
    admin.requestRender();
    await admin.rendered;
  });

  afterAll(() => {
    admin.remove();
    vi.unstubAllGlobals();
    document.head.innerHTML = "";
  });

  it("filters while typing and uses the same status labels in the detail panel", async () => {
    const search = admin.shadowRoot!.querySelector<HTMLInputElement>('input[aria-label^="Zoeken"]')!;
    search.value = "Diest";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await admin.rendered;
    expect(admin.shadowRoot!.textContent).toContain("1 van 2 Quickscan-aanvragen");

    admin.openLead = "one";
    admin.requestRender();
    await admin.rendered;
    const options = admin.shadowRoot!.querySelectorAll<HTMLOptionElement>('[role="dialog"] select option');
    expect(options[1].textContent).toBe("Te beoordelen");
    expect(options[2].disabled).toBe(true);
  });
});
