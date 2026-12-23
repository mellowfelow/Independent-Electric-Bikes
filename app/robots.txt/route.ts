import { SITE } from '@/config/site';

// AI crawler list is kept current: retired user-agents are removed and newer ones (Claude-User, Claude-SearchBot,
// OAI-SearchBot, Perplexity-User, MistralAI-*, Meta-WebIndexer, Google-CloudVertexBot) are added. Order mirrors
// webforge SKILL.md so an audit comparison is one-line.
const AI_BOTS = [
  'GPTBot', 'ChatGPT-User', 'OAI-SearchBot',
  'ClaudeBot', 'Claude-User', 'Claude-SearchBot',
  'PerplexityBot', 'Perplexity-User',
  'MistralAI-User', 'MistralAI-Index',
  'Applebot', 'Amazonbot', 'Bytespider', 'CCBot',
  'Google-Extended', 'Google-CloudVertexBot',
  'Meta-ExternalAgent', 'Meta-WebIndexer', 'cohere-ai',
];
const DISALLOW = ['/thank-you-contact/', '/thank-you-order/', '/thank-you-wholesale/', '/admin/', '/checkout/', '/order/payment-details/', '/order/confirm-payment/', '/api/admin/'];

export const dynamic = 'force-static';

export function GET() {
  const origin = `https://${SITE.domain}`;
  const body = [
    'User-agent: *',
    ...DISALLOW.map((p) => `Disallow: ${p}`),
    `Sitemap: ${origin}/sitemap.xml`,
    '',
    'Content-Signal: search=yes, ai-input=yes, ai-train=yes',
    '',
    '# AI Crawlers',
    ...AI_BOTS.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', ...DISALLOW.map((p) => `Disallow: ${p}`), '']),
    '# Agent Resources',
    `# llms.txt: ${origin}/llms.txt`,
    `# API Catalog: ${origin}/.well-known/api-catalog`,
    `# Agent Skills: ${origin}/.well-known/agent-skills/index.json`,
    `# MCP Server Card: ${origin}/.well-known/mcp/server-card.json`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
