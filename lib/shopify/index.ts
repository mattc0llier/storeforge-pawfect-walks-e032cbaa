import {
  HIDDEN_PRODUCT_TAG,
  SHOPIFY_GRAPHQL_API_ENDPOINT,
  TAGS,
} from "lib/constants";
import { isShopifyError } from "lib/type-guards";
import { ensureStartsWith } from "lib/utils";
import {
  unstable_cacheLife as cacheLife,
  unstable_cacheTag as cacheTag,
  revalidateTag,
} from "next/cache";
import { cookies, headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  buildFallbackCart,
  createFallbackLineId,
  FALLBACK_CART_COOKIE,
  FALLBACK_CART_ID,
  fallbackCollections,
  fallbackPages,
  getFallbackCollection,
  getFallbackMenu,
  getFallbackPage,
  getFallbackProduct,
  getFallbackProductByVariantId,
  getFallbackProductRecommendations,
  getFallbackProducts,
  isFallbackCartId,
  isFallbackLineId,
  isFallbackVariantId,
  type FallbackCartLine,
} from "./fallback-data";
import {
  addToCartMutation,
  createCartMutation,
  editCartItemsMutation,
  removeFromCartMutation,
} from "./mutations/cart";
import { getCartQuery } from "./queries/cart";
import {
  getCollectionProductsQuery,
  getCollectionQuery,
  getCollectionsQuery,
} from "./queries/collection";
import { getMenuQuery } from "./queries/menu";
import { getPageQuery, getPagesQuery } from "./queries/page";
import {
  getProductQuery,
  getProductRecommendationsQuery,
  getProductsQuery,
} from "./queries/product";
import {
  Cart,
  Collection,
  Connection,
  Image,
  Menu,
  Page,
  Product,
  ShopifyAddToCartOperation,
  ShopifyCart,
  ShopifyCartOperation,
  ShopifyCollection,
  ShopifyCollectionOperation,
  ShopifyCollectionProductsOperation,
  ShopifyCollectionsOperation,
  ShopifyCreateCartOperation,
  ShopifyMenuOperation,
  ShopifyPageOperation,
  ShopifyPagesOperation,
  ShopifyProduct,
  ShopifyProductOperation,
  ShopifyProductRecommendationsOperation,
  ShopifyProductsOperation,
  ShopifyRemoveFromCartOperation,
  ShopifyUpdateCartOperation,
} from "./types";

const domain = process.env.SHOPIFY_STORE_DOMAIN
  ? ensureStartsWith(process.env.SHOPIFY_STORE_DOMAIN, "https://")
  : "";
const endpoint = domain ? `${domain}${SHOPIFY_GRAPHQL_API_ENDPOINT}` : "";
const key = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN || "";
const isShopifyConfigured = Boolean(endpoint && key);

type ExtractVariables<T> = T extends { variables: object }
  ? T["variables"]
  : never;

const normalizeFallbackCartLines = (cartLines: FallbackCartLine[]) =>
  cartLines
    .filter(
      (line) =>
        line.merchandiseId &&
        line.quantity > 0 &&
        getFallbackProductByVariantId(line.merchandiseId),
    )
    .map((line) => ({
      merchandiseId: line.merchandiseId,
      quantity: line.quantity,
    }));

async function readFallbackCartLines(): Promise<FallbackCartLine[]> {
  const fallbackCartCookie = (await cookies()).get(FALLBACK_CART_COOKIE)?.value;

  if (!fallbackCartCookie) {
    return [];
  }

  try {
    return normalizeFallbackCartLines(
      JSON.parse(fallbackCartCookie) as FallbackCartLine[],
    );
  } catch {
    return [];
  }
}

