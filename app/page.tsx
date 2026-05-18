import { Carousel } from "components/carousel";
import { ThreeItemGrid } from "components/grid/three-items";
import Footer from "components/layout/footer";
import {
  heroProductHandle,
  heroProductName,
  homepageHeadline,
  homepageSubheading,
  storeDescription,
  storeTagline,
} from "lib/store-config";
import Link from "next/link";

export const metadata = {
  description: storeDescription,
  openGraph: {
    type: "website",
    description: storeDescription,
  },
};

export default function HomePage() {
  const hasShopifyStorefront = Boolean(
    process.env.SHOPIFY_STORE_DOMAIN &&
      process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN,
  );
  const primaryCtaHref = hasShopifyStorefront
    ? "/search"
    : `/product/${heroProductHandle}`;
  const primaryCtaLabel = hasShopifyStorefront
    ? "Shop walking essentials"
    : "Shop the hero product";

  return (
    <>
      <section className="mx-auto flex max-w-(--breakpoint-2xl) flex-col gap-10 px-4 pb-10 pt-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-orange-500">
            {storeTagline}
          </p>
          <h1 className="mt-4 text-5xl font-semibold tracking-tight text-slate-900 sm:text-6xl">
            {homepageHeadline}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">
            {homepageSubheading}
          </p>
        </div>
        <div className="max-w-md rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
            Featured Product
          </p>
          <p className="mt-3 text-2xl font-semibold text-slate-900">
            {heroProductName}
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Eco-friendly materials, lightweight comfort, and a clean silhouette
            built for everyday city walks.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={primaryCtaHref}
              className="inline-flex items-center rounded-full bg-orange-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-orange-600"
            >
              {primaryCtaLabel}
            </Link>
            <Link
              href="/search"
              className="inline-flex items-center rounded-full border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-orange-500 hover:text-orange-600"
            >
              Browse all essentials
            </Link>
          </div>
        </div>
      </section>
      <ThreeItemGrid />
      <section className="mx-auto max-w-(--breakpoint-2xl) px-4 pb-2 pt-8">
        <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-orange-500">
              Curated Selection
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              Modern gear made for durable urban walks.
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-slate-600">
            Lightweight leashes, harnesses, collars, and carry-first accessories
            chosen for clean design and everyday reliability.
          </p>
        </div>
      </section>
      <Carousel />
      <Footer />
    </>
  );
}
