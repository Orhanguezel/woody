import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * PayTR iFrame API istemcisi.
 * QuickEcommerce PayTRService.php mimarisinin Fastify/TS portu (2026-08-30).
 *
 * Sozlesme detaylari:
 * - merchant_oid YALNIZCA alfanumerik olmali (UUID tireleri kabul edilmez)
 * - payment_amount kurus cinsinden int (10,00 TL -> 1000)
 * - user_basket = base64(JSON [[ad, fiyat, adet], ...])
 * - callback yaniti duz metin "OK" olmali (JSON degil)
 */

export interface PaytrConfig {
  merchantId: string;
  merchantKey: string;
  merchantSalt: string;
  testMode: boolean;
}

export interface PaytrTokenRequest {
  merchantOid: string;
  email: string;
  /** Kurus cinsinden tutar: 10,00 TL -> 1000 */
  paymentAmountKurus: number;
  userIp: string;
  /** encodePaytrBasket ciktisi */
  userBasket: string;
  currency?: 'TL' | 'EUR' | 'USD' | 'GBP' | 'RUB';
  okUrl: string;
  failUrl: string;
  userName?: string;
  userAddress?: string;
  userPhone?: string;
  noInstallment?: boolean;
  maxInstallment?: number;
  timeoutLimitMinutes?: number;
  lang?: 'tr' | 'en';
}

export interface PaytrTokenResult {
  token: string;
  iframeUrl: string;
}

export interface PaytrCallbackPayload {
  merchant_oid?: string;
  status?: string;
  total_amount?: string;
  hash?: string;
}

export interface PaytrCallbackVerification {
  verified: boolean;
  merchantOid: string;
  status: string;
  totalAmount: string;
}

const PAYTR_TOKEN_URL = 'https://www.paytr.com/odeme/api/get-token';
const PAYTR_IFRAME_BASE = 'https://www.paytr.com/odeme/guvenli/';

export class PaytrError extends Error {
  constructor(message: string, public readonly reason?: string) {
    super(message);
    this.name = 'PaytrError';
  }
}

/** Sepeti PayTR formatinda base64 kodlar: [[ad, "fiyat", adet], ...] (fiyat kurus, string) */
export function encodePaytrBasket(
  items: Array<{ name: string; priceKurus: number; quantity: number }>,
): string {
  const basket = items.map((item) => [
    String(item.name).slice(0, 200),
    String(item.priceKurus),
    Math.max(1, Math.trunc(item.quantity)),
  ]);
  return Buffer.from(JSON.stringify(basket), 'utf8').toString('base64');
}

/** TRY -> TL vb. para birimi eslemesi (PayTR: TL, EUR, USD, GBP, RUB) */
export function toPaytrCurrency(code: string): 'TL' | 'EUR' | 'USD' | 'GBP' | 'RUB' {
  const map: Record<string, 'TL' | 'EUR' | 'USD' | 'GBP' | 'RUB'> = {
    TRY: 'TL', TL: 'TL', EUR: 'EUR', USD: 'USD', GBP: 'GBP', RUB: 'RUB',
  };
  return map[code.toUpperCase()] ?? 'TL';
}

/** Odeme tokeni olusturur; iframe URL'i doner. Basarisizlikta PaytrError firlatir. */
export async function createPaytrToken(
  config: PaytrConfig,
  req: PaytrTokenRequest,
): Promise<PaytrTokenResult> {
  const testMode = config.testMode ? '1' : '0';
  const noInstallment = req.noInstallment === false ? '0' : '1';
  const maxInstallment = String(req.maxInstallment ?? 0);
  const currency = req.currency ?? 'TL';
  const amount = Math.trunc(req.paymentAmountKurus);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new PaytrError('paytr_invalid_amount');
  }
  if (!/^[a-zA-Z0-9]+$/.test(req.merchantOid)) {
    throw new PaytrError('paytr_invalid_merchant_oid');
  }

  // HMAC: merchant_id + user_ip + merchant_oid + email + amount + basket
  //       + no_installment + max_installment + currency + test_mode, SALT eklenip KEY ile imzalanir
  const hashStr =
    config.merchantId + req.userIp + req.merchantOid + req.email +
    String(amount) + req.userBasket + noInstallment + maxInstallment +
    currency + testMode;
  const paytrToken = createHmac('sha256', config.merchantKey)
    .update(hashStr + config.merchantSalt)
    .digest('base64');

  const form = new URLSearchParams({
    merchant_id: config.merchantId,
    user_ip: req.userIp,
    merchant_oid: req.merchantOid,
    email: req.email,
    payment_amount: String(amount),
    paytr_token: paytrToken,
    user_basket: req.userBasket,
    debug_on: config.testMode ? '1' : '0',
    no_installment: noInstallment,
    max_installment: maxInstallment,
    user_name: (req.userName ?? '').slice(0, 60),
    user_address: (req.userAddress ?? '').slice(0, 400),
    user_phone: (req.userPhone ?? '').slice(0, 20),
    merchant_ok_url: req.okUrl,
    merchant_fail_url: req.failUrl,
    timeout_limit: String(req.timeoutLimitMinutes ?? 30),
    currency,
    test_mode: testMode,
    lang: req.lang ?? 'tr',
  });

  const response = await fetch(PAYTR_TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  if (!response.ok) {
    throw new PaytrError('paytr_token_request_failed', `http_${response.status}`);
  }
  const result = (await response.json().catch(() => null)) as
    | { status?: string; token?: string; reason?: string }
    | null;
  if (!result || result.status !== 'success' || !result.token) {
    throw new PaytrError('paytr_token_rejected', result?.reason || 'unknown');
  }
  return { token: result.token, iframeUrl: PAYTR_IFRAME_BASE + result.token };
}

/**
 * Callback HMAC dogrulamasi (timing-safe).
 * hash = base64(hmac_sha256(merchant_oid + SALT + status + total_amount, KEY))
 */
export function verifyPaytrCallback(
  config: Pick<PaytrConfig, 'merchantKey' | 'merchantSalt'>,
  payload: PaytrCallbackPayload,
): PaytrCallbackVerification {
  const merchantOid = String(payload.merchant_oid ?? '');
  const status = String(payload.status ?? '');
  const totalAmount = String(payload.total_amount ?? '');
  const providedHash = String(payload.hash ?? '');

  const expected = createHmac('sha256', config.merchantKey)
    .update(merchantOid + config.merchantSalt + status + totalAmount)
    .digest('base64');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(providedHash, 'utf8');
  const verified = a.length === b.length && a.length > 0 && timingSafeEqual(a, b);

  return { verified, merchantOid, status, totalAmount };
}
