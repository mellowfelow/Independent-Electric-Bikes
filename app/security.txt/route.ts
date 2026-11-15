// Mirror /security.txt (also standardised) so the file can be reached at the canonical path AND at the root.
// Same content as /.well-known/security.txt - keep them in sync.

import { SITE, CONTACT } from '@/config/site';

export const dynamic = 'force-static';

export function GET() {
  // Expires: RFC 9116 asks for a future date, updated at least yearly. One year ahead stays within spec.
  const expires = new Date();
  expires.setUTCFullYear(expires.getUTCFullYear() + 1);
  const body = [
    `Contact: mailto:${CONTACT.email}`,
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: en-AU, en',
    `Canonical: https://${SITE.domain}/.well-known/security.txt`,
    `Policy: https://${SITE.domain}/terms/`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
