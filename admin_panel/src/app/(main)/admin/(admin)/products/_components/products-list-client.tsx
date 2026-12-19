'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Eye,
  ImageIcon,
  Package,
  Plus,
  RefreshCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { Gauge } from 'lucide-react';
import {
  useDeleteProductAdminMutation,
  useGscEntityIndexQuery,
  useGscStatusQuery,
  useListLevelsAdminQuery,
  useListProductCategoriesAdminQuery,
  useListProductsAdminQuery,
  useListSeriesAdminQuery,
} from '@/integrations/hooks';
import { IndexBadge } from '@/app/(main)/admin/_components/common/IndexBadge';
import { IndexStatusPanel } from '@/app/(main)/admin/_components/common/IndexStatusPanel';
import { GscListSummary } from '@/app/(main)/admin/_components/common/GscListSummary';
import { useContentLocales } from '@/app/(main)/admin/_components/common/useContentLocales';

const ProductDetailClient = dynamic(() => import('./product-detail-client'), {
  loading: () => <Skeleton className="m-6 h-96 rounded-2xl" />,
});

// Ürünler için hafif on-page SEO tamlık sinyali (blog'daki quality gauge'in ürün karşılığı).
function productSeoSignal(p: {
  meta_title?: string | null;
  meta_description?: string | null;
  description?: string | null;
  image_url?: string | null;
}): { score: number; tone: string; label: string } {
  const mt = (p.meta_title ?? '').trim();
  const md = (p.meta_description ?? '').trim();
  const desc = (p.description ?? '').trim();
  const checks = [
    mt.length >= 30 && mt.length <= 70,
    md.length >= 100 && md.length <= 180,
    desc.length >= 120,
    Boolean((p.image_url ?? '').trim()),
  ];
  const score = checks.filter(Boolean).length;
  const tone =
    score >= 4
      ? 'bg-gm-success/10 text-gm-success border-gm-success/20'
      : score >= 2
        ? 'bg-gm-gold/10 text-gm-gold border-gm-gold/20'
        : 'bg-gm-error/10 text-gm-error border-gm-error/20';
  return { score, tone, label: `${score}/4` };
}

const INPUT_CLS =
  'bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12 focus:ring-gm-gold/50 text-sm';
const LABEL_CLS = 'text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1';

function apiErrorMessage(error: unknown) {
  const data = (error as { data?: { error?: { message?: string }; message?: string } })?.data;
  return data?.error?.message || data?.message || 'İşlem tamamlanamadı';
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
  }).format(value);
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest',
        active ? 'bg-gm-success/10 text-gm-success' : 'bg-gm-error/10 text-gm-error',
      )}
    >
      <div className={cn('w-1 h-1 rounded-full', active ? 'bg-gm-success' : 'bg-gm-error')} />
      {active ? 'Aktif' : 'Pasif'}
    </div>
  );
}