async function writeFallbackCartLines(cartLines: FallbackCartLine[]) {
  const cookieStore = await cookies();
  const normalizedCartLines = normalizeFallbackCartLines(cartLines);

  if (normalizedCartLines.length) {
    cookieStore.set(FALLBACK_CART_COOKIE, JSON.stringify(normalizedCartLines), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  } else {
    cookieStore.delete(FALLBACK_CART_COOKIE);
  }

  cookieStore.set("cartId", FALLBACK_CART_ID, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
}

async function getOrCreateShopifyCartId(cartId?: string) {
  if (cartId && !isFallbackCartId(cartId)) {
    return cartId;
  }

  const cart = await createCart();

  if (!cart.id) {
    throw new Error("Unable to create Shopify cart");
  }

  (await cookies()).set("cartId", cart.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  return cart.id;
}

function shouldUseFallbackCart({
  lineIds = [],
  merchandiseIds = [],
}: {
  lineIds?: string[];
  merchandiseIds?: string[];
}) {
  return (
    !isShopifyConfigured ||
    lineIds.some((lineId) => isFallbackLineId(lineId)) ||
    merchandiseIds.some((merchandiseId) => isFallbackVariantId(merchandiseId))
  );
}

export async function shopifyFetch<T>({
  headers,
  query,
  variables,
}: {
  headers?: HeadersInit;
  query: string;
  variables?: ExtractVariables<T>;
}): Promise<{ status: number; body: T } | never> {
  try {
    if (!isShopifyConfigured) {
      throw new Error("Shopify environment variables are not configured");
    }

    const result = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": key,
        ...headers,
      },
      body: JSON.stringify({
        ...(query && { query }),
        ...(variables && { variables }),
      }),
    });

    const body = await result.json();

    if (body.errors) {
      throw body.errors[0];
    }

    return {
      status: result.status,
      body,
    };
  } catch (e) {
    if (isShopifyError(e)) {
      throw {
        cause: e.cause?.toString() || "unknown",
        status: e.status || 500,
        message: e.message,
        query,
      };
    }

    throw {
      error: e,
      query,
    };
  }
}

const removeEdgesAndNodes = <T>(array: Connection<T>): T[] => {
  return array.edges.map((edge) => edge?.node);
};

const reshapeCart = (cart: ShopifyCart): Cart => {
  if (!cart.cost?.totalTaxAmount) {
    cart.cost.totalTaxAmount = {
      amount: "0.0",
      currencyCode: cart.cost.totalAmount.currencyCode,
    };
  }

  return {
    ...cart,
    lines: removeEdgesAndNodes(cart.lines),
  };
};

const reshapeCollection = (
  collection: ShopifyCollection,
): Collection | undefined => {
  if (!collection) {
    return undefined;
  }

  return {
    ...collection,
    path: `/search/${collection.handle}`,
  };
};

const reshapeCollections = (collections: ShopifyCollection[]) => {
  const reshapedCollections = [];

  for (const collection of collections) {
    if (collection) {
      const reshapedCollection = reshapeCollection(collection);

      if (reshapedCollection) {
        reshapedCollections.push(reshapedCollection);
      }
    }
  }

  return reshapedCollections;
};

const reshapeImages = (images: Connection<Image>, productTitle: string) => {
  const flattened = removeEdgesAndNodes(images);

  return flattened.map((image) => {
    const filename = image.url.match(/.*\/(.*)\..*/)?.[1];
    return {
      ...image,
      altText: image.altText || `${productTitle} - ${filename}`,
    };
  });
};

const reshapeProduct = (
  product: ShopifyProduct,
  filterHiddenProducts: boolean = true,
) => {
  if (
    !product ||
    (filterHiddenProducts && product.tags.includes(HIDDEN_PRODUCT_TAG))
  ) {
    return undefined;
  }

  const { images, variants, ...rest } = product;

  return {
    ...rest,
    images: reshapeImages(images, product.title),
    variants: removeEdgesAndNodes(variants),
  };
};

const reshapeProducts = (products: ShopifyProduct[]) => {
  const reshapedProducts = [];

  for (const product of products) {
    if (product) {
      const reshapedProduct = reshapeProduct(product);

      if (reshapedProduct) {
        reshapedProducts.push(reshapedProduct);
      }
    }
  }

  return reshapedProducts;
};

export async function createCart(): Promise<Cart> {
  if (!isShopifyConfigured) {
    return buildFallbackCart([]);
  }

  const res = await shopifyFetch<ShopifyCreateCartOperation>({
    query: createCartMutation,
  });

  return reshapeCart(res.body.data.cartCreate.cart);
}

export async function addToCart(
  lines: { merchandiseId: string; quantity: number }[],
): Promise<Cart> {
  const cartId = (await cookies()).get("cartId")?.value;

  if (
    shouldUseFallbackCart({
      merchandiseIds: lines.map((line) => line.merchandiseId),
    })
  ) {
    const fallbackCartLines = await readFallbackCartLines();
    const quantities = new Map(
      fallbackCartLines.map((line) => [line.merchandiseId, line.quantity]),
    );

    for (const line of lines) {
      if (!getFallbackProductByVariantId(line.merchandiseId)) {
        continue;
      }

      quantities.set(
        line.merchandiseId,
        (quantities.get(line.merchandiseId) || 0) + line.quantity,
      );
    }

    const updatedFallbackCartLines = Array.from(
      quantities,
      ([merchandiseId, quantity]) => ({
        merchandiseId,
        quantity,
      }),
    );

    await writeFallbackCartLines(updatedFallbackCartLines);
    return buildFallbackCart(updatedFallbackCartLines);
  }

  const res = await shopifyFetch<ShopifyAddToCartOperation>({
    query: addToCartMutation,
    variables: {
      cartId: await getOrCreateShopifyCartId(cartId),
      lines,
    },
  });
  return reshapeCart(res.body.data.cartLinesAdd.cart);
}

