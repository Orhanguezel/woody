'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';

import { FOCUS_RING } from '@/lib/a11y';
import { reportAdsConversion } from '@/lib/ads-conversion';
import { reportFunnelEvent } from '@/lib/analytics-events';

export type QuoteFormCopy = {
  title?: string;
  description?: string;
  linkLabel?: string;
  submit?: string;
  success?: string;
  error?: string;
  kvkkLabel?: string;
  fields?: {
    orgName?: string;
    contactName?: string;
    email?: string;
    phone?: string;
    studentCount?: string;
    level?: string;
    city?: string;
    district?: string;
    message?: string;
  };
  levels?: Record<string, string>;
};

type Props = {
  copy?: QuoteFormCopy;
  source: string;
};

const LEVELS = ['mixed', 'basic', 'junior', 'senior'] as const;

function initialForm() {
  return {
    org_name: '',
    contact_name: '',
    email: '',
    phone: '',
    student_count: '',
    level: 'mixed',
    city: '',
    district: '',
    message: '',
    kvkk_accepted: false,
  };
}

export default function QuoteRequestForm({ copy, source }: Props) {
  const submitting = useRef(false);
  const requestId = useRef<string | null>(null);
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const formRef = useRef<HTMLFormElement | null>(null);
  const started = useRef(false);

  // Huni: form ekranda göründüğünde bir kez form_view; ilk alana dokunulunca bir kez form_start.
  useEffect(() => {
    const node = formRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        reportFunnelEvent('form_view', { form_type: 'quote', source });
        observer.disconnect();
      }
    }, { threshold: 0.4 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [source]);

  function markStarted() {
    if (started.current) return;
    started.current = true;
    reportFunnelEvent('form_start', { form_type: 'quote', source });
  }

  function setField(name: keyof ReturnType<typeof initialForm>, value: string | boolean) {
    requestId.current = null;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setStatus('loading');
    try {
      requestId.current ||= crypto.randomUUID();
      const res = await fetch('/api/v1/quote-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          request_id: requestId.current,
          student_count: Number(form.student_count),
          source,
        }),
      });
      if (!res.ok) throw new Error('quote_request_failed');
      const result = await res.json() as { id?: string; success?: boolean };
      if (!result.success || !result.id) throw new Error('quote_request_unverified');
      reportAdsConversion('form', undefined, { lead_id: result.id, form_type: 'quote', source });
      requestId.current = null;
      setForm(initialForm());
      setStatus('success');
    } catch {
      setStatus('error');
    } finally {
      submitting.current = false;
    }
  }

  const fields = copy?.fields || {};

  return (
    <section id="quote-form" className="w-full bg-gray-50 py-14 md:py-16">
      <div className="mx-auto grid max-w-[1100px] gap-8 px-6 md:grid-cols-[0.9fr_1.1fr] md:px-12">
        <div>
          <h2 className="font-display text-2xl font-black leading-tight text-gray-900 md:text-4xl">
            {copy?.title}
          </h2>
          {copy?.description ? (
            <p className="mt-4 text-base leading-7 text-gray-600">{copy.description}</p>
          ) : null}
        </div>

        <form ref={formRef} onFocusCapture={markStarted} onSubmit={onSubmit} className="grid gap-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm md:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <input className={`rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} required placeholder={fields.orgName} value={form.org_name} onChange={(event) => setField('org_name', event.target.value)} />
            <input className={`rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} required placeholder={fields.contactName} value={form.contact_name} onChange={(event) => setField('contact_name', event.target.value)} />
            <input className={`rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} required type="email" placeholder={fields.email} value={form.email} onChange={(event) => setField('email', event.target.value)} />
            <input className={`rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} placeholder={fields.phone} value={form.phone} onChange={(event) => setField('phone', event.target.value)} />
            <input className={`rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} required min={1} type="number" placeholder={fields.studentCount} value={form.student_count} onChange={(event) => setField('student_count', event.target.value)} />
            <select className={`rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} value={form.level} onChange={(event) => setField('level', event.target.value)}>
              {LEVELS.map((level) => (
                <option key={level} value={level}>{copy?.levels?.[level] || level}</option>
              ))}
            </select>
            <input className={`rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} placeholder={fields.city} value={form.city} onChange={(event) => setField('city', event.target.value)} />
            <input className={`rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} placeholder={fields.district} value={form.district} onChange={(event) => setField('district', event.target.value)} />
          </div>
          <textarea className={`min-h-28 rounded-md border border-gray-200 px-3 py-3 text-sm ${FOCUS_RING}`} placeholder={fields.message} value={form.message} onChange={(event) => setField('message', event.target.value)} />
          <label className="flex items-start gap-3 text-sm leading-5 text-gray-600">
            <input className={`mt-1 h-4 w-4 accent-[var(--gm-primary)] ${FOCUS_RING}`} type="checkbox" required checked={form.kvkk_accepted} onChange={(event) => setField('kvkk_accepted', event.target.checked)} />
            <span>{copy?.kvkkLabel}</span>
          </label>
          <button type="submit" disabled={status === 'loading'} className={`min-h-12 rounded-md bg-[var(--gm-primary)] px-5 text-sm font-bold text-white transition hover:bg-[var(--gm-primary-dark)] disabled:opacity-70 ${FOCUS_RING}`}>
            {copy?.submit}
          </button>
          {status === 'success' ? <p className="text-sm font-semibold text-green-700">{copy?.success}</p> : null}
          {status === 'error' ? <p className="text-sm font-semibold text-red-700">{copy?.error}</p> : null}
        </form>
      </div>
    </section>
  );
}
