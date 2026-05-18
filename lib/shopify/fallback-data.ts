import { DEFAULT_OPTION } from "lib/constants";
import {
  homepageSubheading,
  storeDescription,
  storeMerchandisingCopy,
  storeName,
  storeTagline,
} from "lib/store-config";
import {
  Cart,
  Collection,
  Image,
  Menu,
  Page,
  Product,
  ProductVariant,
} from "./types";

export type FallbackCartLine = {
  merchandiseId: string;
  quantity: number;
};

export const FALLBACK_CART_COOKIE = "fallbackCart";
export const FALLBACK_CART_ID = "fallback-cart";

const FALLBACK_VARIANT_PREFIX = "fallback-variant-";
const FALLBACK_LINE_PREFIX = "fallback-line-";
const defaultCurrencyCode = "USD";
const imageDimensions = {
  width: 1600,
  height: 1600,
};

const createMoney = (
  amount: string,
  currencyCode: string = defaultCurrencyCode,
) => ({
  amount,
  currencyCode,
});

const formatAmount = (amount: number) => amount.toFixed(2);

const createImage = (url: string, altText: string): Image => ({
  url,
  altText,
  ...imageDimensions,
});

const createVariant = (
  productId: string,
  price: string,
  currencyCode: string,
): ProductVariant => ({
  id: `${FALLBACK_VARIANT_PREFIX}${productId}`,
  title: DEFAULT_OPTION,
  availableForSale: true,
  selectedOptions: [{ name: "Title", value: DEFAULT_OPTION }],
  price: createMoney(price, currencyCode),
});

const createProduct = ({
  id,
  handle,
  title,
  description,
  price,
  currencyCode,
  imageUrl,
  imageAlt,
  updatedAt,
}: {
  id: string;
  handle: string;
  title: string;
  description: string;
  price: string;
  currencyCode: string;
  imageUrl: string;
  imageAlt: string;
  updatedAt: string;
}): Product => {
  const image = createImage(imageUrl, imageAlt);
  const variant = createVariant(id, price, currencyCode);

  return {
    id: `fallback-product-${id}`,
    handle,
    availableForSale: true,
    title,
    description,
    descriptionHtml: `<p>${description}</p>`,
    options: [
      {
        id: `fallback-option-${id}`,
        name: "Title",
        values: [DEFAULT_OPTION],
      },
    ],
    priceRange: {
      maxVariantPrice: createMoney(price, currencyCode),
      minVariantPrice: createMoney(price, currencyCode),
    },
    variants: [variant],
    featuredImage: image,
    images: [image],
    seo: {
      title: `${title} | ${storeName}`,
      description,
    },
    tags: [],
    updatedAt,
  };
};

export const fallbackProducts: Product[] = [
  createProduct({
    id: "1",
    handle: "stylish-leash",
    title: "Stylish Urban Leash",
    description:
      "A sleek and durable leash made from eco-friendly materials. Designed for comfort during long walks in the city, combining modern style with functionality.",
    price: "48.00",
    currencyCode: "USD",
    imageUrl:
      "https://pnfjajqha7vht6gv.public.blob.vercel-storage.com/stores/e032cbaa-062e-4c85-acd1-2e636b336827/products/stylish-leash.webp",
    imageAlt:
      "A stylish urban dog leash displayed on a wooden park bench with a dog running in the background.",
    updatedAt: "2026-05-18T00:00:00.000Z",
  }),
  createProduct({
    id: "2",
    handle: "durable-harness",
    title: "Durable All-Day Harness",
    description:
      "This harness provides a secure fit while ensuring comfort for all-day wear. Perfect for adventurous pups who love to explore the city.",
    price: "55.00",
    currencyCode: "USD",
    imageUrl:
      "https://pnfjajqha7vht6gv.public.blob.vercel-storage.com/stores/e032cbaa-062e-4c85-acd1-2e636b336827/products/durable-harness.webp",
    imageAlt:
      "A durable dog harness showcased on a concrete walking path, with a playful dog running and people walking in the background.",
    updatedAt: "2026-05-17T00:00:00.000Z",
  }),
  createProduct({
    id: "3",
    handle: "eco-friendly-waste-bag",
    title: "Eco-Friendly Waste Bag Dispenser",
    description:
      "Convenient and stylish, this waste bag dispenser blends seamlessly with your dog-walking routine while being gentle on the planet.",
    price: "16.00",
    currencyCode: "USD",
    imageUrl:
      "https://pnfjajqha7vht6gv.public.blob.vercel-storage.com/stores/e032cbaa-062e-4c85-acd1-2e636b336827/products/eco-friendly-waste-bag.webp",
    imageAlt:
      "An eco-friendly waste bag dispenser hanging from a stylish dog leash under a tree in a city park.",
    updatedAt: "2026-05-16T00:00:00.000Z",
  }),
  createProduct({
    id: "4",
    handle: "reflective-collar",
    title: "Reflective Safety Collar",
    description:
      "Stay safe during nighttime walks with this reflective collar designed to keep your dog visible and stylish, combining safety and sleek design.",
    price: "25.00",
    currencyCode: "USD",
    imageUrl:
      "https://pnfjajqha7vht6gv.public.blob.vercel-storage.com/stores/e032cbaa-062e-4c85-acd1-2e636b336827/products/reflective-collar.webp",
    imageAlt:
      "A reflective collar glistening in the evening light on a dog during an evening stroll.",
    updatedAt: "2026-05-15T00:00:00.000Z",
  }),
];

