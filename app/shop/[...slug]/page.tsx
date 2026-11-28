import { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { PRODUCTS, MASTER_TAXONOMY, SITE, SHOP } from '@/config/site';
import { quoteFreight } from '@/lib/shipping';
import { money } from '@/lib/order';
import { productSrcSet } from '@/lib/productImage';
import { brandOf, brandNameOf, productTrail, categoryMetaDescription, categoryTitle, productMetaDescription, productTitle, resolveCategory } from '@/lib/catalog';
import { JsonLd } from '@/components/JsonLd';
import { ShopClientView } from '@/components/ShopClientView';
import { toCard, shopScope } from '@/lib/cardProduct';
import { ProductClientActions } from '@/components/ProductClientActions';
import { ProductCard } from '@/components/ProductCard';
import { CompatibilityPanel } from '@/components/CompatibilityPanel';
import { relatedProducts } from '@/lib/compat';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CategoryLinks } from '@/components/CategoryLinks';
import { RelatedGuides } from '@/components/RelatedGuides';
import { withSocial } from '@/lib/seo';
import { productCopy } from '@/lib/productCopy';
import { FaqAccordion } from '@/components/FaqAccordion';
import { CATEGORY_FAQS } from '@/config/data/categoryFaqs';
import { isVehicle } from '@/lib/shopFilters';
import { ShieldCheck, Truck, Bike, Check, Sparkles } from 'lucide-react';

export async function generateStaticParams() {
  const paths: { slug: string[] }[] = [];

  // 1. Master Taxonomy paths
  for (const main of MASTER_TAXONOMY) {
    paths.push({ slug: [main.slug] });
    for (const sub of main.subcategories) {
      paths.push({ slug: [main.slug, sub.slug] });
      if (sub.items) {
        for (const item of sub.items) {
          paths.push({ slug: [main.slug, item.slug] });
        }
      }
    }
  }

  // 2. Product paths (accessible via /shop/category/product-slug or /shop/product-slug)
  for (const p of PRODUCTS) {
    paths.push({ slug: [p.category, p.slug] });
  }

  return paths;
}

export async function generateMetadata(props: { params: Promise<{ slug: string[] }> }): Promise<Metadata> {
  const params = await props.params;
  const slugSegments = params.slug || [];
  const lastSegment = slugSegments[slugSegments.length - 1];

  // Check if product
  const product = PRODUCTS.find((p) => p.slug === lastSegment);
  if (product) {
    return withSocial(
      { title: productTitle(product), description: productMetaDescription(product) },
      `/shop/${product.category}/${product.slug}/`,
      { image: product.images[0].endsWith('.svg') ? '/og.png' : product.images[0] }
    );
  }

  // Category / subcategory / leaf
  const node = resolveCategory(slugSegments);
  if (node) {
    return withSocial(
      { title: categoryTitle(node), description: categoryMetaDescription(node) },
      `/shop/${slugSegments.join('/')}/`,
      { image: `/images/categories/${slugSegments[0]}.webp` }
    );
  }

  return {};
}

