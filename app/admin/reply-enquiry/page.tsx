'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAdminPasscode } from '@/components/admin/AdminPasscodeContext';
import { Send, CheckCircle2, Sparkles } from 'lucide-react';
import { CONTACT } from '@/config/core';

const firstName = (full?: string) => (full || 'there').trim().split(/\s+/)[0] || 'there';

const greetingFor = (name?: string) => `Hi ${firstName(name)},\n\nThanks for getting in touch with Independent Electric Bikes. `;

const TEMPLATES = (name?: string) => [
  {
    label: 'Showroom visit',
    body: `${greetingFor(name)}You're welcome to come in for a test ride at our Brunswick showroom, 380 Sydney Road, open Mon–Sat 10am–5pm. Just reply with a day that works and I'll have the bike you're interested in set up and ready.\n\nAny questions before then, call or WhatsApp me on ${CONTACT.phoneDisplay}.\n\nCheers`,
  },
  {
    label: 'In stock',
    body: `${greetingFor(name)}Yes, the model you asked about is in stock and ready to dispatch from our Brunswick warehouse. Tracked express freight is calculated at checkout from your postcode — free in metro VIC/NSW/ACT/QLD/SA on orders over $1,500.\n\nLet me know if you'd like me to send a direct order link or answer anything else.\n\nCheers`,
  },
  {
    label: 'Compliance',
    body: `${greetingFor(name)}Great question on compliance. Every e-bike we sell is tuned to the Australian 250W / 25 km/h pedelec standard (EN15194), so it's road-legal without a licence or rego. Happy to walk through what applies to your state if that helps.\n\nCheers`,
  },
  {
    label: 'Follow-up',
    body: `${greetingFor(name)}Just following up on your enquiry — happy to answer anything you were weighing up, help you compare two models, or set up a time for a test ride at our Brunswick showroom.\n\nCheers`,
  },
];

function ReplyEnquiryContent() {
  const searchParams = useSearchParams();
  const initialEnquiryId = searchParams.get('enquiryId') || '';

  const { passcode } = useAdminPasscode();
  const [enquiryId, setEnquiryId] = useState(initialEnquiryId);
  const [enquiry, setEnquiry] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [prefilled, setPrefilled] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchEnquiry = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/admin/enquiries/${id}/`, {
        headers: { 'X-Admin-Passcode': passcode || '' },
      });
      if (res.ok) {
        const data = await res.json();
        setEnquiry(data.enquiry);
      }
    } catch (err) {
      console.error(err);
    }
  }, [passcode]);

  useEffect(() => {
    if (enquiryId && passcode) {
      const timer = setTimeout(() => {
        fetchEnquiry(enquiryId);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [enquiryId, passcode, fetchEnquiry]);

  // Seed the reply with a greeting once the enquiry loads, unless the user has already typed.
  useEffect(() => {
    if (enquiry && !prefilled && !replyText) {
      const t = setTimeout(() => {
        setReplyText(greetingFor(enquiry.name));
        setPrefilled(true);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [enquiry, prefilled, replyText]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) {
      setErrorMsg('Please enter a reply message.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch(`/api/admin/reply-enquiry/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Passcode': passcode || '',
        },
        body: JSON.stringify({
          enquiryId: enquiryId || enquiry?.id,
          replyText,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessMsg(data.message);
      } else {
        setErrorMsg(data.message || 'Error sending reply.');
      }
    } catch {
      setErrorMsg('Server connection error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        {errorMsg && (
          <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-950/60 border border-emerald-800 text-emerald-200 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {enquiry && (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
            <div className="font-bold text-white text-sm">{enquiry.name} ({enquiry.email})</div>
            <p className="text-slate-300 italic">&quot;{enquiry.message}&quot;</p>
          </div>
        )}

        <form onSubmit={handleSendReply} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
              Enquiry ID
            </label>
            <input
              type="text"
              value={enquiryId}
              onChange={(e) => setEnquiryId(e.target.value)}
              placeholder="e.g. ENQ-77182"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Reply
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
                  <Sparkles className="h-3 w-3 text-emerald-400" aria-hidden="true" /> Templates
                </span>
                {TEMPLATES(enquiry?.name).map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => setReplyText(t.body)}
                    className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-emerald-500 hover:text-white"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={10}
              required
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Hi ${firstName(enquiry?.name)}, thanks for reaching out…`}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{isSubmitting ? 'Sending Reply...' : `Send Reply Email to ${enquiry?.email || 'Customer'}`}</span>
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
          Live Response Preview
        </h2>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
          <div className="text-slate-400">
            To: <strong className="text-white">{enquiry?.email || 'customer@example.com.au'}</strong>
          </div>
          <div className="border-t border-slate-800 pt-3 text-slate-200 whitespace-pre-wrap">
            {replyText || 'Your composed reply text will appear here...'}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ReplyEnquiryPage() {
  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-black text-white">Reply to enquiry</h1>
        <p className="text-xs text-slate-400 mt-1">Writes a branded reply from your sales inbox back to the customer.</p>
      </div>

      <Suspense fallback={<div className="text-center text-slate-400 py-12 text-xs">Loading composer...</div>}>
        <ReplyEnquiryContent />
      </Suspense>
    </div>
  );
}
