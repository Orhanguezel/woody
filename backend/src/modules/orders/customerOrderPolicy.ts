import { z } from 'zod';

export const CUSTOMER_EDITABLE_ORDER_STATUSES = new Set(['pending', 'confirmed']);

export type CustomerOrderUpdate = {
  shipping_name?: string | null;
  shipping_phone?: string | null;
  shipping_address?: string | null;
  shipping_city?: string | null;
  shipping_district?: string | null;
  shipping_postal_code?: string | null;
};

const EDITABLE_FIELDS = [
  'shipping_name',
  'shipping_phone',
  'shipping_address',
  'shipping_city',
  'shipping_district',
  'shipping_postal_code',
] as const satisfies ReadonlyArray<keyof CustomerOrderUpdate>;

export function canCustomerEditOrder(status: string, paymentStatus?: string): boolean {
  return CUSTOMER_EDITABLE_ORDER_STATUSES.has(status) && paymentStatus !== 'refunded';
}

export const customerOrderUpdateSchema = z.object({
  shipping_name: z.string().trim().min(1).max(160),
  shipping_phone: z.string().trim().min(1).max(32),
  shipping_address: z.string().trim().min(1).max(500),
  shipping_city: z.string().trim().min(1).max(100),
  shipping_district: z.string().trim().max(100),
  shipping_postal_code: z.string().trim().max(16),
}).partial().strict().refine((value) => Object.keys(value).length > 0);

export const customerOrderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(['', 'pending', 'confirmed', 'shipped', 'completed', 'cancelled']).optional(),
  locale: z.string().regex(/^[a-zA-Z]{2}(?:-[a-zA-Z]{2})?$/).default('tr'),
});

export function customerOrderPatches(body: CustomerOrderUpdate): {
  patches: string[];
  values: Array<string | null>;
} {
  const patches: string[] = [];
  const values: Array<string | null> = [];

  for (const field of EDITABLE_FIELDS) {
    if (body[field] === undefined) continue;
    const value = typeof body[field] === 'string' ? body[field].trim() : '';
    patches.push(`${field} = ?`);
    values.push(value || null);
  }

  return { patches, values };
}
