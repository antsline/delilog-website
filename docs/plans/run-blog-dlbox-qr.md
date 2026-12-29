# PC でテンプレートを落とす人に QR でアプリを届ける

作成: 2026-11-28
ブランチ: feat/blog-dlbox-qr
状態: 完了

## 背景

2026-11-28 の分析（`~/Context/projects/delilog-marketing.md` の同日）。直近7日（Vercel Analytics）で、ブログに来た317人のうちテンプレートをダウンロードしたのは34人。ストアのボタンを押したのは App Store 15人・Google Play 6人。端末は **PC 58%（Windows 46%）**・スマホ 40%。

テンプレートは Excel / PDF なので、読者は PC で探してダウンロードしている。その瞬間に PC で App Store のボタンを押してもブラウザで App Store のページが開くだけで、アプリは入れられない。PC 向けの QR は記事の途中と最後のカードにしか無く、**ダウンロード欄（DLBOX）には無い**。11/15 の導線改善（PR #18）の後も、ブログ経由の初回DLは 0.29 → 0.27件/日で変わっていない。

## 要件

- PC（lg 以上・1024px〜）で記事を読む人には、ダウンロード欄でストアのボタンの代わりに QR コードと一言を出す。スマホ・タブレット（lg 未満）は今のボタンのまま
- PC でテンプレートのダウンロードを押した直後に、一度だけ小さな案内（QR 付き）を画面の隅に出す。閉じられる。同じブラウザでは二度と出さない（ブラウザに記録できない環境では、そのページを開いている間だけ一度）
- QR は置き場所ごとに別の行き先にして、どの QR から来たかを数えられるようにする
  - ダウンロード欄: `/download?from=blog_<短いID>_dlbox`
  - ダウンロード後の案内: `/download?from=blog_<短いID>_dlnext`
  - 既存の QR（記事の途中・最後のカード）の `/download?from=blog_<短いID>` はそのまま
  - `/download` は今までどおり `qr_download`（from・platform）を記録し、端末でストアに振り分ける
- 案内の表示と閉じた回数を Vercel Analytics のイベントで数える（`download_nudge_shown` / `download_nudge_closed`。slug 付き）

### 非目標

- スマホの表示・文言の変更
- テンプレートのダウンロードを登録制にするなど、ダウンロードの手間を増やすこと
- 記事本文・ダウンロード欄の Markdown の書き換え（見た目と QR はコード側で足す）
- App Store Connect / sozel の書き出しへのキャンペーン集計の追加

## 受け入れ条件

- PC 幅（1280px）で、テンプレート5記事（点呼記録簿・日常点検・業務の記録・事故報告書・請求書）のダウンロード欄に、記事ごと・dlbox 用の QR が出て、ストアのボタンは出ない。375px ではボタンが出て、QR は出ない
- PC 幅でテンプレートのリンクを押すと、案内が1回だけ出る。閉じた後や再読み込みの後は出ない。スマホ幅では出ない
- `/blog-qr/<短いID>_dlbox.svg` と `/blog-qr/<短いID>_dlnext.svg` がビルドで全記事分できて、中の URL が上の形になっている
- 既存の `/blog-qr/<短いID>.svg` と、その行き先は変わらない
- 検証コマンドが全部通る

## 検証コマンド（1タスクごとに全部通す）

| 種類 | コマンド |
|---|---|
| test | `npm test`（`node --test scripts/blog`） |
| typecheck | `npx tsc --noEmit` |
| build | `npm run build`（QR 画像はビルド時に作られるので、ここで行き先の生成まで確かめる） |
| lint | なし（ESLint が未設定。`npm run lint` は設定の質問で止まる） |

## タスク

上から順に実行する。1タスク = 1コミット。

- [x] T1: QR の置き場所を命名に足す — `lib/storeNaming.mjs` に置き場所付きの QR の読み取り元（`blog_<ID>_dlbox` / `blog_<ID>_dlnext`、32文字以内）・画像パス（`/blog-qr/<ID>_<置き場所>.svg`）・ファイル名からの取り出しを足し、`app/blog-qr/[file]/route.ts` と `lib/blogQr.ts` が全記事 × 3種（置き場所なし・dlbox・dlnext）を作る。テスト先行（`scripts/blog/lib/storeNaming.test.mjs`）。既存の形はテストで固定する
- [x] T2: ダウンロード欄に PC 向けの QR を出す — QR の HTML を作る部分を `.mjs` の純関数に切り出してテストし、`lib/blog.ts` の `transformDlBoxes` で dlbox 用の QR（「スマホで読み取って、点呼は無料で始められます」）を足す。`app/globals.css` で lg 以上はダウンロード欄のストアのボタンを隠し、lg 未満は QR を隠す
- [x] T3: ダウンロード直後の案内 — 出すかどうかの判定（PC 幅か・まだ出していないか・ストレージが使えない時の扱い）を `.mjs` の純関数にしてテストし、クライアント部品 `app/components/blog/BlogDownloadNudge.tsx` を記事ページに置く。テンプレートのリンクのクリックで出し、閉じるボタン・Esc で閉じる。`localStorage` は try/catch で包む。`download_nudge_shown` / `download_nudge_closed` を記録する。絵文字は使わない
- [x] T4: 書き方と計測の説明を更新 — `docs/UTM_GUIDE.md` と `CLAUDE.md`（ブログの導線・計測の節）に、新しい置き場所（dlbox / dlnext の QR）とイベントを足す。ローカルで 1280px・375px の表示を確かめ、結果を実行ログに残す