const collectionMap = new Map<string, Product[]>([
  ["city-walk-essentials", fallbackProducts],
  ["hidden-homepage-featured-items", fallbackProducts.slice(0, 3)],
  ["hidden-homepage-carousel", fallbackProducts],
]);

const createCollection = ({
  handle,
  title,
  description,
  path,
}: {
  handle: string;
  title: string;
  description: string;
  path: string;
}): Collection => ({
  handle,
  title,
  description,
  path,
  seo: {
    title,
    description,
  },
  updatedAt: fallbackProducts[0]?.updatedAt || new Date().toISOString(),
});

const hiddenCollections = [
  createCollection({
    handle: "hidden-homepage-featured-items",
    title: `${storeName} Featured`,
    description: homepageSubheading,
    path: "/search",
  }),
  createCollection({
    handle: "hidden-homepage-carousel",
    title: `${storeName} Carousel`,
    description: storeMerchandisingCopy,
    path: "/search",
  }),
];

export const fallbackCollections: Collection[] = [
  createCollection({
    handle: "",
    title: "All",
    description: "All products",
    path: "/search",
  }),
  createCollection({
    handle: "city-walk-essentials",
    title: "City Walk Essentials",
    description:
      "Durable, lightweight dog walking gear designed for city streets and daily routines.",
    path: "/search/city-walk-essentials",
  }),
];

const fallbackCollectionLookup = new Map<string, Collection>(
  [...fallbackCollections, ...hiddenCollections].map((collection) => [
    collection.handle,
    collection,
  ]),
);

const aboutPage: Page = {
  id: "fallback-page-about",
  title: `About ${storeName}`,
  handle: "about",
  body: `<p>${storeName} curates modern dog walking essentials that balance clean design, reliable durability, and everyday comfort.</p><p>${storeTagline} Our local demo catalog highlights lightweight favorites built for city sidewalks, neighborhood parks, and owners who care about how their gear looks and performs.</p>`,
  bodySummary: storeDescription,
  seo: {
    title: `About ${storeName}`,
    description: storeDescription,
  },
  createdAt: "2026-05-18T00:00:00.000Z",
  updatedAt: "2026-05-18T00:00:00.000Z",
};

export const fallbackPages: Page[] = [aboutPage];

const fallbackPageLookup = new Map<string, Page>(
  fallbackPages.map((page) => [page.handle, page]),
);

export const getFallbackCollection = (handle: string) =>
  fallbackCollectionLookup.get(handle);

