# se-isk-skatt 接手紀錄

## 專案定位與地區標記
- **產品名稱**：SE ISK Tax Calculator（中文：瑞典 ISK 投資帳戶標準稅；瑞典語：ISK-skatt kalkylator）
- **Slug / Repo**：`se-isk-skatt` / `peterkuo/se-isk-skatt`（**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`SE`**（`index.html` 標註 `data-region="SE"`，公開清單須標記 `data-region="SE"`）。
- **語系政策**：Beta 期產品內文 UI 提供雙語 `sv` + `en`（首選不支援回退 `en`）；`#language` 依 **R127** 收進「？」頂端，手機頂列維持單行緊湊 ≤ 56px；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並標明瑞典適用地區（轉正式版摘除 `Beta` 前須補齊全 18 語系 UI 與 5 角色假人驗貨）。
- **目前版本**：`v002 · Beta`（`version.js` 為 `v002`，頁首純文字低調顯示 `v002 · Beta by TaiOne`；已由手寫引擎無損同位取代為自含 `calculator-kit` v1.1.0 BigInt 描述式架構）。

## v002 `calculator-kit` 同位取代與驗收紀錄（2027-01-01）
- **R0 法規確認**：`check-law-spec.mjs se-isk-skatt --require-r0-verified` → **PASS**（`R0-VERIFIED`，2 筆官方來源、5 筆手算點驗、2 筆稽核紀錄）；`LAW_META.reviewDue` 維持 `2026-12-31` 未自動順延，依 `2027-01-01` 時鐘自然亮起低調黃色提醒條 `#lawReviewBanner` 且維持開放試算。
- **核心架構（單庫自含零外部依賴，R236）**：新增 `tools/calculator-kit/descriptor.json`（雙 `ruleSets`：`se-isk-2025` `[2025-01-01, 2026-01-01)`、`se-isk-2026` `[2026-01-01, 2027-01-01)`；2027-01-01 回傳 `notApplicable` 不靜默套舊年）、`tools/oracles/index.json`（10 筆獨立 Oracle＋`amount`/`field`/`boundary`/`comparison` R230 探針）、編譯產出 `calc-kit.js` / `calc-descriptor.js` / `tools/calculator-kit/calculator-kit.lock.json` / `tools/batch-profile.json` / `tools/batch-probes.mjs`；`calc.js` 轉為相容適配層，完整保留原有匯出介面與 `sw.js`／`offline.html` 離線單檔。
- **Parity Matrix 摘要（零功能閹割）**：所有既有賣點（2025/2026 雙年度、1.25% 下限、快速/季度公式、他處 ISK/KF/PEPP 與自訂 SLR 收折、2025 vs 2026 節稅差與 `1,052,542 SEK` 交叉點、Depå 損益兩平、`sv`+`en` 雙語、`R053` 分享/`#s=`、`R110` `#moreApps`、A4 列印）全數 `preserved` / `improved`；**`SE-ISK-SKATT-P2-001`** 標記 `corrected`（全 8 個數值欄位嚴格驗證、不靜默截斷至十億、保留原輸入顯示本地化 `role="alert"`、衍生結果撤回為 `—` 並停用分享／複製／列印，支援 `1,000,000,000` 上限與錯誤輸入／`#s=` 無損恢復）。
- **儲存遷移與回退**：保留既有鍵 `se-isk-skatt.language` 與 `se-isk-skatt.state.v1`，接入 `CalculatorKit.createRevisionSafeStorage` 無損遷移至 `se-isk-skatt.state.v2` 並維持 `v1` 鏡像，通過升級 → 修改 → 回退 → 再升級演練與 Chrome 實機 `v1`→`v2` 驗證。
- **全套驗收結果**：
  - 三方對拍（舊引擎 × 新引擎 × 獨立 Oracle）：**10,500 / 10,500 PASS**（`42,000` 項守恆／邊界不變量全過，0 退步、0 未決差異）＋季度重排 50 組變形測試 PASS＋動態 M14（拔除 `comparisons` 探針於編譯期攔截）PASS。
  - `node --test tools/verify.mjs`：**20/20 PASS**（含 `evaluateIskStrict` 與 2027 rollover 新測試）。
  - `verify-calc-app.mjs se-isk-skatt --require-law-spec --smoke`：**PASS**（10 Oracles、7 R230 probes、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8/8 gates**）。
  - Chrome CDP 雙端實測與截圖自評（評審團 2.1）：**95 / 100**（0 P0 / 0 P1 / 0 P2；桌機 `1280×800` `scrollHeight=800` `header=44px`、手機 `390×844` `header=46px` Calc/Breakdown 主要控制項完整落入首屏，A4 `@media print` 隱藏 `[hidden]`，離線 `file://offline.html` 通過）。

