"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { DesktopQr } from "@/app/components/blog/DesktopQr";
import {
  DESKTOP_MEDIA_QUERY,
  isOwnTemplateLink,
  markNudgeShown,
  shouldOpenInNewTab,
  shouldShowNudge,
  wasNudgeShown,
} from "@/lib/downloadNudge.mjs";

type Props = {
  slug: string;
  // dlnext 用の QR（/blog-qr/<短いID>_dlnext.svg）
  qrSrc: string;
};

// localStorage は取り出すだけで例外になる環境がある（保存の拒否など）
function safeLocalStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function isDesktop(): boolean {
  try {
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  } catch {
    return false;
  }
}

// PDF を新しいタブで開く。ポップアップが止められたら、今までどおり同じタブで開く（ダウンロードは止めない）。
// 新しいタブで開けたら true。同じタブで開いたときはページが替わるので、案内は出さない。
function openInNewTab(href: string): boolean {
  const opened = window.open(href, "_blank");
  if (opened) {
    opened.opener = null;
    return true;
  }
  window.location.assign(href);
  return false;
}

// PC でテンプレート（PDF / Excel）をダウンロードした直後に、一度だけ画面の隅に出す案内。
// PC で App Store を開いてもアプリは入れられないので、QR でスマホへ渡す。ダウンロード自体は止めない。
// PC の PDF は新しいタブで開く（同じタブだとページが PDF に替わり、案内が見えないため）。
export function BlogDownloadNudge({ slug, qrSrc }: Props) {
  const [open, setOpen] = useState(false);
  const shownThisPage = useRef(false);

  const close = useCallback(() => {
    setOpen(false);
    track("download_nudge_closed", { slug });
  }, [slug]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || !isOwnTemplateLink(anchor.href, window.location.origin)) {
        return;
      }
      const desktop = isDesktop();
      if (shouldOpenInNewTab({ isDesktop: desktop, pathname: anchor.pathname, target: anchor.target, click: event })) {
        event.preventDefault();
        if (!openInNewTab(anchor.href)) {
          return;
        }
      }
      const storage = safeLocalStorage();
      const show = shouldShowNudge({
        isDesktop: desktop,
        shownBefore: wasNudgeShown(storage),
        shownThisPage: shownThisPage.current,
      });
      if (!show) {
        return;
      }
      shownThisPage.current = true;
      markNudgeShown(storage);
      setOpen(true);
      track("download_nudge_shown", { slug });
    }

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [slug]);

  useEffect(() => {
    if (!open) {
      return;
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, close]);

  // 読み上げ用の領域は常に置き、短い一文だけを出し入れする（後から差し込んだ live 領域は読み上げられにくい）。
  // 案内そのもの（閉じるボタンや QR の説明）は領域の外に置き、全部が読み上げられないようにする。
  return (
    <>
      <div role="status" className="sr-only">
        {open ? "スマホで記録するための QR コードを画面の右下に表示しました" : ""}
      </div>
      {open && (
        <aside
          data-cta="dlnext"
          aria-labelledby="download-nudge-title"
          className="hidden lg:block fixed bottom-6 right-6 z-50 w-[22rem] rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
        >
          <button
            type="button"
            onClick={close}
            aria-label="閉じる"
            className="absolute top-3 right-3 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
          <p id="download-nudge-title" className="pr-6 text-base font-bold text-slate-900 leading-snug">
            スマホでも記録できます
          </p>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            明日からは、スマホのボタンで記録しませんか。点呼は無料で、アカウント登録なしで始められます。
          </p>
          <div className="mt-4 flex items-center gap-4">
            <DesktopQr src={qrSrc} />
            <p className="text-xs text-slate-500 leading-relaxed">
              スマホのカメラで読み取ると、App Store / Google Play が開きます。
            </p>
          </div>
        </aside>
      )}
    </>
  );
}
