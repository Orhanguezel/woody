'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  RotateCcw, 
  Save, 
  Receipt, 
  User, 
  Calendar, 
  CreditCard, 
  Activity, 
  FileText, 
  AlertCircle,
  CheckCircle2,
  Package,
  History,
  Truck,
  MapPin,
  Pencil,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';

import { useAdminT } from '@/app/(main)/admin/_components/common/useAdminT';
import { cn } from '@/lib/utils';
import { apiErrorMessage } from '@/lib/api-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import type { OrderStatus, PaymentStatus, OrderAdminDetailView } from '@/integrations/shared';
import type { AdminAddressFields, AdminOrderAddressType } from '@/integrations/hooks';
import {
  useGetOrderAdminQuery,
  useUpdateOrderAdminMutation,
  useRefundOrderAdminMutation,
  useGetOrderAddressesAdminQuery,
  useUpdateOrderAddressAdminMutation,
} from '@/integrations/hooks';
import { AddressForm, AddressSummary, emptyBookAddress } from '@/app/(main)/admin/(admin)/_components/address-form';

function fmtMoney(v: string | number, currency: string) {
  const n = Number(v);
  if (!Number.isFinite(n)) return `${v} ${currency}`;
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: currency || 'TRY',
    minimumFractionDigits: 2,
  }).format(n);
}

function fmtDate(v: string | null | undefined) {
  if (!v) return '-';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString('tr-TR');
}

function errMsg(err: unknown, fallback: string) {
  return apiErrorMessage(err, fallback);
}

const ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'completed', 'cancelled'];
const PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'pending', 'paid', 'failed', 'refunded'];

