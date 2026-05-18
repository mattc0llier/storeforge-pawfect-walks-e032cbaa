import Link from "next/link";

import FooterMenu from "components/layout/footer-menu";
import LogoSquare from "components/logo-square";
import { getMenu } from "lib/shopify";
import {
  storeMerchandisingCopy,
  storeName,
  storeTagline,
} from "lib/store-config";
import { Suspense } from "react";

export default async function Footer() {
  const currentYear = new Date().getFullYear();
  const copyrightDate = currentYear.toString();
  const skeleton = "h-6 w-full animate-pulse rounded-sm bg-slate-200";
  const menu = await getMenu("next-js-frontend-footer-menu");
  const copyrightName = storeName;

  return (
    <footer className="text-sm text-slate-600">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 border-t border-slate-200 px-6 py-12 text-sm md:flex-row md:gap-12 md:px-4 min-[1320px]:px-0">
        <div className="max-w-sm">
          <Link
            className="flex items-center gap-2 text-slate-900 md:pt-1"
            href="/"
          >
            <LogoSquare size="sm" />
            <span className="uppercase tracking-[0.22em]">{storeName}</span>
          </Link>
          <p className="mt-4 leading-6">
            {storeTagline} Thoughtful dog walking gear designed for everyday
            city adventures.
          </p>
        </div>
        <Suspense
          fallback={
            <div className="flex h-[188px] w-[200px] flex-col gap-2">
              <div className={skeleton} />
              <div className={skeleton} />
              <div className={skeleton} />
              <div className={skeleton} />
              <div className={skeleton} />
              <div className={skeleton} />
            </div>
          }
        >
          <FooterMenu menu={menu} />
        </Suspense>
        <div className="md:ml-auto">
          <Link
            className="flex h-10 w-max items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-xs font-medium text-slate-900 transition hover:border-orange-500 hover:text-orange-600"
            aria-label="Shop all walking essentials"
            href="/search"
          >
            Shop walking essentials
          </Link>
        </div>
      </div>
      <div className="border-t border-slate-200 py-6 text-sm">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-3 px-4 md:flex-row md:px-4 min-[1320px]:px-0">
          <p>
            &copy; {copyrightDate} {copyrightName}
            {copyrightName.length && !copyrightName.endsWith(".")
              ? "."
              : ""}{" "}
            All rights reserved.
          </p>
          <p className="max-w-xl text-center md:ml-auto md:text-right">
            {storeMerchandisingCopy}
          </p>
        </div>
      </div>
    </footer>
  );
}
