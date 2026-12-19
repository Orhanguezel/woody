import {
  sendBereketMail,
  sendBereketWelcomeMail,
  sendBereketPasswordChangedMail,
  sendBereketContactAdminMail,
  sendBereketContactAutoReplyMail,
  sendBereketOfferAdminMail,
  sendBereketOfferCustomerMail,
  sendBereketOfferRequestAdminMail,
} from '../../core/mail';

export const SITE_NAME = process.env.SITE_NAME || process.env.NEXT_PUBLIC_SITE_NAME || 'Tarim Dijital Ekosistem';

export function escapeMailHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function wrapMailBody(inner: string): string {
  return `<!DOCTYPE html><html><body style="font-family:system-ui,sans-serif;line-height:1.5">${inner}</body></html>`;
}

export async function sendMailRaw(input: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}): Promise<void> {
  await sendBereketMail(input);
}

export async function sendWelcomeMail(input: {
  to: string;
  user_name: string;
  user_email: string;
}): Promise<void> {
  await sendBereketWelcomeMail(input);
}

export async function sendPasswordChangedMail(input: {
  to: string;
  user_name?: string;
}): Promise<void> {
  await sendBereketPasswordChangedMail(input);
}

export async function sendContactAdminMail(input: {
  name: string;
  email: string;
  phone?: string | null;
  subject?: string | null;
  message: string;
  locale?: string | null;
}): Promise<void> {
  await sendBereketContactAdminMail(input);
}

export async function sendContactAutoReplyMail(input: {
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  locale?: string | null;
}): Promise<void> {
  await sendBereketContactAutoReplyMail(input);
}

export async function sendOfferAdminMail(
  input: Parameters<typeof sendBereketOfferAdminMail>[0],
  to: string,
): Promise<void> {
  await sendBereketOfferAdminMail(input, to);
}

export async function sendOfferCustomerMail(
  input: Parameters<typeof sendBereketOfferCustomerMail>[0],
): Promise<void> {
  await sendBereketOfferCustomerMail(input);
}

export async function sendOfferRequestAdminMail(
  input: Parameters<typeof sendBereketOfferRequestAdminMail>[0],
  to: string,
): Promise<void> {
  await sendBereketOfferRequestAdminMail(input, to);
}