export const getFallbackMenu = (handle: string): Menu[] => {
  if (handle === "next-js-frontend-header-menu") {
    return [
      { title: "Shop All", path: "/search" },
      { title: "Leashes", path: "/search?q=leash" },
      { title: "Harnesses", path: "/search?q=harness" },
    ];
  }

  if (handle === "next-js-frontend-footer-menu") {
    return [
      { title: "Shop All", path: "/search" },
      { title: "Night Walk Safety", path: "/search?q=reflective" },
      { title: "About", path: "/about" },
    ];
  }

  return [];
};

export const getFallbackPage = (handle: string) =>
  fallbackPageLookup.get(handle);

const sortFallbackProducts = (
  products: Product[],
  sortKey?: string,
  reverse?: boolean,
) => {
  const sortedProducts = [...products];

  if (sortKey === "PRICE") {
    sortedProducts.sort(
      (a, b) =>
        Number(a.priceRange.minVariantPrice.amount) -
        Number(b.priceRange.minVariantPrice.amount),
    );
  }

  if (sortKey === "CREATED_AT") {
    sortedProducts.sort(
      (a, b) =>
        new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
    );
  }

  if (reverse) {
    sortedProducts.reverse();
  }

  return sortedProducts;
};

export const getFallbackProducts = ({
  collection,
  query,
  reverse,
  sortKey,
}: {
  collection?: string;
  query?: string;
  reverse?: boolean;
  sortKey?: string;
}) => {
  const normalizedQuery = query?.trim().toLowerCase();
  const collectionProducts = collection
    ? collectionMap.get(collection) || []
    : fallbackProducts;

  const filteredProducts = normalizedQuery
    ? collectionProducts.filter((product) =>
        [product.title, product.description, product.handle].some((field) =>
          field.toLowerCase().includes(normalizedQuery),
        ),
      )
    : collectionProducts;

  return sortFallbackProducts(filteredProducts, sortKey, reverse);
};

export const getFallbackProduct = (handle: string) =>
  fallbackProducts.find((product) => product.handle === handle);

export const getFallbackProductRecommendations = (productId: string) =>
  fallbackProducts.filter((product) => product.id !== productId).slice(0, 3);

export const getFallbackProductByVariantId = (merchandiseId: string) =>
  fallbackProducts.find((product) =>
    product.variants.some((variant) => variant.id === merchandiseId),
  );

export const isFallbackVariantId = (id: string) =>
  id.startsWith(FALLBACK_VARIANT_PREFIX);

export const createFallbackLineId = (merchandiseId: string) =>
  `${FALLBACK_LINE_PREFIX}${merchandiseId}`;

export const isFallbackLineId = (id: string) =>
  id.startsWith(FALLBACK_LINE_PREFIX);

export const isFallbackCartId = (id?: string) => id === FALLBACK_CART_ID;

export const buildFallbackCart = (cartLines: FallbackCartLine[]): Cart => {
  const lines = cartLines.flatMap((line) => {
    const product = getFallbackProductByVariantId(line.merchandiseId);
    const variant = product?.variants.find(
      (productVariant) => productVariant.id === line.merchandiseId,
    );

    if (!product || !variant || line.quantity <= 0) {
      return [];
    }

    return [
      {
        id: createFallbackLineId(line.merchandiseId),
        quantity: line.quantity,
        cost: {
          totalAmount: createMoney(
            formatAmount(Number(variant.price.amount) * line.quantity),
            variant.price.currencyCode,
          ),
        },
        merchandise: {
          id: variant.id,
          title: variant.title,
          selectedOptions: variant.selectedOptions,
          product: {
            id: product.id,
            handle: product.handle,
            title: product.title,
            featuredImage: product.featuredImage,
          },
        },
      },
    ];
  });

  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  const currencyCode =
    lines[0]?.cost.totalAmount.currencyCode || defaultCurrencyCode;
  const totalAmount = formatAmount(
    lines.reduce((sum, line) => sum + Number(line.cost.totalAmount.amount), 0),
  );

  return {
    id: FALLBACK_CART_ID,
    checkoutUrl: "/",
    totalQuantity,
    lines,
    cost: {
      subtotalAmount: createMoney(totalAmount, currencyCode),
      totalAmount: createMoney(totalAmount, currencyCode),
      totalTaxAmount: createMoney("0.00", currencyCode),
    },
  };
};