## 核心功能與法規常數（`calc.js`）
- **`LAW_META`（R130）**：`{ region: 'SE', taxYear: '2025-2026', effectiveFrom: '2025-01-01', reviewDue: '2026-12-31', authority: 'Skatteverket & Riksgälden', officialUrl: '...' }`；內建 `isLawReviewDue()` 以 `Date.UTC()` 比對日期，過期時顯示低調黃色警示條 `#lawReviewBanner` 但維持開放試算。
- **整數 öre 精算（1 SEK = 100 öre）**：
  - **2025 年**：SLR `1.96%`（2024-11-30）→ Schablonränta `2.96%` → 有效稅率 `0.888%`，免稅門檻 **150,000 SEK**。
  - **2026 年**：SLR `2.55%`（2025-11-30）→ Schablonränta `3.55%` → 有效稅率 `1.065%`，免稅門檻 **300,000 SEK**。
  - 法定最低地板 `1.25%`（`MIN_SCHABLON_BPS = 125`）。
- **雙計算模式與收折例外**：支援「快速試算（Quick estimate）」與「季度公式 `(Q1+Q2+Q3+Q4+Insättningar) ÷ 4`」；「例外與自訂 SLR」預設收折，支援扣除他處 ISK / Kapitalförsäkring / PEPP 已用免稅額及自訂 SLR % 模擬。
- **結果對比與雙導流**：同屏提供 `2025 vs 2026` 節稅差額與 `ISK vs Depå (30%)` 損益兩平報酬率；`#moreApps` 僅置於「？」底部（R110）；`#shareBtn`／`#mobileShareBtn` 置於主頁結果區並附 `#s=` 隱私片段連結（R053）；支援 A4 乾淨列印（`@media print` 嚴守 `[hidden] { display: none !important; }`）。

## 獨立評審團 2.1 與硬防線驗收結果
- **評審團 2.1 最終分數**：**94 / 100**（最終複驗輪：0 P0 / 0 P1 / 0 P2，R105 / R110 / R099 / R053 / R127 / R130 / R170 全數 Pass）。
- **`node tools/prepare-preview.mjs`**：PASS（`v001`，同步產出 `offline.html`）。
- **`node --test tools/verify.mjs`**：**20/20 PASS**（含 `LAW_META`、`Date.UTC` `reviewDue` 邊界、2025/2026 稅額與整數 öre 守恆、1.25% 下限、`totalAllowanceUsedOre` 合併額度、雙語 `sv`+`en` 回退、18 語 `directory-names.json`、SW 與離線白名單）。
- **`node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs se-isk-skatt --strict`**：PASS（**0 error, 0 warn**）。
- **`node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs se-isk-skatt`**：PASS（**8/8 gates**）。
- **雙端無頭 Edge 實機截圖與列印驗證**：
  - 桌機 `1280×800`：`shRatio = 1.00`，`headerHeight = 44px`，左右雙欄一屏收盡、零水平溢位。
  - 手機 `390×844`：Calculator 分頁 `shRatio = 1.00`，Breakdown 分頁 `shRatio = 1.02`，`headerHeight = 46px`（≤ 56px），零水平溢位。
  - `@media print`（A4）：`lawBanner: none`、`quarterly: none`、`customSlr: none`、雙欄乾淨直印。

## 公開清單 18 語系一句話自然簡介草稿（R040）

