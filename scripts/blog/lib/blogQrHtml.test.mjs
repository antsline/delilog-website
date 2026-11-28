import { test } from 'node:test';
import assert from 'node:assert/strict';
import { desktopQrHtml, dlboxQrHtml } from '../../../lib/blogQrHtml.mjs';

test('記事のカードの QR: 以前と同じ形（lg 以上だけ表示）', () => {
  const html = desktopQrHtml('/blog-qr/tenko-tpl.svg');
  assert.match(html, /^<div class="hidden lg:flex /);
  assert.match(html, /src="\/blog-qr\/tenko-tpl\.svg"/);
  assert.match(html, /スマホで読み取って<br \/>インストール/);
});

test('ダウンロード欄の QR: 表示は CSS の dlbox-qr（PC だけ）に任せ、data-cta="dlbox-qr" と dlbox 用の画像を使う', () => {
  const html = dlboxQrHtml('/blog-qr/tenko-tpl_dlbox.svg');
  assert.match(html, /^<div data-cta="dlbox-qr" class="dlbox-qr /);
  assert.doesNotMatch(html, /lg:flex/);
  assert.match(html, /src="\/blog-qr\/tenko-tpl_dlbox\.svg"/);
  // 内容の説明は記事側の文言に任せ、QR の説明は読み取り方だけ（請求書などの記事でも合うように）
  assert.doesNotMatch(html, /点呼は無料/);
  assert.match(html, /App Store \/ Google Play が開きます/);
  assert.doesNotMatch(html, /apps\.apple\.com|play\.google\.com/);
});

test('属性に入る値はエスケープする', () => {
  const html = dlboxQrHtml('/x.svg" onerror="alert(1)');
  assert.doesNotMatch(html, /" onerror="/);
  assert.match(html, /&quot;/);
  assert.doesNotMatch(desktopQrHtml('/a.svg"><script>'), /<script>/);
});
