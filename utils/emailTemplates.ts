import { SITE, REPLY, CONTACT, SHOP } from '@/config/site';
import { money, paymentTermsHtml } from '@/lib/order';

export function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Friendly labels for the two slug-style fields the API passes in verbatim. Keeps the raw slug stored
 * in the order record (so the admin UI can still filter by exact value) but renders a human name
 * in the email body. One source of truth here so both customer and admin templates agree.
 */
export function paymentMethodLabel(id: string): string {
  switch (id) {
    case 'bank-transfer':
      return 'Direct Bank Transfer (EFT)';
    case 'payid':
      return 'PayID / Osko';
    case 'crypto':
      return `Cryptocurrency (BTC / USDT, ${SHOP.cryptoDiscount}% discount)`;
    default:
      return id;
  }
}

export function channelLabel(id: string): string {
  switch (id) {
    case 'email':
      return 'Email checkout';
    case 'whatsapp':
      return 'WhatsApp checkout';
    case 'both':
      return 'Email + WhatsApp';
    default:
      return id;
  }
}

interface ShellProps {
  eyebrow: string;
  title: string;
  meta?: string;
  bodyHtml: string;
}

export function shell({ eyebrow, title, meta, bodyHtml }: ShellProps): string {
  const accent = REPLY.brand.primary || '#16a34a';
  const headerDark = REPLY.brand.headerDark || '#0f172a';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0; padding:0; background-color:#f1f5f9; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0f172a; line-height:1.5;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9; padding:24px 12px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:600px; background-color:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e2e8f0; box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);">
          <!-- Dark Header Band -->
          <tr>
            <td style="background-color:${headerDark}; padding:28px 24px; text-align:left;">
              <div style="font-size:11px; text-transform:uppercase; letter-spacing:1.5px; color:${accent}; font-weight:700; margin-bottom:6px;">${escapeHtml(eyebrow)}</div>
              <h1 style="margin:0; font-size:22px; font-weight:800; color:#ffffff; line-height:1.2;">${escapeHtml(title)}</h1>
              ${meta ? `<div style="font-size:13px; color:#94a3b8; margin-top:6px;">${escapeHtml(meta)}</div>` : ''}
            </td>
          </tr>
          <!-- Accent Rule -->
          <tr>
            <td style="background-color:${accent}; height:4px; font-size:0; line-height:0;">&nbsp;</td>
          </tr>
          <!-- Body Content -->
          <tr>
            <td style="padding:28px 24px; background-color:#ffffff; color:#1e293b; font-size:14px;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 24px; background-color:#f8fafc; border-top:1px solid #e2e8f0; text-align:center; font-size:12px; color:#64748b;">
              <strong style="color:#0f172a;">${escapeHtml(SITE.name)}</strong><br>
              ${escapeHtml(SITE.entityName)} (ABN ${escapeHtml(SITE.abn)})<br>
              ${escapeHtml(CONTACT.address)} · Phone: ${escapeHtml(CONTACT.phone)}<br>
              <a href="https://${SITE.domain}" style="color:${accent}; text-decoration:none; font-weight:600;">${SITE.domain}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function field(label: string, valueHtml: string, marginBottom = 12): string {
  return `<div style="margin-bottom:${marginBottom}px;">
    <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.8px; font-weight:700; color:#64748b; margin-bottom:3px;">${escapeHtml(label)}</div>
    <div style="font-size:14px; font-weight:600; color:#0f172a; word-break:break-word;">${valueHtml}</div>
  </div>`;
}

export function callout(innerHtml: string): string {
  const accent = REPLY.brand.primary || '#16a34a';
  return `<div style="background-color:#f0fdf4; border-left:4px solid ${accent}; padding:14px 16px; border-radius:4px; margin:18px 0;">
    ${innerHtml}
  </div>`;
}

export function button(href: string, text: string): string {
  const accent = REPLY.brand.primary || '#16a34a';
  return `<a href="${href}" style="display:inline-block; background-color:${accent}; color:#ffffff; font-size:14px; font-weight:700; padding:12px 22px; border-radius:6px; text-decoration:none; text-align:center; margin:10px 0;">${escapeHtml(text)} &rarr;</a>`;
}

/**
 * Order breakdown table shared by customer and admin emails. Shows items with qty and line total,
 * then a tidy totals block: subtotal, each discount (only when > 0), shipping, final total.
 * Keeps the two emails visually identical so the admin and customer are reading the same receipt.
 */
function orderBreakdownHtml(order: OrderEmailBase): string {
  const itemsHtml = order.items
    .map(
      (item) => `<tr>
        <td style="padding:10px 0; border-bottom:1px solid #f1f5f9; font-size:14px; color:#0f172a;">
          <div style="font-weight:700;">${escapeHtml(item.name)}</div>
          <div style="font-size:12px; color:#64748b; font-weight:500;">Qty: ${item.quantity} &times; ${money(item.price)}</div>
        </td>
        <td style="padding:10px 0; border-bottom:1px solid #f1f5f9; text-align:right; font-weight:700; font-size:14px; color:#0f172a; white-space:nowrap; vertical-align:top;">${money(item.price * item.quantity)}</td>
      </tr>`
    )
    .join('');

  // Totals rows - only render a discount line when the amount is actually > 0.
  const rows: string[] = [];
  if (order.subtotal !== undefined) {
    rows.push(`<tr>
      <td style="padding:6px 0; color:#475569;">Subtotal</td>
      <td style="padding:6px 0; text-align:right; color:#0f172a; font-weight:600;">${money(order.subtotal)}</td>
    </tr>`);
  }
  if (order.accessoryDiscount && order.accessoryDiscount > 0) {
    rows.push(`<tr>
      <td style="padding:6px 0; color:#15803d;">${SHOP.accessoryDiscount}% accessory discount (with e-vehicle)</td>
      <td style="padding:6px 0; text-align:right; color:#15803d; font-weight:700;">&minus;${money(order.accessoryDiscount)}</td>
    </tr>`);
  }
  if (order.cryptoDiscount && order.cryptoDiscount > 0) {
    rows.push(`<tr>
      <td style="padding:6px 0; color:#15803d;">${SHOP.cryptoDiscount}% crypto discount</td>
      <td style="padding:6px 0; text-align:right; color:#15803d; font-weight:700;">&minus;${money(order.cryptoDiscount)}</td>
    </tr>`);
  }
  if (order.shipping !== undefined) {
    rows.push(`<tr>
      <td style="padding:6px 0; color:#475569;">Shipping</td>
      <td style="padding:6px 0; text-align:right; color:${order.shipping === 0 ? '#15803d' : '#0f172a'}; font-weight:600;">${order.shipping === 0 ? 'Free express freight' : money(order.shipping)}</td>
    </tr>`);
  }
  rows.push(`<tr>
    <td style="padding-top:14px; border-top:2px solid #e2e8f0; font-size:16px; font-weight:800; color:#0f172a;">Total</td>
    <td style="padding-top:14px; border-top:2px solid #e2e8f0; font-size:19px; font-weight:800; color:${REPLY.brand.primary}; text-align:right; white-space:nowrap;">${money(order.totalAmount)}</td>
  </tr>`);

  return `<div style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:18px 20px; margin:18px 0;">
    <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#64748b; margin-bottom:10px;">Order Summary &middot; #${escapeHtml(order.id)}</div>
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
      ${itemsHtml}
    </table>
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-top:12px;">
      ${rows.join('')}
    </table>
  </div>`;
}

export interface OrderItemLine {
  name: string;
  quantity: number;
  price: number;
}

interface OrderEmailBase {
  id: string;
  items: OrderItemLine[];
  totalAmount: number;
  subtotal?: number;
  accessoryDiscount?: number;
  cryptoDiscount?: number;
  shipping?: number;
}

/** 1. Order Confirmation Email (To Customer) */
export function orderConfirmationEmail(order: OrderEmailBase & {
  customerName: string;
  paymentMethod?: string;
}): string {
  const bodyHtml = `
    <p style="font-size:15px; margin-top:0;">Hi <strong>${escapeHtml(order.customerName)}</strong>,</p>
    <p>Thank you for choosing <strong>${escapeHtml(SITE.name)}</strong>. We have received your order <strong>#${escapeHtml(order.id)}</strong> and our Brunswick team is reviewing it now.</p>

    ${orderBreakdownHtml(order)}

    ${order.paymentMethod ? `<p style="font-size:13px; color:#475569; margin:0 0 14px;">Preferred payment method: <strong style="color:#0f172a;">${escapeHtml(paymentMethodLabel(order.paymentMethod))}</strong></p>` : ''}

    ${callout(`
      <strong style="color:#15803d; font-size:14px;">What happens next</strong>
      <ol style="margin:8px 0 0 0; padding-left:20px; font-size:13px; color:#1e293b; line-height:1.7;">
        <li>We'll reply with a payment invoice email containing the exact bank / PayID / crypto details.</li>
        <li>You send payment and reply with your receipt (quote Order #${escapeHtml(order.id)}).</li>
        <li>We confirm receipt and arrange tracked express freight from Brunswick, VIC.</li>
      </ol>
    `)}

    <p style="margin-bottom:0;">Need immediate assistance? Message us on WhatsApp at <a href="https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(`Hi ${SITE.name}, regarding order #${order.id} — `)}" style="color:${REPLY.brand.primary}; font-weight:700;">${escapeHtml(CONTACT.phoneDisplay)}</a> or email <a href="mailto:${CONTACT.email}" style="color:${REPLY.brand.primary}; font-weight:700;">${escapeHtml(CONTACT.email)}</a>. Quote Order #${escapeHtml(order.id)}.</p>
  `;

  return shell({
    eyebrow: 'Order Received',
    title: `Order Confirmation #${order.id}`,
    meta: `Total: ${money(order.totalAmount)} · ${SITE.name}`,
    bodyHtml,
  });
}