export default function ProductsListClient() {
  const [locale, setLocale] = React.useState('tr');
  const [searchInput, setSearchInput] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [seriesFilter, setSeriesFilter] = React.useState('all');
  const [levelFilter, setLevelFilter] = React.useState('all');
  const [purchaseModeFilter, setPurchaseModeFilter] = React.useState('all');
  const [freeFilter, setFreeFilter] = React.useState('all');
  const [panel, setPanel] = React.useState<{ id: string; title: string; slug: string; locale: string } | null>(null);

  const categoriesQ = useListProductCategoriesAdminQuery({ locale });
  const seriesQ = useListSeriesAdminQuery({ locale });
  const levelsQ = useListLevelsAdminQuery({ locale });
  const productsQ = useListProductsAdminQuery({
    locale,
    q: search || undefined,
    category_id: categoryFilter === 'all' ? undefined : categoryFilter,
    series_id: seriesFilter === 'all' ? undefined : seriesFilter,
    level_id: levelFilter === 'all' ? undefined : levelFilter,
    purchase_mode: purchaseModeFilter === 'all' ? undefined : (purchaseModeFilter as 'online' | 'quote'),
    is_free: freeFilter === 'all' ? undefined : freeFilter === 'yes',
    limit: 100,
    sort: 'order_num',
    order: 'asc',
  });
  const { codes: LOCALES } = useContentLocales();
  const indexQuery = useGscEntityIndexQuery({ type: 'product', locale });
  const gscStatus = useGscStatusQuery();
  const indexItems = indexQuery.data?.items ?? {};
  const [deleteProduct, deleteState] = useDeleteProductAdminMutation();

  const products = productsQ.data ?? [];
  const categories = categoriesQ.data ?? [];
  const series = seriesQ.data ?? [];
  const levels = levelsQ.data ?? [];
  const anyFetching = productsQ.isFetching || categoriesQ.isFetching || seriesQ.isFetching || levelsQ.isFetching;

  function doSearch() {
    setSearch(searchInput.trim());
  }

  async function removeProduct(id: string) {
    try {
      await deleteProduct({ id }).unwrap();
      toast.success('Ürün silindi');
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  }

  // URL'de id yerine slug (yoksa id fallback). Detay sayfası slug'ı product_id'ye çözer.
  const openPanel = (product: { id: string; title: string; slug: string }) =>
    setPanel({ id: product.id, title: product.title || 'Ürün', slug: product.slug, locale });

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span className="w-8 h-px bg-gm-gold" />
            <span className="text-gm-gold font-bold text-[10px] tracking-[0.2em] uppercase">
              Woody Store
            </span>
          </div>
          <h1 className="font-serif text-4xl text-gm-text">Ürünler</h1>
          <p className="text-gm-muted text-sm font-serif italic max-w-xl">
            Mağaza ürünleri; fiyat, stok, kategori, görsel ve SEO alanları.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Select value={locale} onValueChange={setLocale}>
            <SelectTrigger className="rounded-full border-gm-border-soft bg-gm-surface/20 h-12 w-28 text-[10px] font-bold tracking-widest uppercase">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-gm-border-soft rounded-2xl">
              {LOCALES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              productsQ.refetch();
              categoriesQ.refetch();
              seriesQ.refetch();
              levelsQ.refetch();
            }}
            disabled={anyFetching}
            className="rounded-full border-gm-border-soft px-8 h-12 bg-gm-surface/20 hover:bg-gm-surface transition-all font-bold tracking-widest uppercase text-[10px]"
          >
            <RefreshCcw className={cn('mr-2 size-4', anyFetching && 'animate-spin')} />
            Yenile
          </Button>
          <Button
            asChild
            size="sm"
            className="rounded-full px-8 h-12 font-bold tracking-widest uppercase text-[10px]"
          >
            <Link href={`/admin/products/new?locale=${encodeURIComponent(locale)}`}>
              <Plus className="mr-2 size-4" />
              Yeni Ürün
            </Link>
          </Button>
        </div>
      </div>

      <GscListSummary data={indexQuery.data} connected={gscStatus.data?.connected} />

      {/* Filters Card */}
      <Card className="bg-gm-bg-deep/50 border-gm-border-soft rounded-[32px] overflow-hidden backdrop-blur-md shadow-2xl">
        <CardContent className="p-8 grid gap-8 md:grid-cols-2 xl:grid-cols-6 items-end">
          <div className="space-y-3 md:col-span-2">
            <Label className={LABEL_CLS}>Ara</Label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-gm-muted/60" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                placeholder="Başlıkta ara"
                className={cn(INPUT_CLS, 'pl-12')}
              />
            </div>
          </div>
          <div className="space-y-3">
            <Label className={LABEL_CLS}>Kategori</Label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className={INPUT_CLS}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-gm-border-soft rounded-2xl">
                <SelectItem value="all">Tüm kategoriler</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-3">
            <Label className={LABEL_CLS}>Seri</Label>
            <Select value={seriesFilter} onValueChange={setSeriesFilter}>
              <SelectTrigger className={INPUT_CLS}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-gm-border-soft rounded-2xl">
                <SelectItem value="all">Tüm seriler</SelectItem>
                {series.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name || item.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-3">
            <Label className={LABEL_CLS}>Seviye</Label>
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className={INPUT_CLS}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-gm-border-soft rounded-2xl">
                <SelectItem value="all">Tüm seviyeler</SelectItem>
                {levels.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name || item.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-3">
            <Label className={LABEL_CLS}>Satış modu</Label>
            <Select value={purchaseModeFilter} onValueChange={setPurchaseModeFilter}>
              <SelectTrigger className={INPUT_CLS}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-gm-border-soft rounded-2xl">
                <SelectItem value="all">Tümü</SelectItem>
                <SelectItem value="online">Online</SelectItem>
                <SelectItem value="quote">Teklif</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-3">
            <Label className={LABEL_CLS}>Ücretsiz</Label>
            <Select value={freeFilter} onValueChange={setFreeFilter}>
              <SelectTrigger className={INPUT_CLS}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-gm-border-soft rounded-2xl">
                <SelectItem value="all">Tümü</SelectItem>
                <SelectItem value="yes">Ücretsiz</SelectItem>
                <SelectItem value="no">Ücretli</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table Card */}
      <Card className="bg-gm-surface/20 border-gm-border-soft rounded-[32px] overflow-hidden backdrop-blur-sm shadow-xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-gm-surface/40">
              <TableRow className="border-gm-border-soft hover:bg-transparent">
                <TableHead className="py-6 px-8 text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  Ürün
                </TableHead>
                <TableHead className="py-6 text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  Kategori
                </TableHead>
                <TableHead className="py-6 text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  Seri / Seviye
                </TableHead>
                <TableHead className="py-6 text-center text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  Satış
                </TableHead>
                <TableHead className="py-6 text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  Fiyat
                </TableHead>
                <TableHead className="py-6 text-center text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  Stok
                </TableHead>
                <TableHead className="py-6 text-center text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  Durum
                </TableHead>
                <TableHead className="py-6 text-center text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  SEO
                </TableHead>
                <TableHead className="py-6 text-center text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  İndeks
                </TableHead>
                <TableHead className="py-6 px-8 text-right text-[10px] font-bold uppercase tracking-widest text-gm-muted">
                  İşlem
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productsQ.isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="border-gm-border-soft">
                    <TableCell className="py-6 px-8">
                      <Skeleton className="h-12 w-56 bg-gm-surface/20" />
                    </TableCell>
                    <TableCell className="py-6">
                      <Skeleton className="h-4 w-24 bg-gm-surface/20" />
                    </TableCell>
                    <TableCell className="py-6">
                      <Skeleton className="h-4 w-20 bg-gm-surface/20" />
                    </TableCell>
                    <TableCell className="py-6 text-center">
                      <Skeleton className="h-4 w-10 mx-auto bg-gm-surface/20" />
                    </TableCell>
                    <TableCell className="py-6 text-center">
                      <Skeleton className="h-6 w-20 mx-auto bg-gm-surface/20 rounded-full" />
                    </TableCell>
                    <TableCell className="py-6 px-8 text-right">
                      <Skeleton className="h-8 w-16 ml-auto bg-gm-surface/20 rounded-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="py-24 text-center">
                    <div className="flex flex-col items-center gap-4 opacity-30">
                      <Package className="w-16 h-16 text-gm-gold/50" />
                      <span className="font-serif italic text-lg text-gm-muted">
                        Ürün bulunamadı. “Yeni Ürün” ile ekleyin.
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow
                    key={product.id}
                    onClick={() => openPanel(product)}
                    className="border-gm-border-soft hover:bg-gm-primary/[0.03] transition-colors group cursor-pointer"
                  >
                    <TableCell className="py-6 px-8">
                      <div className="flex items-center gap-4">
                        <div className="flex size-12 items-center justify-center rounded-2xl border border-gm-border-soft bg-gm-surface overflow-hidden group-hover:border-gm-gold/50 transition-all">
                          {product.image_url ? (
                            <div
                              aria-label={product.alt ?? product.title}
                              className="size-full bg-center bg-cover"
                              role="img"
                              style={{ backgroundImage: `url("${product.image_url}")` }}
                            />
                          ) : (
                            <ImageIcon className="size-4 text-gm-muted" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={(event) => { event.stopPropagation(); openPanel(product); }}
                            className="font-serif text-lg text-gm-text group-hover:text-gm-primary transition-colors block truncate"
                          >
                            {product.title}
                          </button>
                          <div className="text-[10px] text-gm-muted font-mono opacity-60 uppercase tracking-tighter">
                            {product.product_code ?? product.slug}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-6 text-sm text-gm-muted">
                      {product.category_name ?? '-'}
                    </TableCell>
                    <TableCell className="py-6 text-sm text-gm-muted">
                      <div className="flex flex-col gap-1">
                        <span>{product.series_name ?? '-'}</span>
                        <span className="text-[10px] font-mono opacity-60">
                          {product.level_name ?? '-'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-6 text-center">
                      <div className="flex flex-col items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="rounded-full border-gm-border-soft bg-gm-surface/20 text-[9px] font-bold uppercase tracking-widest"
                        >
                          {product.purchase_mode === 'quote' ? 'Teklif' : 'Online'}
                        </Badge>
                        {product.is_free ? (
                          <span className="text-[9px] font-bold uppercase tracking-widest text-gm-success">
                            Ücretsiz
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="py-6 text-sm text-gm-text font-mono">
                      {formatMoney(product.price)}
                    </TableCell>
                    <TableCell className="py-6 text-center text-sm text-gm-muted font-mono">
                      {product.stock_quantity}
                    </TableCell>
                    <TableCell className="py-6">
                      <div className="flex flex-col items-center gap-1.5">
                        <StatusPill active={product.is_active} />
                        {product.is_featured ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-gm-gold">
                            <Star className="size-3" /> Öne çıkan
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="py-6 text-center">
                      {(() => {
                        const s = productSeoSignal(product);
                        return (
                          <span
                            title={`On-page SEO tamlığı: ${s.score}/4 (meta title, meta açıklama, açıklama, görsel)`}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums',
                              s.tone,
                            )}
                          >
                            <Gauge className="size-3" />
                            {s.label}
                          </span>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="py-6 text-center">
                      <IndexBadge item={indexItems[product.slug]} connected={gscStatus.data?.connected !== false} />
                    </TableCell>
                    <TableCell className="py-6 px-8 text-right">
                      <div className="flex justify-end gap-1 opacity-30 group-hover:opacity-100 transition-all">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${product.title} detayını aç`}
                          onClick={(event) => { event.stopPropagation(); openPanel(product); }}
                          className="rounded-full hover:bg-gm-gold/10 hover:text-gm-gold transition-colors"
                        >
                          <Eye className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(event) => { event.stopPropagation(); void removeProduct(product.id); }}
                          disabled={deleteState.isLoading}
                          className="rounded-full hover:bg-gm-error/10 hover:text-gm-error transition-colors"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3 px-8">
        <div className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase bg-gm-surface/30 px-6 py-3 rounded-full border border-gm-border-soft">
          {products.length} ürün · {locale.toUpperCase()}
        </div>
      </div>
      <Sheet open={Boolean(panel)} onOpenChange={(open) => { if (!open) setPanel(null); }}>
        <SheetContent side="right" className="w-screen max-w-none gap-0 overflow-hidden border-gm-border-soft bg-background p-0 text-foreground shadow-2xl sm:w-[min(94vw,76rem)] sm:max-w-none">
          <SheetHeader className="shrink-0 border-b border-gm-border-soft bg-gm-surface/40 px-6 py-5 pr-14">
            <SheetTitle className="font-serif text-xl text-gm-text">{panel?.title || 'Ürün'}</SheetTitle>
            <SheetDescription>Ürün, bağlı içerikler ve Google indeks durumu</SheetDescription>
          </SheetHeader>
          {panel ? <Tabs defaultValue="detail" className="flex min-h-0 min-w-0 flex-1 flex-col" key={panel.id}>
            <TabsList className="mx-6 mt-4 w-fit shrink-0 border border-gm-border-soft bg-gm-surface/30">
              <TabsTrigger value="detail">Ürün ve içerikler</TabsTrigger>
              <TabsTrigger value="index">Google indeks</TabsTrigger>
            </TabsList>
            <TabsContent forceMount value="detail" className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-6 py-5 data-[state=inactive]:hidden">
              <ProductDetailClient id={panel.id} embedded initialLocale={panel.locale} onClose={() => setPanel(null)} onIndexTargetChange={(slug, targetLocale) => setPanel((current) => current && current.id === panel.id && (current.slug !== slug || current.locale !== targetLocale) ? { ...current, slug, locale: targetLocale } : current)} />
            </TabsContent>
            <TabsContent value="index" className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-6 py-5">
              <IndexStatusPanel type="product" locale={panel.locale} slug={panel.slug} />
            </TabsContent>
          </Tabs> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
