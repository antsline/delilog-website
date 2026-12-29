/**
 * ブログ記事の HTML に差し込む QR の部品（純関数）。PC で読んでいる人向けで、lg 未満では出さない。
 *
 * TypeScript（lib/blog.ts）からも scripts/blog のテスト（node --test）からも読めるように .mjs で書く。
 * Tailwind のクラスはここに直接書く（tailwind.config.ts の content に lib の .mjs を入れてある）。
 */

/** @param {string} value */
function escapeAttribute(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * 記事の途中・最後のカードに並べる QR（app/components/blog/DesktopQr.tsx と同じ見た目）。
 * @param {string} qrSrc 例: /blog-qr/tenko-tpl.svg
 */
export function desktopQrHtml(qrSrc) {
  return [
    '<div class="hidden lg:flex flex-col items-center flex-shrink-0 gap-1.5">',
    `<img src="${escapeAttribute(qrSrc)}" alt="delilog のダウンロード用QRコード" width="96" height="96" class="rounded-md" loading="lazy" />`,
    '<span class="text-[11px] leading-tight text-slate-500 text-center">スマホで読み取って<br />インストール</span>',
    '</div>',
  ].join('');
}

/**
 * ダウンロード欄（DLBOX）の最後に置く QR。PC ではストアのボタンの代わりにこれを見せる（ボタンは CSS で隠す）。
 * テンプレートは PC で落とされることが多く、PC でストアのボタンを押してもアプリは入れられないため。
 * @param {string} qrSrc 例: /blog-qr/tenko-tpl_dlbox.svg
 */
export function dlboxQrHtml(qrSrc) {
  return [
    // 出し分けは app/globals.css の .dlbox-qr（PC だけ表示。lib/downloadNudge.mjs の DESKTOP_MEDIA_QUERY と同じ条件）
    '<div data-cta="dlbox-qr" class="dlbox-qr items-center gap-5 mt-4 rounded-xl bg-slate-50 p-4">',
    `<img src="${escapeAttribute(qrSrc)}" alt="delilog のダウンロード用QRコード" width="112" height="112" class="rounded-md flex-shrink-0" loading="lazy" />`,
    '<p class="m-0 text-sm text-slate-600 leading-relaxed">',
    '<strong class="block text-base font-bold text-slate-900 mb-1">スマホのカメラで読み取って、そのまま記録</strong>',
    // 内容の説明は上の記事側の文言に任せる（請求書・事故報告書の記事でも合うように、ここでは読み取り方だけ）
    'QR を読み取ると App Store / Google Play が開きます。',
    '</p>',
    '</div>',
  ].join('');
}
