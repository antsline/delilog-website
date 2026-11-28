type ReadableStorage = { getItem(key: string): string | null };
type WritableStorage = { setItem(key: string, value: string): void };
export declare const NUDGE_STORAGE_KEY: string;
export declare const DESKTOP_MEDIA_QUERY: string;
export declare function isTemplateFilePath(pathname: string): boolean;
export declare function isOwnTemplateLink(href: string, pageOrigin: string): boolean;
export declare function wasNudgeShown(storage: ReadableStorage | undefined): boolean;
export declare function markNudgeShown(storage: WritableStorage | undefined): void;
export declare function shouldShowNudge(state: { isDesktop: boolean; shownBefore: boolean; shownThisPage: boolean }): boolean;
export declare function shouldOpenInNewTab(input: {
  isDesktop: boolean;
  pathname: string;
  target: string;
  click: { button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean };
}): boolean;