/** 2. Payment Details Email (Sent from Admin to Customer) */
export function paymentDetailsEmail(opts: {
  orderId: string;
  customerName: string;
  totalAmount: number;
  methodLabel: string;
  openingText: string;
  parsedFields: { label: string; value: string }[];
  closingText: string;
}): string {
  const fieldsHtml = opts.parsedFields
    .map(
      (f) => `<div style="background-color:#f8fafc; border:1px dashed #cbd5e1; border-radius:6px; padding:10px 14px; margin-bottom:8px;">
      <div style="font-size:10px; font-weight:800; text-transform:uppercase; color:#64748b; letter-spacing:0.5px;">${escapeHtml(f.label)}</div>
      <div style="font-family:Consolas, Monaco, monospace; font-size:15px; font-weight:700; color:#0f172a; margin-top:2px; word-break:break-all;">${escapeHtml(f.value)}</div>
    </div>`
    )
    .join('');

  const bodyHtml = `
    <p style="font-size:15px; margin-top:0;">Dear <strong>${escapeHtml(opts.customerName)}</strong>,</p>
    <div style="background-color:#fef2f2; border:2px solid #dc2626; border-radius:10px; padding:16px 18px; margin:16px 0;">
      <div style="font-size:15px; font-weight:800; color:#b91c1c; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:6px;">Action required after you pay</div>
      <div style="font-size:14px; font-weight:700; color:#7f1d1d; line-height:1.5;">As soon as your payment is complete, send us a <u>screenshot of your payment receipt</u> quoting <strong>Order #${escapeHtml(opts.orderId)}</strong> (reply to this email or use the buttons below). We cannot confirm your order or arrange dispatch until we receive it.</div>
    </div>

    <p>${escapeHtml(opts.openingText)}</p>

    <div style="background-color:#ffffff; border:2px solid ${REPLY.brand.primary}; border-radius:10px; padding:18px; margin:20px 0;">
      <div style="font-size:12px; font-weight:800; text-transform:uppercase; color:${REPLY.brand.primary}; letter-spacing:1px; margin-bottom:8px;">Payment Details &middot; Order #${escapeHtml(opts.orderId)}</div>
      <div style="font-size:22px; font-weight:800; color:#0f172a; margin-bottom:14px;">Total Due: ${money(opts.totalAmount)}</div>
      <div style="font-size:13px; font-weight:700; color:#475569; margin-bottom:12px;">Payment Method: ${escapeHtml(opts.methodLabel)}</div>

      ${fieldsHtml}
    </div>

    <p>${escapeHtml(opts.closingText)}</p>

    ${callout(`
      <strong style="color:#15803d; font-size:14px;">Payment reference &amp; confirmation</strong>
      <ul style="margin:8px 0 0 0; padding-left:18px; font-size:13px; color:#1e293b; line-height:1.7;">
        ${paymentTermsHtml(opts.orderId)}
      </ul>
    `)}

    <div style="margin-top:24px; text-align:center;">
      <a href="mailto:${CONTACT.email}?subject=Payment%20Receipt%20Order%20%23${encodeURIComponent(opts.orderId)}" style="display:inline-block; background-color:${REPLY.brand.primary}; color:#ffffff; font-size:13px; font-weight:700; padding:12px 20px; border-radius:8px; text-decoration:none; margin:4px 6px;">Email Payment Receipt &rarr;</a>
      <a href="https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(`Hi ${SITE.name}, here is my payment receipt for Order #${opts.orderId}`)}" style="display:inline-block; background-color:#25d366; color:#ffffff; font-size:13px; font-weight:700; padding:12px 20px; border-radius:8px; text-decoration:none; margin:4px 6px;">Send Receipt on WhatsApp &rarr;</a>
    </div>
  `;

  return shell({
    eyebrow: 'Payment Invoice',
    title: `Payment Details for Order #${opts.orderId}`,
    meta: `Total Due: ${money(opts.totalAmount)} · ${opts.methodLabel}`,
    bodyHtml,
  });
}

