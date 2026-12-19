import { describe, expect, test } from 'bun:test';
import { canCustomerEditOrder, customerOrderPatches, customerOrderQuerySchema, customerOrderUpdateSchema } from './customerOrderPolicy';

describe('customer order edit policy', () => {
  test('only pre-fulfilment orders are editable', () => {
    expect(canCustomerEditOrder('pending')).toBe(true);
    expect(canCustomerEditOrder('confirmed')).toBe(true);
    expect(canCustomerEditOrder('shipped')).toBe(false);
    expect(canCustomerEditOrder('completed')).toBe(false);
    expect(canCustomerEditOrder('cancelled')).toBe(false);
    expect(canCustomerEditOrder('confirmed', 'refunded')).toBe(false);
  });

  test('only customer-safe fields become SQL patches', () => {
    const result = customerOrderPatches({
      shipping_name: '  Ada Lovelace  ',
      shipping_city: '  İstanbul ',
    });

    expect(result).toEqual({
      patches: ['shipping_name = ?', 'shipping_city = ?'],
      values: ['Ada Lovelace', 'İstanbul'],
    });
  });
  test('rejects privileged fields, invalid values and empty updates', () => {
    for (const body of [{}, { total: 1 }, { status: 'completed' }, { notes: 'admin note' },
      { shipping_name: '' }, { shipping_city: null }, { shipping_name: 123 }, { shipping_address: 'a'.repeat(501) }]) {
      expect(customerOrderUpdateSchema.safeParse(body).success).toBe(false);
    }
    expect(customerOrderUpdateSchema.safeParse({ shipping_city: ' İstanbul ' }).success).toBe(true);
  });
  test('pagination accepts only bounded integers', () => {
    for (const query of [{ page: 'Infinity' }, { page: '1.5' }, { limit: '100' }, { page: '-1' }]) {
      expect(customerOrderQuerySchema.safeParse(query).success).toBe(false);
    }
  });
});
