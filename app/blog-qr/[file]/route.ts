import { allQrFiles, blogQrSvg } from "@/lib/blogQr";
import { parseQrFile } from "@/lib/storeNaming.mjs";

// 記事ごとの QR 画像（/blog-qr/<短いID>.svg と、置き場所付きの /blog-qr/<短いID>_<dlbox|dlnext>.svg）。
// ビルド時に全記事＋一覧の分を作る。
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return allQrFiles().map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const parsed = parseQrFile(file);
  if (!parsed) {
    return new Response("Not Found", { status: 404 });
  }
  return new Response(await blogQrSvg(parsed.shortId, parsed.placement ?? undefined), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  });
}
