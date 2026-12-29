import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NUDGE_STORAGE_KEY,
  isTemplateFilePath,
  wasNudgeShown,
  markNudgeShown,
  shouldShowNudge,
} from '../../../lib/downloadNudge.mjs';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => void map.set(k, String(v)),
  };
}

const brokenStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

test('テンプレートのファイル（PDF / Excel）だけを対象にする', () => {
  assert.equal(isTemplateFilePath('/blog/tenko-kirokubo-template/tenko-kirokubo-7rows.pdf'), true);
  assert.equal(isTemplateFilePath('/blog/x/template.xlsx'), true);
  assert.equal(isTemplateFilePath('/blog/x/og.png'), false);
  assert.equal(isTemplateFilePath('/blog/tenko-kirokubo-template'), false);
});

test('出すのは PC 幅で、まだ出していないときだけ', () => {
  assert.equal(shouldShowNudge({ isDesktop: true, shownBefore: false, shownThisPage: false }), true);
  assert.equal(shouldShowNudge({ isDesktop: false, shownBefore: false, shownThisPage: false }), false);
  assert.equal(shouldShowNudge({ isDesktop: true, shownBefore: true, shownThisPage: false }), false);
  assert.equal(shouldShowNudge({ isDesktop: true, shownBefore: false, shownThisPage: true }), false);
});

test('一度出したらブラウザに記録し、次からは出さない', () => {
  const storage = memoryStorage();
  assert.equal(wasNudgeShown(storage), false);
  markNudgeShown(storage);
  assert.equal(storage.getItem(NUDGE_STORAGE_KEY), '1');
  assert.equal(wasNudgeShown(storage), true);
});

test('ブラウザに記録できない環境でも例外を出さない（そのページの中だけ一度になる）', () => {
  assert.equal(wasNudgeShown(brokenStorage), false);
  assert.doesNotThrow(() => markNudgeShown(brokenStorage));
  assert.equal(wasNudgeShown(undefined), false);
  assert.doesNotThrow(() => markNudgeShown(undefined));
});

test('PC で PDF を押したときだけ新しいタブで開く（同じタブだとページが PDF に替わり、案内が見えない）', async () => {
  const { shouldOpenInNewTab } = await import('../../../lib/downloadNudge.mjs');
  const plain = { button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
  assert.equal(shouldOpenInNewTab({ isDesktop: true, pathname: '/blog/x/a.pdf', target: '', click: plain }), true);
  assert.equal(shouldOpenInNewTab({ isDesktop: false, pathname: '/blog/x/a.pdf', target: '', click: plain }), false);
  assert.equal(shouldOpenInNewTab({ isDesktop: true, pathname: '/blog/x/a.xlsx', target: '', click: plain }), false);
  assert.equal(shouldOpenInNewTab({ isDesktop: true, pathname: '/blog/x/a.pdf', target: '_blank', click: plain }), false);
  assert.equal(shouldOpenInNewTab({ isDesktop: true, pathname: '/blog/x/a.pdf', target: '', click: { ...plain, metaKey: true } }), false);
  assert.equal(shouldOpenInNewTab({ isDesktop: true, pathname: '/blog/x/a.pdf', target: '', click: { ...plain, button: 1 } }), false);
});

test('同じサイトのテンプレートだけを対象にする（国交省などの外部 PDF・大文字・クエリ付きも正しく扱う）', async () => {
  const { isOwnTemplateLink } = await import('../../../lib/downloadNudge.mjs');
  const page = 'https://delilog.app';
  assert.equal(isOwnTemplateLink('https://delilog.app/blog/x/a.pdf', page), true);
  assert.equal(isOwnTemplateLink('https://delilog.app/blog/x/A.PDF', page), true);
  assert.equal(isOwnTemplateLink('https://delilog.app/blog/x/a.xlsx?v=2', page), true);
  assert.equal(isOwnTemplateLink('https://www.mlit.go.jp/jidosha/t_checklist.pdf', page), false);
  assert.equal(isOwnTemplateLink('https://delilog.app/blog/x', page), false);
  assert.equal(isOwnTemplateLink('not a url', page), false);
});

test('PC とみなすのは幅1024px以上で、マウスで操作する端末（iPad の横向きは含めない）', async () => {
  const { DESKTOP_MEDIA_QUERY } = await import('../../../lib/downloadNudge.mjs');
  assert.equal(DESKTOP_MEDIA_QUERY, '(min-width: 1024px) and (hover: hover) and (pointer: fine)');
  // ダウンロード欄の QR（CSS）と直後の案内（JS）で PC の判定がずれないように、CSS にも同じ条件があるか確かめる
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../../app/globals.css', import.meta.url), 'utf8');
  assert.ok(css.includes(`@media ${DESKTOP_MEDIA_QUERY}`), 'app/globals.css の .dlbox-qr の条件が DESKTOP_MEDIA_QUERY と違う');
});
