import { SITE, CONTACT } from '@/config/core';

// Admin -> customer header (business identifying itself to the customer).
// Customer -> business messages instead open with `Hi {SITE.name},` (the greeting prefix) so the
// business recognises which site the inbound message belongs to the moment WhatsApp opens.
export const WA_HEADER = `*${SITE.name}*`;

export function toWhatsAppNumber(phone: string): string {
  if (!phone) return CONTACT.whatsapp;
  return phone.replace(/[^0-9]/g, '');
}

/** Customer-originated greeting: always starts the message with the site name so the business knows which brand it's from. */
function waGreeting(): string {
  return `Hi ${SITE.name},`;
}

/** Link for customer sending message to business. Prepends the greeting prefix no matter what body we're given. */
export function waLink(body: string): string {
  const number = CONTACT.whatsapp;
  const fullText = `${waGreeting()}\n\n${body}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(fullText)}`;
}

/** Link for admin sending message directly to a specific customer number. Opens with `*{SITE.name}*` so the customer recognises us. */
export function waLinkTo(phone: string, body: string): string {
  const target = toWhatsAppNumber(phone);
  const fullText = `${WA_HEADER}\n\n${body}`;
  return `https://wa.me/${target}?text=${encodeURIComponent(fullText)}`;
}

export function waMessageText(body: string): string {
  return `${WA_HEADER}\n\n${body}`;
}

/**
 * Structured order payload — everything the checkout collects, formatted once so the admin sees
 * the full picture when the WhatsApp message lands. Totals breakdown is printed line-by-line so
 * it reads like a receipt, not a wall of text.
 */
export interface OrderMessageInput {
  orderRef: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  paymentMethodLabel?: string;
  items: Array<{ name: string; quantity: number; lineTotalFormatted: string }>;
  subtotalFormatted?: string;
  shippingFormatted?: string;
  accessoryDiscountFormatted?: string;
  cryptoDiscountFormatted?: string;
  totalFormatted: string;
  notes?: string;
}

/**
 * Builds the richly-formatted "new order" WhatsApp message. One section per topic, blank line between
 * sections, dividers made of em-dashes so it still reads cleanly in plain-text clients. Fields that
 * weren't supplied (e.g. no accessory discount this order) are simply skipped.
 */
export function waOrderMessage(input: OrderMessageInput): string {
  const sections: string[] = [];
  const divider = '————————————————';

  sections.push(
    `🛒 *New Order* — #${input.orderRef}`,
    `Placed via WhatsApp checkout on ${SITE.domain}`,
  );

  const customerLines = [`👤 *Customer*`, `• Name: ${input.customerName}`];
  if (input.customerEmail) customerLines.push(`• Email: ${input.customerEmail}`);
  if (input.customerPhone) customerLines.push(`• Phone: ${input.customerPhone}`);
  if (input.deliveryAddress) customerLines.push(`• Delivery: ${input.deliveryAddress}`);
  sections.push(customerLines.join('\n'));

  const itemLines = [`🛍️ *Items* (${input.items.length})`];
  input.items.forEach((item, i) => {
    itemLines.push(`${i + 1}. ${item.name}`);
    itemLines.push(`   Qty: ${item.quantity} — ${item.lineTotalFormatted}`);
  });
  sections.push(itemLines.join('\n'));

  const totalLines = [`💰 *Order Summary*`];
  if (input.subtotalFormatted) totalLines.push(`• Subtotal: ${input.subtotalFormatted}`);
  if (input.accessoryDiscountFormatted) totalLines.push(`• Accessory discount: -${input.accessoryDiscountFormatted}`);
  if (input.cryptoDiscountFormatted) totalLines.push(`• Crypto discount: -${input.cryptoDiscountFormatted}`);
  if (input.shippingFormatted) totalLines.push(`• Shipping: ${input.shippingFormatted}`);
  totalLines.push(`• *TOTAL: ${input.totalFormatted}*`);
  if (input.paymentMethodLabel) totalLines.push(`• Preferred payment: ${input.paymentMethodLabel}`);
  sections.push(totalLines.join('\n'));

  if (input.notes) sections.push(`📝 *Notes*\n${input.notes}`);

  sections.push(
    `Please confirm availability and send payment instructions.`,
    divider,
    `Reply with "DETAILS" if you need to update any field above.`,
  );

  return sections.join('\n\n');
}

/** Back-compat wrapper over waOrderMessage for callers that still only have the three legacy fields. */
export function waOrderLink(orderRef: string, customerName: string, itemsText: string, totalAmount: string): string {
  // Legacy callers (product page, MCP tool) don't collect full address / payment / breakdown — fall through to a
  // simpler message with the greeting prefix and the site name in the heading.
  const body = [
    `🛒 *New Order Enquiry* — #${orderRef}`,
    `Placed via ${SITE.domain}`,
    '',
    `👤 *Customer*`,
    `• Name: ${customerName}`,
    '',
    `🛍️ *Items*`,
    itemsText,
    '',
    `💰 *Total:* ${totalAmount}`,
    '',
    `Please confirm availability, payment details and delivery timing.`,
  ].join('\n');
  return waLink(body);
}

/** Full-details order link — preferred by the checkout. Produces a formatted message via waOrderMessage. */
export function waOrderLinkDetailed(input: OrderMessageInput): string {
  return waLink(waOrderMessage(input));
}

export function waPaymentConfirmationLink(ref: string, customerName: string): string {
  const body = [
    `✅ *Payment Sent* — Order #${ref}`,
    '',
    `👤 Customer: ${customerName}`,
    '',
    `I've completed the payment transfer. Please confirm receipt and share dispatch / tracking details when ready.`,
  ].join('\n');
  return waLink(body);
}

export function waPaymentDetailsMessage(opts: {
  ref: string;
  customerName: string;
  amountFormatted: string;
  methodLabel: string;
  openingText: string;
  pastedDetails: string;
  closingText: string;
}): string {
  const divider = '————————————————';
  return [
    `💳 *Payment Instructions — Order #${opts.ref}*`,
    '',
    `Hi ${opts.customerName}, thanks for your order.`,
    '',
    `• Amount due: *${opts.amountFormatted}*`,
    `• Payment method: ${opts.methodLabel}`,
    '',
    opts.openingText,
    '',
    divider,
    opts.pastedDetails,
    divider,
    '',
    opts.closingText,
    '',
    `Please quote Order #${opts.ref} as your payment reference. Once sent, reply here or email ${CONTACT.email} with your receipt for instant verification and dispatch.`,
  ].join('\n');
}
