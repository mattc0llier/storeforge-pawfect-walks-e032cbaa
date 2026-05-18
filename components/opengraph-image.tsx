import { ImageResponse } from "next/og";
import LogoIcon from "./icons/logo";
import { join } from "path";
import { readFile } from "fs/promises";
import { storeName, storeTagline } from "lib/store-config";

export type Props = {
  title?: string;
};

export default async function OpengraphImage(
  props?: Props,
): Promise<ImageResponse> {
  const { title } = {
    ...{
      title: storeName,
    },
    ...props,
  };

  const file = await readFile(join(process.cwd(), "./fonts/Inter-Bold.ttf"));
  const font = Uint8Array.from(file).buffer;

  return new ImageResponse(
    (
      <div tw="flex h-full w-full flex-col justify-between bg-[#111827] px-20 py-[72px] text-[#F9FAFB]">
        <div tw="flex items-center">
          <div tw="flex h-[104px] w-[104px] items-center justify-center rounded-[28px] border border-[#374151] bg-[#F9FAFB]">
            <LogoIcon width="46" height="42" fill="#F97316" />
          </div>
          <div tw="ml-6 flex flex-col">
            <p tw="text-2xl font-bold text-[#F9FAFB]">{storeName}</p>
            <p tw="mt-2 text-lg text-[#FDBA74]">{storeTagline}</p>
          </div>
        </div>
        <div tw="flex flex-col">
          <p tw="text-lg uppercase text-[#FDBA74]">Modern Urban Essentials</p>
          <p tw="mt-6 text-7xl font-bold text-[#F9FAFB]">{title}</p>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        {
          name: "Inter",
          data: font,
          style: "normal",
          weight: 700,
        },
      ],
    },
  );
}