export default async function ShopCatchAllPage(props: { params: Promise<{ slug: string[] }> }) {
  const params = await props.params;
  const slugSegments = params.slug || [];
  const lastSegment = slugSegments[slugSegments.length - 1];

  // 1. IS PRODUCT?
  const product = PRODUCTS.find((p) => p.slug === lastSegment);
  if (product) {
    // One URL per product: /shop/<category>/<slug>/. Deeper paths redirect to it instead of serving a duplicate page.
    if (slugSegments.length !== 2 || slugSegments[0] !== product.category) permanentRedirect(`/shop/${product.category}/${product.slug}/`);
    const copy = productCopy(product);
    // priceValidUntil: Google wants a date in the future - set to the end of next calendar year so the schema
    // stays valid for ~12-24 months without a redeploy. (Google needs it; Product rich results otherwise.)
    const priceValidUntil = `${new Date().getUTCFullYear() + 1}-12-31`;
    const productSchema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      ...(product.images[0].endsWith('.svg') ? {} : { image: product.images.map((src) => `https://${SITE.domain}${src}`) }),
      description: copy.summary,
      sku: product.slug,
      url: `https://${SITE.domain}/shop/${product.category}/${product.slug}/`,
      brand: { '@type': 'Brand', name: brandNameOf(product) },
      offers: {
        '@type': 'Offer',
        url: `https://${SITE.domain}/shop/${product.category}/${product.slug}/`,
        // Shipping: a representative Melbourne metro quote at the product's own price, which is also
        // the free-shipping case when the product's price already clears the threshold. Regional and
        // interstate buyers see the live quote at checkout from /api/shipping/quote.
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: quoteFreight([{ slug: product.slug, quantity: 1 }], product.price, '3000', 'VIC').shipping,
            currency: 'AUD',
          },
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'AU' },
          deliveryTime: {
            '@type': 'ShippingDeliveryTime',
            handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY' },
            transitTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 10, unitCode: 'DAY' },
          },
        },
        // Returns: 30-day consumer-change-of-mind window at merchant discretion, on top of Australian Consumer Law statutory rights.
        // The 12-month electrical warranty and 2-year frame warranty for defects are documented at /returns/.
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'AU',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: 30,
          returnMethod: 'https://schema.org/ReturnByMail',
          returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
          merchantReturnLink: `https://${SITE.domain}/returns/`,
        },
        priceCurrency: 'AUD',
        price: product.price,
        priceValidUntil,
        itemCondition: 'https://schema.org/NewCondition',
        availability: 'https://schema.org/InStock',
        seller: { '@type': 'Organization', '@id': `https://${SITE.domain}/#organization`, name: SITE.name },
      },
    };

    const trail = [...productTrail(product), { name: product.name, href: `/shop/${product.category}/${product.slug}/` }];
    const brand = brandOf(product);

    return (
      <>
        <JsonLd data={productSchema} />

        <div className="bg-slate-950 text-slate-100 min-h-screen py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Breadcrumbs items={trail} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-800 aspect-[4/3] overflow-hidden">
                  <img src={product.images[0]} srcSet={productSrcSet(product.images[0])} sizes="(min-width: 1024px) 58vw, 100vw" alt={product.name} width={1200} height={900} fetchPriority="high" className="h-full w-full object-contain" />
                </div>
                {product.images.length > 1 && (
                  <div className="grid grid-cols-3 gap-3">
                    {product.images.map((img, idx) => (
                      <div key={idx} className="bg-white rounded-xl border border-slate-800 p-2 aspect-[4/3] overflow-hidden flex items-center justify-center">
                        <img src={img} alt={`${product.name} ${idx + 1}`} className="object-contain max-h-full" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div>
                  <span className="inline-block px-3 py-1 bg-emerald-700/20 border border-emerald-500/30 text-emerald-400 font-extrabold text-[11px] uppercase tracking-wider rounded-md mb-2">
                    {product.badge}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-black text-white">{product.name}</h1>
                  <div className="text-2xl font-black text-emerald-400 mt-2">{money(product.price)}</div>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed border-y border-slate-800 py-4">
                  {copy.summary}
                </p>

                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold">
                  {trail.slice(2, -1).map((t) => (
                    <li key={t.href}><Link prefetch={false} href={t.href} className="inline-block py-2 text-emerald-400 hover:text-emerald-300">More in {t.name} &rarr;</Link></li>
                  ))}
                  {brand && <li><Link prefetch={false} href={`/brands/${brand.slug}/`} className="inline-block py-2 text-emerald-400 hover:text-emerald-300">More from {brand.name} &rarr;</Link></li>}
                </ul>

                {/* Filter Pills */}
                {product.filters && (
                  <div className="flex flex-wrap gap-2 text-xs">
                    {product.filters.motorType && (
                      <span className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-emerald-400 rounded-lg font-bold">
                        ⚡ Motor: {product.filters.motorType}
                      </span>
                    )}
                    {product.filters.sensorType && (
                      <span className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg font-medium">
                        ⚙️ Sensor: {product.filters.sensorType}
                      </span>
                    )}
                    {product.filters.compliance && (
                      <span className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg font-medium">
                        ✓ {product.filters.compliance}
                      </span>
                    )}
                  </div>
                )}

                <ProductClientActions product={product} />

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Free Express Courier Freight across VIC & Metro AU over $1,500</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>2-Year Frame Warranty & 12-Month Electrical Warranty</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>
                      Save 10% when paying via Cryptocurrency (BTC/USDT){' '}
                      <Link prefetch={false} href="/blog/cryptocurrency-ebike-buying-discount-guide/" className="font-bold text-emerald-400 underline hover:text-emerald-300">How it works</Link>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <CompatibilityPanel product={product} isPart={!isVehicle(product)} />

            <section aria-labelledby="about-heading" className="mt-12 rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8">
              <h2 id="about-heading" className="mb-4 text-xl font-extrabold text-white">About the {product.name}</h2>
              <div className="grid gap-8 lg:grid-cols-3">
                <div className="space-y-4 text-sm leading-relaxed text-slate-300 lg:col-span-2">
                  {copy.paragraphs.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
                <aside className="space-y-5">
                  {copy.highlights.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-emerald-400">Stated in the model name</h3>
                      <dl className="space-y-1.5 text-xs">
                        {copy.highlights.map((h) => (
                          <div key={h.label} className="flex justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
                            <dt className="text-slate-400">{h.label}</dt>
                            <dd className="text-right font-bold text-white">{h.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                  {copy.alternatives.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-emerald-400">Similar options</h3>
                      <ul className="space-y-1.5 text-xs">
                        {copy.alternatives.map((a) => (
                          <li key={a.slug}>
                            <Link prefetch={false} href={`/shop/${a.category}/${a.slug}/`} className="block rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-semibold text-slate-200 hover:border-emerald-500 hover:text-emerald-400">
                              {a.name} <span className="text-slate-400">· {money(a.price)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </aside>
              </div>
            </section>

            {isVehicle(product) && (
            <div className="mt-16 bg-slate-900 border border-slate-800 rounded-2xl p-8">
              <h2 className="text-xl font-extrabold text-white mb-6 border-b border-slate-800 pb-4 flex items-center gap-2">
                <Bike className="w-5 h-5 text-emerald-400" />
                <span>Technical Specifications - {product.name}</span>
              </h2>

              {product.verified ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium">
                    {(
                      [
                        ['Motor', product.specs.motor],
                        ['Battery', product.specs.battery],
                        ['Claimed range', product.specs.range],
                        ['Assisted top speed', product.specs.topSpeed],
                        ['Brakes', product.specs.brakes],
                        ['Weight', product.specs.weight],
                        ['Payload / load limit', product.specs.payload],
                        ['Frame', product.specs.frame],
                        ['Gears', product.specs.gears],
                      ] as [string, string][]
                    )
                      .filter(([, value]) => value)
                      .map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-4 p-3 bg-slate-950 rounded-lg border border-slate-800/80">
                          <span className="text-slate-400 shrink-0">{label}:</span>
                          <span className="text-white font-bold text-right">{value}</span>
                        </div>
                      ))}
                  </div>
                  <div className="mt-5 space-y-2 text-[11px] leading-relaxed text-slate-400">
                    {product.verified.note && <p>{product.verified.note}</p>}
                    <p>
                      Verified {product.verified.checked} against{' '}
                      {product.verified.sources.map((src, i) => (
                        <span key={src.url}>
                          {i > 0 && ', '}
                          <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline hover:text-emerald-300">
                            {src.label}
                          </a>
                        </span>
                      ))}
                      . Manufacturers can change specifications by model year and market.
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-sm leading-relaxed text-slate-300">
                  {copy.specNotice}
                  <Link prefetch={false} href="/contact/" className="ml-1 font-bold text-emerald-400 underline hover:text-emerald-300">
                    Ask about this model
                  </Link>
                </p>
              )}
            </div>
            )}

            {/* Related Products Grid */}
            <div className="mt-16">
              <div className="flex items-center justify-between mb-8 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Cross-Catalog Recommendations</span>
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-white mt-1">{isVehicle(product) ? 'Compatible Parts & Related Models' : 'Compatible Models & Related Parts'}</h2>
                </div>
                <Link prefetch={false} href="/shop/" className="text-xs font-bold text-emerald-400 hover:text-emerald-300">
                  Explore Full Catalog ({PRODUCTS.length}) &rarr;
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {relatedProducts(product, !isVehicle(product))
                  .map((relProduct) => (
                    <ProductCard key={relProduct.slug} product={toCard(relProduct)} />
                  ))}
              </div>
            </div>
          </div>
        </div>
        <RelatedGuides category={product.category} sub={product.subcategory} seed={product.slug} />
      </>
    );
  }

  // 2. IS TAXONOMY CATEGORY / SUBCATEGORY?
  const targetCategorySlug = slugSegments[0];
  const targetSubcategorySlug = slugSegments[1];

  const mainCategory = MASTER_TAXONOMY.find((m) => m.slug === targetCategorySlug);
  const categoryNode = resolveCategory(slugSegments);
  if (!mainCategory || !categoryNode) {
    notFound();
  }

  const catTrail = [
    { name: 'Home', href: '/' },
    { name: 'Shop', href: '/shop/' },
    { name: mainCategory.name, href: `/shop/${mainCategory.slug}/` },
    ...(categoryNode.sub ? [{ name: categoryNode.name, href: `/shop/${slugSegments.join('/')}/` }] : []),
  ];

  const faqSlug = categoryNode.leaf?.slug || categoryNode.sub?.slug || mainCategory.slug;
  const faqs = CATEGORY_FAQS[faqSlug];

  return (
    <>
      {faqs && faqs.length >= 2 && (
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }} />
      )}
      <div className="bg-slate-950 text-white min-h-screen pb-20">
        <div className="bg-slate-900 border-b border-slate-800 py-12 px-4 text-center">
          <div className="max-w-4xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Master EV Collection
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-white">{categoryNode.name}</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">{categoryNode.description}</p>
          </div>
        </div>

        <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-8">
          <Breadcrumbs items={catTrail} />
        </div>
        <CategoryLinks categorySlug={mainCategory.slug} subSlug={categoryNode.sub?.slug} />

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ShopClientView initialCategory={targetSubcategorySlug || targetCategorySlug} scope={shopScope(targetSubcategorySlug || targetCategorySlug)} />
        </div>

        <RelatedGuides category={mainCategory.slug} sub={categoryNode.sub?.slug} seed={targetSubcategorySlug || targetCategorySlug} />

        {faqs && faqs.length > 0 && (
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
            <div className="text-center mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">FAQ</span>
              <h2 className="text-2xl sm:text-3xl font-black text-white mt-2">{categoryNode.name} — Frequently Asked Questions</h2>
            </div>
            <FaqAccordion items={faqs} />
          </div>
        )}
      </div>
    </>
  );
}
