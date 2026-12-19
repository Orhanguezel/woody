"use client";

import * as React from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { toast } from "sonner";

import { useAuthAdminGoogleConfigQuery, useAuthAdminGoogleMutation } from "@/integrations/hooks";

type GsiCredential = { credential?: string };
type Gsi = {
  accounts: {
    id: {
      initialize: (cfg: { client_id: string; callback: (r: GsiCredential) => void; ux_mode?: "popup" }) => void;
      renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
    };
  };
};

const GSI_SRC = "https://accounts.google.com/gsi/client";

function loadGsi(): Promise<Gsi> {
  const w = window as unknown as { google?: Gsi };
  if (w.google?.accounts?.id) return Promise.resolve(w.google);
  return new Promise((resolve, reject) => {
    let s = document.querySelector<HTMLScriptElement>(`script[src^="${GSI_SRC}"]`);
    if (!s) {
      s = document.createElement("script");
      // Buton dili tarayicinin degil panelin dili olsun.
      s.src = `${GSI_SRC}?hl=${encodeURIComponent(document.documentElement.lang || "tr")}`;
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", () => (w.google ? resolve(w.google) : reject(new Error("gsi_missing"))));
    s.addEventListener("error", () => reject(new Error("gsi_load_failed")));
  });
}

const ERRORS: Record<string, string> = {
  admin_google_not_allowed: "Bu Google hesabının admin paneline erişimi yok.",
  invalid_google_token: "Google kimliği doğrulanamadı, tekrar deneyin.",
  admin_google_login_disabled: "Google ile admin girişi kapalı.",
};

function errorCode(err: unknown): string {
  const e = err as { data?: { error?: { message?: string } } };
  return e?.data?.error?.message ?? "";
}

function safeNext(next: string | null | undefined): string {
  const v = String(next ?? "").trim();
  return v.startsWith("/") && !v.startsWith("//") ? v : "/admin";
}

/** Yalniz izin listesindeki admin Google hesaplari girebilir; liste backend'de (ADMIN_GOOGLE_EMAILS). */
export function GoogleAdminLogin() {
  const router = useRouter();
  const sp = useSearchParams();
  const { data: config } = useAuthAdminGoogleConfigQuery();
  const [login, state] = useAuthAdminGoogleMutation();
  const boxRef = React.useRef<HTMLDivElement>(null);
  const loginRef = React.useRef(login);
  loginRef.current = login;

  React.useEffect(() => {
    const clientId = config?.enabled ? config.client_id : null;
    const box = boxRef.current;
    if (!clientId || !box) return;
    let cancelled = false;
    loadGsi()
      .then((gsi) => {
        if (cancelled) return;
        gsi.accounts.id.initialize({
          client_id: clientId,
          ux_mode: "popup",
          callback: async ({ credential }) => {
            if (!credential) return;
            try {
              await loginRef.current({ id_token: credential }).unwrap();
              toast.success("Google ile giriş yapıldı.");
              router.replace(safeNext(sp?.get("next")));
              router.refresh();
            } catch (err) {
              toast.error(ERRORS[errorCode(err)] ?? "Google ile giriş başarısız.");
            }
          },
        });
        gsi.accounts.id.renderButton(box, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text: "signin_with",
          logo_alignment: "center",
          locale: document.documentElement.lang || "tr",
          width: Math.min(400, Math.floor(box.clientWidth)),
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [config, router, sp]);

  if (!config?.enabled) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-[#555] text-xs uppercase tracking-wider">
        <span className="h-px flex-1 bg-[#0b1f3a]/12" />
        veya
        <span className="h-px flex-1 bg-[#0b1f3a]/12" />
      </div>
      <div
        ref={boxRef}
        className={`flex min-h-10 w-full justify-center ${state.isLoading ? "pointer-events-none opacity-60" : ""}`}
        aria-busy={state.isLoading}
      />
    </div>
  );
}