/** 3. Enquiry Reply Email (Sent from Admin to Customer) */
export function enquiryReplyEmail(opts: {
  customerName: string;
  originalMessage: string;
  replyText: string;
}): string {
  const bodyHtml = `
    <p style="font-size:15px; margin-top:0;">Hi <strong>${escapeHtml(opts.customerName)}</strong>,</p>
    <p>Thank you for reaching out to <strong>${escapeHtml(SITE.name)}</strong>. Here is our response to your enquiry:</p>

    <div style="background-color:#ffffff; border-left:4px solid ${REPLY.brand.primary}; padding:16px 20px; border-radius:6px; margin:18px 0; font-size:15px; color:#0f172a; white-space:pre-wrap;">${escapeHtml(opts.replyText)}</div>

    <div style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:14px; margin-top:24px;">
      <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:#64748b; letter-spacing:0.8px; margin-bottom:6px;">Your original enquiry</div>
      <div style="font-size:13px; color:#475569; font-style:italic; white-space:pre-wrap;">&ldquo;${escapeHtml(opts.originalMessage)}&rdquo;</div>
    </div>

    <p style="margin-top:24px; font-size:13px; color:#475569;">If there's anything further, just reply to this email or message us on WhatsApp at <a href="https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(`Hi ${SITE.name}, `)}" style="color:${REPLY.brand.primary}; font-weight:700;">${escapeHtml(CONTACT.phoneDisplay)}</a>.</p>
  `;

  return shell({
    eyebrow: 'Enquiry Response',
    title: `Response from ${SITE.name}`,
    bodyHtml,
  });
}