export async function removeFromCart(lineIds: string[]): Promise<Cart> {
  const cartId = (await cookies()).get("cartId")?.value;

  if (shouldUseFallbackCart({ lineIds })) {
    const updatedFallbackCartLines = (await readFallbackCartLines()).filter(
      (line) => !lineIds.includes(createFallbackLineId(line.merchandiseId)),
    );

    await writeFallbackCartLines(updatedFallbackCartLines);
    return buildFallbackCart(updatedFallbackCartLines);
  }

  const res = await shopifyFetch<ShopifyRemoveFromCartOperation>({
    query: removeFromCartMutation,
    variables: {
      cartId: cartId!,
      lineIds,
    },
  });

  return reshapeCart(res.body.data.cartLinesRemove.cart);
}

export async function updateCart(
  lines: { id: string; merchandiseId: string; quantity: number }[],
): Promise<Cart> {
  const cartId = (await cookies()).get("cartId")?.value;

  if (
    shouldUseFallbackCart({
      lineIds: lines.map((line) => line.id),
      merchandiseIds: lines.map((line) => line.merchandiseId),
    })
  ) {
    const quantities = new Map(
      (await readFallbackCartLines()).map((line) => [
        line.merchandiseId,
        line.quantity,
      ]),
    );

    for (const line of lines) {
      if (!getFallbackProductByVariantId(line.merchandiseId)) {
        continue;
      }

      if (line.quantity <= 0) {
        quantities.delete(line.merchandiseId);
        continue;
      }

      quantities.set(line.merchandiseId, line.quantity);
    }

    const updatedFallbackCartLines = Array.from(
      quantities,
      ([merchandiseId, quantity]) => ({
        merchandiseId,
        quantity,
      }),
    );

    await writeFallbackCartLines(updatedFallbackCartLines);
    return buildFallbackCart(updatedFallbackCartLines);
  }

  const res = await shopifyFetch<ShopifyUpdateCartOperation>({
    query: editCartItemsMutation,
    variables: {
      cartId: cartId!,
      lines,
    },
  });

  return reshapeCart(res.body.data.cartLinesUpdate.cart);
}

export async function getCart(): Promise<Cart | undefined> {
  "use cache: private";
  cacheTag(TAGS.cart);
  cacheLife("seconds");

  const cartId = (await cookies()).get("cartId")?.value;
  const fallbackCartLines = await readFallbackCartLines();

  if (!isShopifyConfigured) {
    if (!cartId && !fallbackCartLines.length) {
      return undefined;
    }

    return buildFallbackCart(fallbackCartLines);
  }

  if (!cartId || isFallbackCartId(cartId)) {
    return undefined;
  }

  const res = await shopifyFetch<ShopifyCartOperation>({
    query: getCartQuery,
    variables: { cartId: cartId! },
  });

  // Old carts becomes `null` when you checkout.
  if (!res.body.data.cart) {
    return undefined;
  }

  return reshapeCart(res.body.data.cart);
}

export async function getCollection(
  handle: string,
): Promise<Collection | undefined> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("days");

  if (!isShopifyConfigured) {
    return getFallbackCollection(handle);
  }

  const res = await shopifyFetch<ShopifyCollectionOperation>({
    query: getCollectionQuery,
    variables: {
      handle,
    },
  });

  return reshapeCollection(res.body.data.collection);
}

export async function getCollectionProducts({
  collection,
  reverse,
  sortKey,
}: {
  collection: string;
  reverse?: boolean;
  sortKey?: string;
}): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.collections, TAGS.products);
  cacheLife("days");

  if (!isShopifyConfigured) {
    return getFallbackProducts({
      collection,
      reverse,
      sortKey,
    });
  }

  const res = await shopifyFetch<ShopifyCollectionProductsOperation>({
    query: getCollectionProductsQuery,
    variables: {
      handle: collection,
      reverse,
      sortKey: sortKey === "CREATED_AT" ? "CREATED" : sortKey,
    },
  });

  if (!res.body.data.collection) {
    console.log(`No collection found for \`${collection}\``);
    return [];
  }

  return reshapeProducts(
    removeEdgesAndNodes(res.body.data.collection.products),
  );
}

