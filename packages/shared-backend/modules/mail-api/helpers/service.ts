// src/modules/mail/helpers/service.ts
import type { Transporter } from "nodemailer";
import type { SendMailInput } from "../validation";
import type { SmtpSettings } from "@shared/shared-backend/modules/siteSettings";
import { z } from "zod";
import { env } from '../../../core/env';

const SITE_NAME = env.SITE_NAME || "Corporate Site";

export function buildMailTransportSignature(cfg: SmtpSettings): string {
  return [cfg.host ?? "", cfg.port ?? "", cfg.username ?? "", cfg.secure ? "1" : "0"].join("|");
}

export function buildMailFromAddress(smtpCfg: SmtpSettings): string {
  const fromEmail = smtpCfg.fromEmail || smtpCfg.username || "no-reply@example.com";
  return smtpCfg.fromName ? `${smtpCfg.fromName} <${fromEmail}>` : fromEmail;
}

const LOCAL_SMTP_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function createMailTransportConfig(cfg: SmtpSettings & { host: string; port: number }) {
  // Yerel MTA'ya (localhost Postfix) relay'de AUTH gonderme: sunucu SASL istemez,
  // tarayici autofill'i username/password'u DB'ye yazsa bile localhost'ta yok sayilir.
  const isLocal = LOCAL_SMTP_HOSTS.has((cfg.host ?? "").trim().toLowerCase());
  return {
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: !isLocal && cfg.username && cfg.password ? { user: cfg.username, pass: cfg.password } : undefined,
    // Yerel Postfix'e loopback relay: port 25 duz-metin baslar (STARTTLS opsiyonel).
    // secure=true (implicit TLS/465) olsaydi nodemailer CONNECT'te ClientHello yollar,
    // Postfix "improper pipelining" deyip baglantiyi kapatir. Loopback'te secure'i
    // zorla kapat + self-signed STARTTLS sertifikasini dogrulama.
    ...(isLocal ? { secure: false, tls: { rejectUnauthorized: false } } : {}),
  };
}

export function escapeMailHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function wrapMailBody(body: string): string {
  return `<div style="font-family:'DM Sans',system-ui,sans-serif;font-size:14px;color:#0F172A;line-height:1.6;max-width:560px;margin:0 auto;">${body}<p style="margin-top:24px;color:#64748B;font-size:12px;">Bu e-posta ${SITE_NAME} tarafindan gonderilmistir.</p></div>`;
}

export function sendMailWithTransport(transporter: Transporter, from: string, data: SendMailInput) {
  return transporter.sendMail({
    from,
    to: data.to,
    subject: data.subject,
    text: data.text,
    html: data.html,
    ...(data.replyTo ? { replyTo: data.replyTo } : {}),
  });
}

export const welcomeMailSchema = z.object({
  to: z.string().email(),
  user_name: z.string(),
  user_email: z.string().email(),
});

export type WelcomeMailInput = z.infer<typeof welcomeMailSchema>;

export const passwordChangedSchema = z.object({
  to: z.string().email(),
  user_name: z.string().optional(),
});

export type PasswordChangedMailInput = z.infer<typeof passwordChangedSchema>;

export const depositSuccessMailSchema = z.object({
  to: z.string().email(),
  user_name: z.string(),
  amount: z.string(),
  new_balance: z.string(),
});

export type DepositSuccessMailInput = z.infer<typeof depositSuccessMailSchema>;

export { SITE_NAME };
