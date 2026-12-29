/**
 * テンプレートをダウンロードした直後の案内（PC 表示）の判定（純関数）。
 * 部品は app/components/blog/BlogDownloadNudge.tsx。
 *
 * 同じブラウザでは一度だけ出す。ブラウザに記録できない環境（プライベートモード・保存の拒否）では、
 * そのページを開いている間だけ一度になる（部品側の shownThisPage で防ぐ）。
 */

export const NUDGE_STORAGE_KEY = 'delilog:download-nudge-shown';

/**
 * PC とみなす条件。幅は Tailwind の lg と同じ 1024px 以上で、マウスで操作する端末に限る
 * （iPad の横向きは幅が足りても、その端末でアプリを入れられるので含めない）。
 * app/globals.css のダウンロード欄の QR も同じ条件で出し分ける。
 */
export const DESKTOP_MEDIA_QUERY = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

/** @param {string} pathname */
export function isTemplateFilePath(pathname) {
  return /\.(pdf|xlsx)$/i.test(pathname);
}

/**
 * このサイトのテンプレート（PDF / Excel）へのリンクか。国交省など外部サイトの PDF は対象外。
 * @param {string} href リンクの絶対 URL
 * @param {string} pageOrigin 例: https://delilog.app
 */
export function isOwnTemplateLink(href, pageOrigin) {
  try {
    const url = new URL(href);
    return url.origin === pageOrigin && isTemplateFilePath(url.pathname);
  } catch {
    return false;
  }
}

/**
 * @param {{ getItem(key: string): string | null } | undefined} storage
 * @returns {boolean}
 */
export function wasNudgeShown(storage) {
  try {
    return storage?.getItem(NUDGE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/** @param {{ setItem(key: string, value: string): void } | undefined} storage */
export function markNudgeShown(storage) {
  try {
    storage?.setItem(NUDGE_STORAGE_KEY, '1');
  } catch {
    // 記録できなくても案内は出す（そのページの中だけ一度になる）
  }
}

/**
 * @param {{ isDesktop: boolean, shownBefore: boolean, shownThisPage: boolean }} state
 * @returns {boolean}
 */
export function shouldShowNudge({ isDesktop, shownBefore, shownThisPage }) {
  return isDesktop && !shownBefore && !shownThisPage;
}

/**
 * PC でテンプレートの PDF を押したとき、新しいタブで開くか。
 * 同じタブだとページが PDF に替わって案内が見えないため。Excel はダウンロードされるだけなので対象外。
 * 修飾キー付き・中ボタン・target 指定済みのリンクはブラウザに任せる。
 * @param {{ isDesktop: boolean, pathname: string, target: string,
 *   click: { button: number, ctrlKey: boolean, metaKey: boolean, shiftKey: boolean, altKey: boolean } }} input
 * @returns {boolean}
 */
export function shouldOpenInNewTab({ isDesktop, pathname, target, click }) {
  const plainClick = click.button === 0 && !click.ctrlKey && !click.metaKey && !click.shiftKey && !click.altKey;
  return isDesktop && plainClick && !target && /\.pdf$/i.test(pathname);
}