export default function AdminOrderDetailClient({ id, embedded = false, onClose }: { id?: string; embedded?: boolean; onClose?: () => void }) {
  const t = useAdminT('admin.orders');
  const params = useParams();
  const router = useRouter();
  const orderId = id ?? (params.id as string);
  const back = () => embedded ? onClose?.() : router.push('/admin/orders');

  const { data: order, isLoading, isError, refetch } = useGetOrderAdminQuery({ id: orderId }, { skip: !orderId });
  const [updateOrder, updateState] = useUpdateOrderAdminMutation();
  const [refundOrder, refundState] = useRefundOrderAdminMutation();

  const [editStatus, setEditStatus] = React.useState<OrderStatus | ''>('');
  const [editPayment, setEditPayment] = React.useState<PaymentStatus | ''>('');
  const [editNote, setEditNote] = React.useState('');
  const [shipping, setShipping] = React.useState({
    shipping_name: '',
    shipping_phone: '',
    shipping_address: '',
    shipping_city: '',
    shipping_district: '',
    shipping_postal_code: '',
    shipping_country: '',
    shipping_carrier: '',
    shipping_tracking_no: '',
    shipped_at: '',
  });
  const [dirty, setDirty] = React.useState(false);

  React.useEffect(() => {
    if (order) {
      setEditStatus(order.status);
      setEditPayment(order.payment_status);
      setEditNote(order.order_notes ?? '');
      setShipping({
        shipping_name: order.shipping_name ?? '',
        shipping_phone: order.shipping_phone ?? '',
        shipping_address: order.shipping_address ?? '',
        shipping_city: order.shipping_city ?? '',
        shipping_district: order.shipping_district ?? '',
        shipping_postal_code: order.shipping_postal_code ?? '',
        shipping_country: order.shipping_country ?? '',
        shipping_carrier: order.shipping_carrier ?? '',
        shipping_tracking_no: order.shipping_tracking_no ?? '',
        shipped_at: order.shipped_at ? order.shipped_at.slice(0, 16) : '',
      });
      setDirty(false);
    }
  }, [order]);

  function setShippingField(key: keyof typeof shipping, value: string) {
    setShipping((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  async function onSave() {
    if (!order) return;
    const body: Record<string, unknown> = {};
    if (editStatus && editStatus !== order.status) body.status = editStatus;
    if (editPayment && editPayment !== order.payment_status) body.payment_status = editPayment;
    if (editNote !== (order.order_notes ?? '')) body.admin_note = editNote || null;
    for (const key of Object.keys(shipping) as Array<keyof typeof shipping>) {
      const current = key === 'shipped_at' && order.shipped_at ? order.shipped_at.slice(0, 16) : (order[key] ?? '');
      if (shipping[key] !== current) {
        body[key] = shipping[key] || null;
      }
    }

    if (Object.keys(body).length === 0) {
      toast.info(t('messages.noChanges'));
      return;
    }

    try {
      await updateOrder({ id: orderId, body: body as any }).unwrap();
      toast.success(t('messages.updated'));
      setDirty(false);
      refetch();
    } catch (e) {
      toast.error(errMsg(e, t('messages.updateFailed')));
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-10 animate-in fade-in duration-500">
        <Skeleton className="h-20 w-full rounded-[24px] bg-gm-surface/20" />
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-[32px] bg-gm-surface/20" />
          <Skeleton className="h-64 rounded-[32px] bg-gm-surface/20" />
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <Button variant="ghost" onClick={back} className="rounded-full hover:bg-gm-surface transition-all">
          <ArrowLeft className="mr-2 size-4" />
          {t('admin.common.back', null, 'Geri')}
        </Button>
        <Card className="bg-gm-error/5 border-gm-error/20 rounded-[32px] p-12 text-center">
          <AlertCircle className="size-12 text-gm-error mx-auto mb-4 opacity-50" />
          <h2 className="font-serif text-2xl text-gm-error mb-2">{t('detail.notFound')}</h2>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={back}
              className="rounded-full -ml-3 hover:bg-gm-surface group transition-all"
            >
              <ArrowLeft className="size-4 group-hover:-translate-x-1 transition-transform" />
            </Button>
            <span className="w-8 h-px bg-gm-gold" />
            <span className="text-gm-gold font-bold text-[10px] tracking-[0.2em] uppercase">
              {t('detail.title')}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <h1 className="min-w-0 break-all font-serif text-2xl text-gm-text sm:text-3xl">
              {order.order_number}
            </h1>
            <Badge className={cn(
              "rounded-full px-4 py-1 text-[11px] font-bold tracking-wide border",
              order.status === 'completed' ? "bg-gm-success/10 text-gm-success border-gm-success/20" : "bg-gm-warning/10 text-gm-warning border-gm-warning/20"
            )}>
              {t(`statuses.${order.status}`, null, order.status)}
            </Badge>
          </div>
          <p className="text-gm-muted text-sm font-serif italic opacity-70">
            {order.user_name || order.user_email || order.user_id}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {order.payment_status === 'paid' && order.status !== 'cancelled' && (
            <Button
              variant="outline"
              disabled={refundState.isLoading}
              onClick={async () => {
                const reason = window.prompt(t('detail.refundReason')) || undefined;
                try {
                  await refundOrder({ id: orderId, body: reason ? { reason } : {} }).unwrap();
                  toast.success(t('messages.refunded'));
                  refetch();
                } catch (e) {
                  toast.error(errMsg(e, t('messages.refundFailed')));
                }
              }}
              className="rounded-full border-gm-error/20 text-gm-error hover:bg-gm-error hover:text-white px-8 h-12 font-bold tracking-widest uppercase text-[10px] transition-all"
            >
              <RotateCcw className="mr-2 size-4" />
              {t('admin.common.refund', null, 'İade Et')}
            </Button>
          )}
          <Button 
            onClick={onSave} 
            disabled={!dirty || updateState.isLoading}
            className="rounded-full bg-gm-gold text-gm-bg hover:bg-gm-gold-dim px-10 h-12 font-bold tracking-widest uppercase text-[10px] shadow-lg shadow-gm-gold/20 transition-all active:scale-95"
          >
            <Save className="mr-2 size-4" />
            {updateState.isLoading ? t('admin.common.saving') : t('admin.common.save')}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="info" className="min-w-0 space-y-5">
        <TabsList className="flex h-auto max-w-full justify-start gap-1 overflow-x-auto rounded-2xl border border-gm-border-soft bg-gm-surface/30 p-1">
          <TabsTrigger value="info">Bilgiler</TabsTrigger>
          <TabsTrigger value="status">Durum</TabsTrigger>
          <TabsTrigger value="shipping">Kargo</TabsTrigger>
          <TabsTrigger value="delivery-address">Teslimat adresi</TabsTrigger>
          <TabsTrigger value="billing-address">Fatura adresi</TabsTrigger>
          <TabsTrigger value="items">Ürünler ({order.items.length})</TabsTrigger>
          <TabsTrigger value="payments">Ödemeler ({order.payments.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="info" forceMount className="mt-0 data-[state=inactive]:hidden">
        {/* Order Details Info */}
        <Card className="bg-gm-surface/20 border-gm-border-soft rounded-[32px] overflow-hidden backdrop-blur-sm shadow-xl">
          <CardHeader className="p-8 pb-4 bg-gm-surface/40 border-b border-gm-border-soft">
            <CardTitle className="font-serif text-2xl flex items-center gap-3">
              <Receipt className="h-5 w-5 text-gm-gold" /> {t('detail.info')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8 space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-gm-border-soft">
              <span className="text-[10px] font-bold text-gm-muted tracking-[0.1em] uppercase">{t('detail.orderNumber')}</span>
              <span className="font-mono text-gm-gold font-bold">{order.order_number}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gm-border-soft">
              <span className="text-[10px] font-bold text-gm-muted tracking-[0.1em] uppercase">{t('detail.total')}</span>
              <span className="font-serif text-xl text-gm-text font-bold">{fmtMoney(order.total_amount, order.currency)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gm-border-soft">
              <span className="text-[10px] font-bold text-gm-muted tracking-[0.1em] uppercase">{t('detail.txId')}</span>
              <span className="font-mono text-xs text-gm-muted truncate max-w-[200px]">{order.transaction_id || '-'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gm-border-soft">
              <span className="text-[10px] font-bold text-gm-muted tracking-[0.1em] uppercase">{t('detail.createdAt')}</span>
              <div className="flex items-center gap-2 font-serif text-sm text-gm-text">
                <Calendar className="size-3 text-gm-gold opacity-60" />
                {fmtDate(order.created_at)}
              </div>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-[10px] font-bold text-gm-muted tracking-[0.1em] uppercase">{t('detail.updatedAt')}</span>
              <div className="flex items-center gap-2 font-serif text-sm text-gm-text">
                <History className="size-3 text-gm-gold opacity-60" />
                {fmtDate(order.updated_at)}
              </div>
            </div>
          </CardContent>
        </Card>

        </TabsContent>
        <TabsContent value="status" forceMount className="mt-0 data-[state=inactive]:hidden">
        {/* Status Management */}
        <Card className="bg-gm-surface/20 border-gm-border-soft rounded-[32px] overflow-hidden backdrop-blur-sm shadow-xl">
          <CardHeader className="p-8 pb-4 bg-gm-surface/40 border-b border-gm-border-soft">
            <CardTitle className="font-serif text-2xl flex items-center gap-3">
              <Activity className="h-5 w-5 text-gm-gold" /> {t('detail.statusUpdate')}
            </CardTitle>
            <CardDescription className="font-serif italic text-gm-muted opacity-70">
              {t('detail.statusDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">{t('detail.orderStatus')}</Label>
                <Select
                  value={editStatus}
                  onValueChange={(v) => { setEditStatus(v as OrderStatus); setDirty(true); }}
                >
                  <SelectTrigger className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12 focus:ring-gm-gold/50 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gm-bg-deep border-gm-border-soft rounded-2xl">
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>{t(`statuses.${s}`, null, s)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">{t('detail.paymentStatus')}</Label>
                <Select
                  value={editPayment}
                  onValueChange={(v) => { setEditPayment(v as PaymentStatus); setDirty(true); }}
                >
                  <SelectTrigger className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12 focus:ring-gm-gold/50 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gm-bg-deep border-gm-border-soft rounded-2xl">
                    {PAYMENT_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>{t(`paymentStatuses.${s}`, null, s)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">{t('detail.adminNote')}</Label>
              <Textarea
                value={editNote}
                onChange={(e) => { setEditNote(e.target.value); setDirty(true); }}
                rows={4}
                placeholder={t('detail.adminNotePh')}
                className="bg-gm-surface/40 border-gm-border-soft rounded-2xl focus:ring-gm-gold/50 text-sm font-serif italic"
              />
            </div>
          </CardContent>
        </Card>
        </TabsContent>

      <TabsContent value="shipping" forceMount className="mt-0 data-[state=inactive]:hidden">
      <Card className="bg-gm-surface/20 border-gm-border-soft rounded-[32px] overflow-hidden backdrop-blur-sm shadow-xl">
        <CardHeader className="p-8 pb-4 bg-gm-surface/40 border-b border-gm-border-soft">
          <CardTitle className="font-serif text-2xl flex items-center gap-3">
            <Truck className="h-5 w-5 text-gm-gold" /> Kargo
            {order.has_physical ? (
              <Badge variant="outline" className="ml-2 rounded-full border-gm-border-soft text-gm-muted">
                {order.shipped_at ? t('shipping.sent', null, 'Gönderildi') : t('shipping.waiting', null, 'Bekliyor')}
              </Badge>
            ) : null}
          </CardTitle>
          <CardDescription className="font-serif italic text-gm-muted opacity-70">
            Matbu içerikli siparişlerde adres ve takip bilgileri.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-8 space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Ad Soyad</Label>
              <Input value={shipping.shipping_name} onChange={(e) => setShippingField('shipping_name', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12" />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Telefon</Label>
              <Input value={shipping.shipping_phone} onChange={(e) => setShippingField('shipping_phone', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12" />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Ülke</Label>
              <Input value={shipping.shipping_country} onChange={(e) => setShippingField('shipping_country', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12" />
            </div>
          </div>
          <div className="space-y-3">
            <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Adres</Label>
            <Textarea
              value={shipping.shipping_address}
              onChange={(e) => setShippingField('shipping_address', e.target.value)}
              rows={3}
              className="bg-gm-surface/40 border-gm-border-soft rounded-2xl focus:ring-gm-gold/50 text-sm"
            />
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Şehir</Label>
              <Input value={shipping.shipping_city} onChange={(e) => setShippingField('shipping_city', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12" />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">İlçe</Label>
              <Input value={shipping.shipping_district} onChange={(e) => setShippingField('shipping_district', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12" />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Posta Kodu</Label>
              <Input value={shipping.shipping_postal_code} onChange={(e) => setShippingField('shipping_postal_code', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12" />
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Kargo Firması</Label>
              <Input value={shipping.shipping_carrier} onChange={(e) => setShippingField('shipping_carrier', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12" />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Takip No</Label>
              <Input value={shipping.shipping_tracking_no} onChange={(e) => setShippingField('shipping_tracking_no', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12 font-mono" />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase ml-1">Gönderim Tarihi</Label>
              <Input type="datetime-local" value={shipping.shipped_at} onChange={(e) => setShippingField('shipped_at', e.target.value)} className="bg-gm-surface/40 border-gm-border-soft rounded-2xl h-12" />
            </div>
          </div>
        </CardContent>
      </Card>
      </TabsContent>

      <TabsContent value="delivery-address" forceMount className="mt-0 data-[state=inactive]:hidden">
      <OrderAddressesCard order={order} type="shipping" />
      </TabsContent>

      <TabsContent value="billing-address" forceMount className="mt-0 data-[state=inactive]:hidden">
      <OrderAddressesCard order={order} type="billing" />
      </TabsContent>

      <TabsContent value="items" forceMount className="mt-0 data-[state=inactive]:hidden">
      {/* Order Items Table */}
      <Card className="bg-gm-surface/20 border-gm-border-soft rounded-[32px] overflow-hidden backdrop-blur-sm shadow-xl">
        <CardHeader className="p-8 pb-4 bg-gm-surface/40 border-b border-gm-border-soft">
          <CardTitle className="font-serif text-2xl flex items-center gap-3">
            <Package className="h-5 w-5 text-gm-gold" /> {t('detail.items')}
            <Badge variant="outline" className="ml-2 rounded-full border-gm-gold/30 text-gm-gold bg-gm-gold/5">{order.items.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-gm-surface/40">
              <TableRow className="border-gm-border-soft hover:bg-transparent">
                <TableHead className="py-6 px-8 text-[10px] font-bold uppercase tracking-widest text-gm-muted">{t('detail.itemTitle')}</TableHead>
                <TableHead className="py-6 text-[10px] font-bold uppercase tracking-widest text-gm-muted">{t('detail.itemType')}</TableHead>
                <TableHead className="py-6 text-[10px] font-bold uppercase tracking-widest text-center text-gm-muted">{t('detail.itemQty')}</TableHead>
                <TableHead className="py-6 text-[10px] font-bold uppercase tracking-widest text-right text-gm-muted">{t('detail.itemPrice')}</TableHead>
                <TableHead className="py-6 px-8 text-right text-[10px] font-bold uppercase tracking-widest text-gm-muted">{t('detail.itemTotal')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-gm-muted font-serif italic opacity-50">
                    {t('detail.noItems')}
                  </TableCell>
                </TableRow>
              ) : (
                order.items.map((item) => (
                  <TableRow key={item.id} className="border-gm-border-soft hover:bg-gm-primary/[0.03] transition-colors group">
                    <TableCell className="py-6 px-8 font-serif text-lg text-gm-text">{item.title}</TableCell>
                    <TableCell className="py-6">
                      <Badge variant="outline" className="rounded-full text-[9px] font-bold tracking-widest uppercase border-gm-border-soft text-gm-muted">
                        {item.item_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-6 text-center font-mono text-sm">{item.quantity}</TableCell>
                    <TableCell className="py-6 text-right font-mono text-sm">{fmtMoney(item.price, item.currency)}</TableCell>
                    <TableCell className="py-6 px-8 text-right font-serif text-lg text-gm-gold font-bold">
                      {fmtMoney(Number(item.price) * item.quantity, item.currency)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </TabsContent>

      <TabsContent value="payments" forceMount className="mt-0 data-[state=inactive]:hidden">
      {/* Transaction History / Payments */}
      {order.payments.length > 0 ? (
        <Card className="bg-gm-surface/20 border-gm-border-soft rounded-[32px] overflow-hidden backdrop-blur-sm shadow-xl">
          <CardHeader className="p-8 pb-4 bg-gm-surface/40 border-b border-gm-border-soft">
            <CardTitle className="font-serif text-2xl flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-gm-gold" /> {t('detail.payments')}
              <Badge variant="outline" className="ml-2 rounded-full border-gm-gold/30 text-gm-gold bg-gm-gold/5">{order.payments.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-gm-surface/40">
                <TableRow className="border-gm-border-soft hover:bg-transparent">
                  <TableHead className="py-6 px-8 text-[10px] font-bold uppercase tracking-widest text-gm-muted">{t('detail.payAmount')}</TableHead>
                  <TableHead className="py-6 text-[10px] font-bold uppercase tracking-widest text-gm-muted">{t('detail.payStatus')}</TableHead>
                  <TableHead className="py-6 text-[10px] font-bold uppercase tracking-widest text-gm-muted">{t('detail.payTxId')}</TableHead>
                  <TableHead className="py-6 px-8 text-right text-[10px] font-bold uppercase tracking-widest text-gm-muted">{t('detail.payDate')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.payments.map((pay) => (
                  <TableRow key={pay.id} className="border-gm-border-soft hover:bg-gm-primary/[0.03] transition-colors group">
                    <TableCell className="py-6 px-8 font-serif text-lg text-gm-text font-bold">{fmtMoney(pay.amount, pay.currency)}</TableCell>
                    <TableCell className="py-6">
                      <Badge className={cn(
                        "rounded-full text-[10px] font-bold tracking-wide border",
                        pay.status === 'success' ? "bg-gm-success/10 text-gm-success border-gm-success/20" : "bg-gm-error/10 text-gm-error border-gm-error/20"
                      )}>
                        {t(`paymentRecordStatuses.${pay.status}`, null, pay.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-6 font-mono text-xs text-gm-muted/60">{pay.transaction_id || '-'}</TableCell>
                    <TableCell className="py-6 px-8 text-right text-[10px] text-gm-muted font-mono">{fmtDate(pay.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : <p className="rounded-2xl border border-gm-border-soft p-6 text-sm text-gm-muted">Bu sipariş için ödeme kaydı yok.</p>}
      </TabsContent>
      </Tabs>
    </div>
  );
}

// -------------------------------------------------------------
// Teslimat ve fatura adresi (order_addresses). Eski siparişlerde satır yoksa
// orders.shipping_* alanları gösterilir; kaydetmek satırı oluşturur (PUT upsert).
// -------------------------------------------------------------
function legacyShipping(order: OrderAdminDetailView): AdminAddressFields | null {
  if (!order.shipping_address && !order.shipping_name) return null;
  return {
    name: order.shipping_name ?? '',
    phone: order.shipping_phone ?? '',
    address: order.shipping_address ?? '',
    district: order.shipping_district ?? '',
    city: order.shipping_city ?? '',
    postalCode: order.shipping_postal_code ?? '',
    country: order.shipping_country || 'TR',
    invoiceType: 'individual',
    identityNumber: '',
    companyName: '',
    taxOffice: '',
    taxNumber: '',
  };
}

function OrderAddressesCard({ order, type }: { order: OrderAdminDetailView; type: AdminOrderAddressType }) {
  const addrQ = useGetOrderAddressesAdminQuery({ id: order.id });
  const [updateAddress, updateState] = useUpdateOrderAddressAdminMutation();
  const [editing, setEditing] = React.useState<AdminOrderAddressType | null>(null);

  const legacy = legacyShipping(order);
  const shipping = addrQ.data?.shipping ?? null;
  const billing = addrQ.data?.billing ?? null;

  const allBlocks: Array<{
    type: AdminOrderAddressType;
    title: string;
    value: AdminAddressFields | null;
    fallback: AdminAddressFields | null;
  }> = [
    { type: 'shipping', title: 'Teslimat Adresi', value: shipping, fallback: legacy },
    { type: 'billing', title: 'Fatura Adresi', value: billing, fallback: shipping ?? legacy },
  ];
  const blocks = allBlocks.filter((block) => block.type === type);

  async function save(type: AdminOrderAddressType, v: AdminAddressFields) {
    const body: AdminAddressFields = {
      name: v.name,
      phone: v.phone,
      address: v.address,
      district: v.district,
      city: v.city,
      postalCode: v.postalCode,
      country: v.country,
      invoiceType: v.invoiceType,
      identityNumber: v.identityNumber,
      companyName: v.companyName,
      taxOffice: v.taxOffice,
      taxNumber: v.taxNumber,
    };
    await updateAddress({ id: order.id, type, body }).unwrap();
    toast.success(type === 'shipping' ? 'Teslimat adresi güncellendi.' : 'Fatura adresi güncellendi.');
    setEditing(null);
  }

  return (
    <Card className="bg-gm-surface/20 border-gm-border-soft rounded-[32px] overflow-hidden backdrop-blur-sm shadow-xl">
      <CardHeader className="p-8 pb-4 bg-gm-surface/40 border-b border-gm-border-soft">
        <CardTitle className="font-serif text-2xl flex items-center gap-3">
          <MapPin className="h-5 w-5 text-gm-gold" /> {type === 'shipping' ? 'Teslimat adresi' : 'Fatura adresi'}
        </CardTitle>
        <CardDescription className="font-serif italic text-gm-muted opacity-70">
          {type === 'shipping' ? 'Teslimat adresi düzeltildiğinde kargo alanları da güncellenir.' : 'Siparişin fatura bilgileri.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-8">
        {addrQ.isLoading ? (
          <div className="grid gap-8">
            <Skeleton className="h-40 rounded-[24px] bg-gm-surface/20" />
            <Skeleton className="h-40 rounded-[24px] bg-gm-surface/20" />
          </div>
        ) : addrQ.isError ? (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-gm-error/20 bg-gm-error/5 p-4 text-sm text-gm-error">
            <span>{errMsg(addrQ.error, 'Adresler yüklenemedi.')}</span>
            <Button variant="outline" size="sm" onClick={() => addrQ.refetch()} className="rounded-full border-gm-error/30">
              Tekrar dene
            </Button>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            {blocks.map((block) => {
              const shown = block.value ?? (block.type === 'shipping' ? block.fallback : null);
              const isEditing = editing === block.type;
              return (
                <div key={block.type} className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-bold text-gm-muted tracking-[0.2em] uppercase">{block.title}</span>
                      {!block.value ? (
                        <Badge variant="outline" className="rounded-full border-gm-warning/30 text-gm-warning text-[9px]">
                          {shown ? 'Eski kayıt' : 'Kayıt yok'}
                        </Badge>
                      ) : null}
                    </div>
                    {!isEditing ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={editing !== null}
                        onClick={() => setEditing(block.type)}
                        className="rounded-full border-gm-border-soft bg-gm-surface/40 hover:bg-gm-surface text-[10px] font-bold tracking-widest uppercase px-5 h-9"
                      >
                        {block.value ? <Pencil className="mr-2 size-3.5" /> : <Plus className="mr-2 size-3.5" />}
                        {block.value ? 'Düzenle' : 'Oluştur'}
                      </Button>
                    ) : null}
                  </div>

                  {isEditing ? (
                    <AddressForm
                      mode={block.type}
                      initial={emptyBookAddress(block.value ?? block.fallback ?? undefined)}
                      saving={updateState.isLoading}
                      onSubmit={(v) => save(block.type, v)}
                      onCancel={() => setEditing(null)}
                    />
                  ) : shown ? (
                    <div className="rounded-[24px] border border-gm-border-soft bg-gm-surface/10 p-6">
                      <AddressSummary value={shown} withInvoice={block.type === 'billing'} />
                      {!block.value && block.type === 'shipping' ? (
                        <p className="pt-3 text-xs italic text-gm-muted">
                          Siparişin kargo alanlarından gösteriliyor; kaydedince adres kaydı oluşur.
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="rounded-[24px] border border-dashed border-gm-border-soft p-6 text-sm italic text-gm-muted">
                      {block.type === 'billing'
                        ? 'Bu sipariş için fatura adresi kaydı yok.'
                        : 'Bu sipariş için teslimat adresi yok.'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
