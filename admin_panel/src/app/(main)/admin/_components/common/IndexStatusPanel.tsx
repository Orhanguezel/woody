"use client";

import * as React from "react";

import { ExternalLink, Globe, RefreshCcw, Search } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useGscEntityIndexQuery, useGscEntityInspectMutation, useGscStatusQuery } from "@/integrations/hooks";
import { GSC_CATEGORY_META, GSC_VERDICT_LABELS, type GscIndexItem } from "@/integrations/shared";
import { cn } from "@/lib/utils";

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("tr-TR", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

export function IndexStatusPanel({
  type,
  locale,
  slug,
  disabled,
}: {
  type: "blog" | "product";
  locale: string;
  slug: string;
  disabled?: boolean;
}) {
  const cleanSlug = slug.trim();
  const indexQuery = useGscEntityIndexQuery({ type, locale }, { skip: !cleanSlug });
  const statusQuery = useGscStatusQuery();
  const [inspect, inspectState] = useGscEntityInspectMutation();
  const [freshItem, setFreshItem] = React.useState<GscIndexItem | null>(null);

  const item = freshItem ?? indexQuery.data?.items?.[cleanSlug] ?? null;
  const category = item?.category ?? "unchecked";
  const meta = GSC_CATEGORY_META[category] ?? GSC_CATEGORY_META.unchecked;

  React.useEffect(() => {
    setFreshItem(null);
  }, [type, locale, cleanSlug]);

  async function requestInspection() {
    if (!cleanSlug) return;
    try {
      const result = await inspect({ type, locale, slug: cleanSlug }).unwrap();
      setFreshItem(result);
      toast.success("Google indeks durumu güncellendi");
    } catch (error) {
      const data = (error as { data?: { error?: { message?: string } } })?.data;
      const message = data?.error?.message || "";
      toast.error(
        /permission|forbidden|403|404/i.test(message)
          ? "Google Search Console erişimi eksik. Servis hesabını mülke kullanıcı olarak ekleyin."
          : /google_oauth_missing|invalid_grant|client_missing/i.test(message)
            ? "Google Search Console bağlantısı kurulmalı."
            : message || "GSC incelemesi başarısız",
      );
    }
  }

  const property = statusQuery.data?.site || "sc-domain:woodyvearkadaslari.com";
  const origin = property.startsWith("sc-domain:")
    ? `https://${property.slice("sc-domain:".length).replace(/\/+$/, "")}`
    : property.replace(/\/+$/, "");
  const segment = type === "product" ? "store" : "blog";
  const pageUrl = item?.url || (cleanSlug ? `${origin}/${locale}/${segment}/${cleanSlug}` : null);
  const gscHref = pageUrl
    ? `https://search.google.com/search-console/inspect?resource_id=${encodeURIComponent(property)}&id=${encodeURIComponent(pageUrl)}`
    : null;

  return (
    <div className="overflow-hidden rounded-[28px] border border-gm-border-soft bg-gm-surface/20">
      <div className="flex items-center justify-between gap-3 border-gm-border-soft border-b bg-gm-surface/40 px-6 py-4">
        <div className="flex items-center gap-2">
          <Globe className="size-4 text-gm-gold" />
          <span className="font-serif text-gm-text text-lg">Google İndeks Durumu</span>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-3 py-1 font-bold text-[11px]",
            meta.tone,
          )}
        >
          {meta.label}
        </span>
      </div>

      <div className="space-y-4 p-6">
        {statusQuery.data?.connected === false && !freshItem ? (
          <div className="rounded-2xl border border-gm-border-soft bg-gm-bg-deep/30 p-4 text-sm text-gm-muted">
            <p>Canlı Google Search Console erişimi yok. Aşağıdaki kayıt son başarılı denetimin sonucudur.</p>
            {statusQuery.data.error === "site_permission_missing" && statusQuery.data.service_account_email ? (
              <p className="mt-2">
                Search Console → Ayarlar → Kullanıcılar ve izinler bölümünde{" "}
                <code className="break-all font-semibold text-gm-text">{statusQuery.data.service_account_email}</code>{" "}
                hesabını bu mülke Tam yetkili kullanıcı olarak ekleyin. Ardından Yeniden Denetle düğmesine basın.
              </p>
            ) : (
              <p className="mt-2">Bağlantı ayarlarını Search Console modülünden kontrol edin.</p>
            )}
            <a href="/admin/search-console?tab=connection" className="mt-2 inline-block font-semibold text-gm-gold underline underline-offset-2">
              Bağlantı ayarlarını aç
            </a>
          </div>
        ) : null}
        {!cleanSlug ? (
          <p className="font-serif text-gm-muted text-sm italic">
            İçeriği kaydedip slug oluşturduktan sonra indeks durumu denetlenebilir.
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="font-bold text-[10px] text-gm-muted uppercase tracking-widest">Sonuç</dt>
                <dd className="mt-1 text-gm-text">
                  {item ? GSC_VERDICT_LABELS[item.verdict] || item.verdict || "—" : "Denetlenmedi"}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[10px] text-gm-muted uppercase tracking-widest">Kapsam durumu</dt>
                <dd className="mt-1 text-gm-text">{item?.coverage_state || "—"}</dd>
              </div>
              <div>
                <dt className="font-bold text-[10px] text-gm-muted uppercase tracking-widest">Son tarama (Google)</dt>
                <dd className="mt-1 font-mono text-gm-text text-xs">{formatDate(item?.last_crawl)}</dd>
              </div>
              <div>
                <dt className="font-bold text-[10px] text-gm-muted uppercase tracking-widest">Son denetim</dt>
                <dd className="mt-1 font-mono text-gm-text text-xs">{formatDate(item?.checked_at)}</dd>
              </div>
            </dl>

            <div className="rounded-2xl border border-gm-border-soft bg-gm-bg-deep/30 p-4">
              <div className="mb-1 font-bold text-[10px] text-gm-muted uppercase tracking-widest">Neden / Öneri</div>
              <p className="text-gm-text/90 text-sm leading-relaxed">
                {item?.recommendation || "Bu URL henüz Google’da denetlenmedi."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                onClick={requestInspection}
                disabled={disabled || inspectState.isLoading}
                className="h-11 rounded-full px-6 font-bold text-[10px] uppercase tracking-widest"
              >
                <RefreshCcw className={cn("mr-2 size-4", inspectState.isLoading && "animate-spin")} />
                {item ? "Yeniden Denetle" : "İnceleme İste"}
              </Button>
              {gscHref ? (
                <a
                  href={gscHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-[11px] text-gm-muted uppercase tracking-widest transition-colors hover:text-gm-gold"
                >
                  <ExternalLink className="size-3.5" />
                  GSC’de aç
                </a>
              ) : null}
              {category === "issue" ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-[11px] text-gm-error">
                  <Search className="size-3.5" /> Sorun tespit edildi
                </span>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