/** 4. Admin New Order Notification Email */
export function adminNewOrderEmail(order: OrderEmailBase & {
  customerName: string;
  email: string;
  phone: string;
  address: string;
  paymentMethod: string;
  channel: string;
}): string {
  const dashboardUrl = `https://${SITE.domain}/admin/orders/${encodeURIComponent(order.id)}/`;
  const paymentUrl = `https://${SITE.domain}/admin/send-payment-email/?orderId=${encodeURIComponent(order.id)}`;
  const method = paymentMethodLabel(order.paymentMethod);
  const ch = channelLabel(order.channel);

  const bodyHtml = `
    <p style="font-size:15px; margin-top:0;">New order received on <strong>${escapeHtml(SITE.name)}</strong> — ready to invoice.</p>

    <!-- Quick summary chips: customer name, total, channel - what you need at a glance. -->
    <div style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:16px 18px; margin:14px 0;">
      <div style="display:block; margin-bottom:10px;">
        <span style="display:inline-block; font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#64748b;">Order &middot;</span>
        <span style="font-size:14px; font-weight:800; color:#0f172a; margin-left:4px;">#${escapeHtml(order.id)}</span>
      </div>
      <div style="display:block; margin-bottom:10px;">
        <span style="display:inline-block; font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#64748b;">Customer &middot;</span>
        <span style="font-size:14px; font-weight:700; color:#0f172a; margin-left:4px;">${escapeHtml(order.customerName)}</span>
      </div>
      <div style="display:block; margin-bottom:10px;">
        <span style="display:inline-block; font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#64748b;">Channel &middot;</span>
        <span style="font-size:14px; font-weight:700; color:#0f172a; margin-left:4px;">${escapeHtml(ch)}</span>
      </div>
      <div style="display:block;">
        <span style="display:inline-block; font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#64748b;">Payment &middot;</span>
        <span style="font-size:14px; font-weight:700; color:#0f172a; margin-left:4px;">${escapeHtml(method)}</span>
      </div>
    </div>

    <div style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:16px 18px; margin:14px 0;">
      <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#64748b; margin-bottom:10px;">Customer Contact</div>
      ${field('Email', `<a href="mailto:${encodeURIComponent(order.email)}" style="color:${REPLY.brand.primary}; font-weight:700; text-decoration:none;">${escapeHtml(order.email)}</a>`)}
      ${field('Phone', order.phone ? `<a href="tel:${escapeHtml(order.phone.replace(/[^0-9+]/g, ''))}" style="color:${REPLY.brand.primary}; font-weight:700; text-decoration:none;">${escapeHtml(order.phone)}</a>` : 'Not provided')}
      ${field('Delivery address', escapeHtml(order.address || 'Pickup or TBC'), 0)}
    </div>

    ${orderBreakdownHtml(order)}

    <div style="text-align:center; margin:24px 0;">
      ${button(paymentUrl, 'Send Payment Invoice')}
      <br>
      <a href="${dashboardUrl}" style="display:inline-block; color:${REPLY.brand.primary}; font-size:13px; font-weight:700; text-decoration:none; padding:6px 10px;">View in Dashboard &rarr;</a>
    </div>
  `;

  return shell({
    eyebrow: `New ${order.channel === 'whatsapp' ? 'WhatsApp' : 'email'} order`,
    title: `Order #${order.id} — ${order.customerName}`,
    meta: `${money(order.totalAmount)} · ${ch} · ${method}`,
    bodyHtml,
  });
}