- **en**: Estimate annual Swedish ISK investment tax with the 2025 (150k SEK) and 2026 (300k SEK) tax-free thresholds offline.
- **zh-TW**: 離線試算瑞典 ISK 投資帳戶 2025 年（15 萬克朗）與 2026 年（30 萬克朗）免稅門檻及年度標準稅。
- **zh-CN**: 离线试算瑞典 ISK 投资账户 2025 年（15 万克朗）与 2026 年（30 万克朗）免税门槛及年度标准税。
- **ja**: スウェーデンISK投資口座の2025年（15万SEK）・2026年（30万SEK）非課税枠と標準税をオフライン試算。
- **ko**: 스웨덴 ISK 투자계좌의 2025년(15만 SEK)·2026년(30만 SEK) 비과세 한도와 연간 표준세를 오프라인으로 계산합니다.
- **es**: Calcula sin conexión el impuesto anual sueco ISK con los tramos exentos de 2025 (150k SEK) y 2026 (300k SEK).
- **pt**: Calcule offline o imposto anual sueco ISK com os limites isentos de 2025 (150 mil SEK) e 2026 (300 mil SEK).
- **fr**: Estimez hors ligne l'impôt annuel suédois ISK avec les seuils exonérés de 2025 (150k SEK) et 2026 (300k SEK).
- **de**: Berechnen Sie die schwedische ISK-Steuer offline samt Freibeträgen für 2025 (150.000 SEK) und 2026 (300.000 SEK).
- **it**: Calcola offline l'imposta annuale svedese ISK con le soglie esenti 2025 (150k SEK) e 2026 (300k SEK).
- **ru**: Офлайн-расчёт шведского налога ISK с необлагаемым порогом 150 тыс. SEK (2025) и 300 тыс. SEK (2026).
- **tr**: İsveç ISK yatırım hesabının 2025 (150 bin SEK) ve 2026 (300 bin SEK) vergisiz eşiklerini çevrimdışı hesaplayın.
- **ar**: احسب ضريبة حساب ISK السويدي السنوية دون اتصال مع حد الإعفاء لعامي 2025 (150 ألف) و2026 (300 ألف كرونة).
- **hi**: स्वीडन ISK निवेश खाता कर और 2025 (1.5 लाख SEK) व 2026 (3 लाख SEK) कर-मुक्त सीमा का ऑफ़लाइन अनुमान लगाएं।
- **bn**: সুইডেন ISK বিনিয়োগ কর এবং ২০২৫ (১৫০k SEK) ও ২০২৬ (৩০০k SEK) করমুক্ত সীমা অফলাইনে হিসাব করুন।
- **id**: Hitung estimasi pajak tahunan ISK Swedia secara luring beserta batas bebas pajak 2025 (150k) dan 2026 (300k SEK).
- **vi**: Ước tính ngoại tuyến thuế tài khoản ISK Thụy Điển với ngưỡng miễn thuế 2025 (150k SEK) và 2026 (300k SEK).
- **th**: คำนวณภาษีบัญชีลงทุน ISK ของสวีเดนแบบออฟไลน์ พร้อมเกณฑ์ยกเว้นภาษีปี 2025 (150k SEK) และ 2026 (300k SEK)

## GitHub 儲存庫、Pages 與發布狀態
- **本機 Git**：已初始化 `main` 分支並完成乾淨本機提交（`v001 · Beta`）。
- **待辦（GH 單線解耦）**：**待 GH 發布員統一建倉（`peterkuo/se-isk-skatt`，Public）、推送 `main`、啟用 GitHub Pages（`main` `/` 根目錄）與投遞 `directory-queue`（標註 `data-region="SE"`、`Beta` 標籤）**。
- **預計 Pages 正式網址**：`https://peterkuo.github.io/se-isk-skatt/`
- **Local 測試清單**：已透過 `catalog.mjs --add se-isk-skatt "SE ISK Tax Calculator"` 登記。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T15:26:21.224Z
- **GitHub 儲存庫**：https://github.com/peterkuo/se-isk-skatt（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/se-isk-skatt/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs se-isk-skatt --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 發布紀錄（A 軌 `calculator-kit` 同位取代）
- 已整合並正式取代先前的 `phase6 wave4 SE-ISK-SKATT-P2-001 local_candidate`（以 `calculator-kit` 全 8 欄嚴格驗證與 `—` 撤回機制取代原先單欄 `pending-input` 隱藏補丁）；`v001`（`ab96285`）已封存至 `history/v001.html`。