export async function getCollections(): Promise<Collection[]> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("days");

  if (!isShopifyConfigured) {
    return fallbackCollections;
  }

  const res = await shopifyFetch<ShopifyCollectionsOperation>({
    query: getCollectionsQuery,
  });
  const shopifyCollections = removeEdgesAndNodes(res.body?.data?.collections);
  const collections = [
    {
      handle: "",
      title: "All",
      description: "All products",
      seo: {
        title: "All",
        description: "All products",
      },
      path: "/search",
      updatedAt: new Date().toISOString(),
    },
    // Filter out the `hidden` collections.
    // Collections that start with `hidden-*` need to be hidden on the search page.
    ...reshapeCollections(shopifyCollections).filter(
      (collection) => !collection.handle.startsWith("hidden"),
    ),
  ];

  return collections;
}

export async function getMenu(handle: string): Promise<Menu[]> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("days");

  if (!isShopifyConfigured) {
    return getFallbackMenu(handle);
  }

  const res = await shopifyFetch<ShopifyMenuOperation>({
    query: getMenuQuery,
    variables: {
      handle,
    },
  });

  return (
    res.body?.data?.menu?.items.map((item: { title: string; url: string }) => ({
      title: item.title,
      path: item.url
        .replace(domain, "")
        .replace("/collections", "/search")
        .replace("/pages", ""),
    })) || []
  );
}

export async function getPage(handle: string): Promise<Page | undefined> {
  if (!isShopifyConfigured) {
    return getFallbackPage(handle);
  }

  const res = await shopifyFetch<ShopifyPageOperation>({
    query: getPageQuery,
    variables: { handle },
  });

  return res.body.data.pageByHandle;
}

export async function getPages(): Promise<Page[]> {
  if (!isShopifyConfigured) {
    return fallbackPages;
  }

  const res = await shopifyFetch<ShopifyPagesOperation>({
    query: getPagesQuery,
  });

  return removeEdgesAndNodes(res.body.data.pages);
}

export async function getProduct(handle: string): Promise<Product | undefined> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");

  if (!isShopifyConfigured) {
    return getFallbackProduct(handle);
  }

  const res = await shopifyFetch<ShopifyProductOperation>({
    query: getProductQuery,
    variables: {
      handle,
    },
  });

  return reshapeProduct(res.body.data.product, false);
}

export async function getProductRecommendations(
  productId: string,
): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");

  if (!isShopifyConfigured || productId.startsWith("fallback-product-")) {
    return getFallbackProductRecommendations(productId);
  }

  const res = await shopifyFetch<ShopifyProductRecommendationsOperation>({
    query: getProductRecommendationsQuery,
    variables: {
      productId,
    },
  });

  return reshapeProducts(res.body.data.productRecommendations);
}

export async function getProducts({
  query,
  reverse,
  sortKey,
}: {
  query?: string;
  reverse?: boolean;
  sortKey?: string;
}): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");

  if (!isShopifyConfigured) {
    return getFallbackProducts({
      query,
      reverse,
      sortKey,
    });
  }

  const res = await shopifyFetch<ShopifyProductsOperation>({
    query: getProductsQuery,
    variables: {
      query,
      reverse,
      sortKey,
    },
  });

  return reshapeProducts(removeEdgesAndNodes(res.body.data.products));
}

// This is called from `app/api/revalidate.ts` so providers can control revalidation logic.
export async function revalidate(req: NextRequest): Promise<NextResponse> {
  // We always need to respond with a 200 status code to Shopify,
  // otherwise it will continue to retry the request.
  const collectionWebhooks = [
    "collections/create",
    "collections/delete",
    "collections/update",
  ];
  const productWebhooks = [
    "products/create",
    "products/delete",
    "products/update",
  ];
  const topic = (await headers()).get("x-shopify-topic") || "unknown";
  const secret = req.nextUrl.searchParams.get("secret");
  const isCollectionUpdate = collectionWebhooks.includes(topic);
  const isProductUpdate = productWebhooks.includes(topic);

  if (!secret || secret !== process.env.SHOPIFY_REVALIDATION_SECRET) {
    console.error("Invalid revalidation secret.");
    return NextResponse.json({ status: 401 });
  }

  if (!isCollectionUpdate && !isProductUpdate) {
    // We don't need to revalidate anything for any other topics.
    return NextResponse.json({ status: 200 });
  }

  if (isCollectionUpdate) {
    revalidateTag(TAGS.collections, "seconds");
  }

  if (isProductUpdate) {
    revalidateTag(TAGS.products, "seconds");
  }

  return NextResponse.json({ status: 200, revalidated: true, now: Date.now() });
}
