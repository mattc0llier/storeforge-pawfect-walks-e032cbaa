import OpengraphImage from "components/opengraph-image";
import { storeName } from "lib/store-config";
import { getPage } from "lib/shopify";

export default async function Image({ params }: { params: { page: string } }) {
  const page = await getPage(params.page);
  const title = page?.seo?.title || page?.title || storeName;

  return await OpengraphImage({ title });
}