## リスクのあるタスク

- なし（お金・認証・データベース・外部サービスへの書き込みには触れない。Vercel Analytics のイベント追加と、静的な QR 画像の追加だけ）
- 念のため T3 は `localStorage` と Vercel Analytics に触れるので、commit 前に code-reviewer を当てる

## 実行ログ

| タスク | コミット | メモ |
|---|---|---|
| T1 | 82ec557 | `QR_PLACEMENTS`・`parseQrFile` を追加。ビルドで全18 ID（17記事＋一覧）× 3種 = 54枚の QR 画像ができることを確認。`shortIdFromQrFile` は既存テストが使うので残した |
| T2 | 6b1dfe7 | QR の HTML を `lib/blogQrHtml.mjs` に切り出し（カードの QR の出力は不変）。Tailwind の content に `lib/**/*.mjs` を追加。PC のボタンは `:has()` でストアのリンクを含む最後の段落だけ隠す。ビルドで5記事に dlbox 用の QR が入ったことを確認 |
| T3 | 9a3413f | code-reviewer の指摘（HIGH 2: PDF は同じタブで開いて案内が見えない／外部の PDF にも反応する、MEDIUM 2: iPad の横向きを PC 扱い／後から差し込む live 領域）を直した。PC の PDF は新しいタブで開く（スマホは不変）。PC の条件を「幅1024px以上かつマウス操作」にそろえたため、T2 のダウンロード欄の QR の出し分けも CSS の `.dlbox-qr` に変えた。ヘッドレスの Chromium で 1280px・375px を確認（QR・ボタンの出し分け、PDF は新しいタブ、案内は1回だけ・Esc で閉じる、スマホでは出ない）。確認の途中、自分で起動した `next-server` が止まらず古いビルドを返していた（止め方を `next start` で探していたため）。ポートで止めるようにした |
| T4 | 938fa1d | CLAUDE.md（QR コードの節・data-cta の一覧）と UTM_GUIDE.md（置き場所付きの QR とイベント）を更新。表示の確認は T3 で実施済み（1280px: QR あり・ボタンなし・案内が1回／375px: ボタンあり・QR なし・案内なし） |
| 最終レビュー | （このコミット） | 変更全体に code-reviewer。CRITICAL / HIGH なし。直したもの: MEDIUM（PC の条件が CSS と同じかをテストで確かめる）、LOW（ポップアップが止められたら案内を出さない・案内を本文の後ろへ・読み上げは短い一文だけ・ダウンロード欄の QR の説明から「点呼は無料」を外す・実行ログの ID 数）。再ビルドして 1280px / 375px の確認を通し直した |

## 失敗カウンタ

| タスク | エラーの要旨 | 回数 | 試したこと |
|---|---|---|---|

## 未解決の点

- `:has()` に対応していない古いブラウザ（Firefox 121 未満など）では、PC でストアのボタンと QR が両方出る。壊れはしないので許容した
- 記事の HTML の組み立て（`transformDlBoxes`）を通したテストは無い。dlbox 用の QR が入ることはビルド後の HTML とブラウザで確かめた
- ヘッドレスの Chromium では、Excel のダウンロードと2つ目の PDF タブで操作が止まるため、2回目の確認はダウンロードを止めたクリックで行った。実機の Chrome / Safari / Edge での確認はオーナーに頼む

- 既存の `BlogClickTracker` の `template_download` は、外部サイト（国交省など）の PDF も数え、拡張子の大文字を数えない。今回の `isOwnTemplateLink` に寄せれば直るが、計画外なので見送った（直すと過去の数字と比べにくくなる点も判断が要る）

- 開始時の作業ツリーに、この計画と無関係の未コミットの変更がある（`app/terms-of-service/page.tsx` の変更、未追跡の `app.json`・`docs/plans/lp-feature-demo.md`・`public/screenshot_jisseki_calendar.png`）。触らず、コミットにも含めない