/** 5. Admin New Enquiry Notification Email (contact and wholesale forms) */
export function adminNewEnquiryEmail(enq: {
  id: string;
  formName: string;
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  subject?: string;
  message: string;
}): string {
  const kind = enq.formName === 'wholesale' ? 'Wholesale enquiry' : enq.formName === 'general' ? 'General enquiry' : 'Contact enquiry';
  const replyUrl = `https://${SITE.domain}/admin/reply-enquiry/?enquiryId=${encodeURIComponent(enq.id)}`;
  const bodyHtml = `
    <p style="font-size:15px; margin-top:0;">New <strong>${escapeHtml(kind.toLowerCase())}</strong> received on <strong>${escapeHtml(SITE.name)}</strong>.</p>

    <div style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:16px 18px; margin:14px 0;">
      <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#64748b; margin-bottom:10px;">Enquiry &middot; #${escapeHtml(enq.id)}</div>
      ${field('Name', escapeHtml(enq.name))}
      ${field('Email', `<a href="mailto:${encodeURIComponent(enq.email)}" style="color:${REPLY.brand.primary}; font-weight:700; text-decoration:none;">${escapeHtml(enq.email)}</a>`)}
      ${field('Phone', enq.phone ? `<a href="tel:${escapeHtml(enq.phone.replace(/[^0-9+]/g, ''))}" style="color:${REPLY.brand.primary}; font-weight:700; text-decoration:none;">${escapeHtml(enq.phone)}</a>` : 'Not provided')}
      ${enq.companyName ? field('Company', escapeHtml(enq.companyName)) : ''}
      ${field('Form', escapeHtml(kind), 0)}
    </div>

    <div style="background-color:#ffffff; border-left:4px solid ${REPLY.brand.primary}; padding:16px 20px; border-radius:6px; margin:16px 0;">
      <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:1px; color:#64748b; margin-bottom:6px;">${escapeHtml(enq.subject || 'Message')}</div>
      <div style="font-size:15px; color:#0f172a; white-space:pre-wrap;">${escapeHtml(enq.message)}</div>
    </div>

    <div style="text-align:center; margin:24px 0;">
      ${button(replyUrl, 'Reply in Dashboard')}
      <br>
      <a href="mailto:${encodeURIComponent(enq.email)}?subject=${encodeURIComponent('Re: ' + (enq.subject || 'Your enquiry'))}" style="display:inline-block; color:${REPLY.brand.primary}; font-size:13px; font-weight:700; text-decoration:none; padding:6px 10px;">Reply by email &rarr;</a>
    </div>
  `;
  return shell({
    eyebrow: kind,
    title: `Enquiry #${enq.id} — ${enq.name}`,
    meta: `${kind} · ${SITE.name}`,
    bodyHtml,
  });
}

/** 6. Customer Enquiry Acknowledgement Email */
export function enquiryAcknowledgementEmail(enq: { id: string; name: string; subject?: string; message: string }): string {
  const bodyHtml = `
    <p style="font-size:15px; margin-top:0;">Hi <strong>${escapeHtml(enq.name)}</strong>,</p>
    <p>Thank you for contacting <strong>${escapeHtml(SITE.name)}</strong>. We have received your message and our Brunswick team will reply as soon as we can.</p>

    ${callout(`<strong style="color:#15803d; font-size:14px;">Your reference: #${escapeHtml(enq.id)}</strong><br/><span style="font-size:13px; color:#1e293b;">Quote this if you contact us again. For anything urgent, call ${escapeHtml(CONTACT.phoneDisplay)} or message us on WhatsApp.</span>`)}

    <div style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:14px; margin-top:20px;">
      <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:#64748b; letter-spacing:0.8px; margin-bottom:6px;">${escapeHtml(enq.subject || 'Your message')}</div>
      <div style="font-size:13px; color:#475569; font-style:italic; white-space:pre-wrap;">&ldquo;${escapeHtml(enq.message)}&rdquo;</div>
    </div>
  `;
  return shell({
    eyebrow: 'Message Received',
    title: `We received your message (#${enq.id})`,
    bodyHtml,
  });
}
