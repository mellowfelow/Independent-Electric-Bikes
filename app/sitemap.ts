import type { MetadataRoute } from 'next';
import { SITE, MASTER_TAXONOMY, PRODUCTS, POSTS } from '@/config/site';
import { GUIDE_LINKS } from '@/config/blogLinks';
import { ACTIVE_BRANDS } from '@/config/brands';
import { BLOG_IMAGES } from '@/config/data/blogImages';

const base = `https://${SITE.domain}`;
const BUILD_DATE = new Date();

export async function generateSitemaps() {
  return [{ id: 'pages' }, { id: 'categories' }, { id: 'products' }, { id: 'brands' }, { id: 'blog' }];
}

export default async function sitemap({ id }: { id: string }): Promise<MetadataRoute.Sitemap> {
  switch (id) {
    case 'pages':
      return [
        { url: `${base}/`, lastModified: BUILD_DATE, changeFrequency: 'daily', priority: 1 },
        ...['/shop/', '/brands/', '/blog/', '/compare/', '/about/', '/faq/', '/contact/', '/shipping/', '/returns/'].map((p) => ({
          url: `${base}${p}`,
          lastModified: BUILD_DATE,
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        })),
        ...['/privacy/', '/terms/'].map((p) => ({
          url: `${base}${p}`,
          lastModified: BUILD_DATE,
          changeFrequency: 'monthly' as const,
          priority: 0.3,
        })),
      ];

    case 'categories': {
      const entries: MetadataRoute.Sitemap = [];
      for (const main of MASTER_TAXONOMY) {
        entries.push({ url: `${base}/shop/${main.slug}/`, lastModified: BUILD_DATE, changeFrequency: 'daily', priority: 0.9 });
        for (const sub of main.subcategories) {
          entries.push({ url: `${base}/shop/${main.slug}/${sub.slug}/`, lastModified: BUILD_DATE, changeFrequency: 'weekly', priority: 0.8 });
          for (const item of sub.items ?? [])
            entries.push({ url: `${base}/shop/${main.slug}/${item.slug}/`, lastModified: BUILD_DATE, changeFrequency: 'weekly', priority: 0.7 });
        }
      }
      return entries;
    }

    case 'products': {
      const seen = new Set<string>();
      const entries: MetadataRoute.Sitemap = [];
      for (const p of PRODUCTS) {
        const path = `/shop/${p.category}/${p.slug}/`;
        if (seen.has(path)) continue;
        seen.add(path);
        const img = p.images?.[0];
        entries.push({
          url: `${base}${path}`,
          lastModified: BUILD_DATE,
          changeFrequency: 'weekly',
          priority: 0.6,
          ...(img && !img.endsWith('.svg') ? { images: [img.startsWith('http') ? img : `${base}${img}`] } : {}),
        });
      }
      return entries;
    }

    case 'brands':
      return ACTIVE_BRANDS.map((b) => ({
        url: `${base}/brands/${b.slug}/`,
        lastModified: BUILD_DATE,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      }));

    case 'blog':
      return POSTS.filter((x) => GUIDE_LINKS[x.slug]?.body).map((post) => ({
        url: `${base}/blog/${post.slug}/`,
        lastModified: new Date(post.date),
        changeFrequency: 'monthly' as const,
        priority: 0.6,
        ...(BLOG_IMAGES[post.slug] ? { images: [`${base}${BLOG_IMAGES[post.slug].src}`] } : {}),
      }));

    default:
      return [];
  }
}
