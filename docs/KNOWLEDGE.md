# se-isk-skatt 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `se-isk-skatt` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 為瑞典 Investeringssparkonto（ISK）投資人提供零上傳、離線可用的年度標準稅（Schablonskatt）試算器，精準呈現 2025（15 萬克朗免稅）與 2026（30 萬克朗免稅）制度切換的真實節稅影響與損益兩平點。

### 🏛️ 不可動憲法原則
- **(A) 類瑞典法規限定（`data-region="SE"`）**：Beta 期雙語 `[sv, en]`（回退 `en`），`#language` 收進「？」頂端（R127），正式轉正前必補齊全 18 語系 UI。
- **法規機器可讀與跨年度防護（R130）**：`calc.js` 導出 `LAW_META`，以 `Date.UTC()` 比對 `reviewDue` 控制黃色提醒條 `#lawReviewBanner`（過期仍維持開放試算）；結果區與「？」齊備免責三要素。
- **零尾差整數 öre 運算**：金額一律轉為整數 öre（1 SEK = 100 öre），確保 `taxFreeAppliedOre + taxableBaseOre === capitalBaseOre` 嚴格守恆。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前須在 AI 內部完成硬防線與獨立唯讀評審團 2.1（≥ 90 分且零 P0/P1）閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- **2026-12-27｜免稅門檻共用上限假設**：瑞典 *skattefri grundnivå*（2025 年 150k / 2026 年 300k SEK）是**每人跨所有 ISK、Kapitalförsäkring（KF）與 PEPP 帳戶合併計算**，非單一券商帳戶各自享有。UI 預設 0 元已用他處額度並將扣除欄位收進「例外與自訂 SLR」摺疊區。
- **2026-12-27｜R161 `@media screen` 限縮 `[hidden]` 的連帶副作用**：當頁面以 `.panel.is-active` 切換手機分頁、同時有非面板元素（如 `#lawReviewBanner`、`#quarterlyGroup`、`#customSlrBox`）使用 `hidden` 屬性時，僅在 `@media screen` 寫 `[hidden] { display: none !important; }` 會導致 `@media print` 下 `.field { display: grid }` 與 `.law-banner { display: flex }` 蓋過瀏覽器 UA `[hidden]`，必須在 `@media print` 同步顯式補上 `[hidden] { display: none !important; }`。
- **2026-12-27｜R162 + R181 新 App 首發解耦**：本對話只負責本機乾淨提交、登記 Local `catalog.mjs` 與釋鎖，不可自行執行 `gh repo create` 或 `git push`，統一交由「GH 發布員」單線排隊建倉與推送。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- **2026-12-27｜雙模式輸入＋2025/2026 與 Depå 損益兩平對照**：同時支援「快速資本基數」與「季度 Q1–Q4 + Insättningar ÷ 4」官方公式，並在結果卡並陳 2025 vs 2026 稅額差與 Depå (30%) 損益兩平報酬率，兼顧新手 1 秒試算與報稅前精算需求。
- **2026-12-27｜手機雙分頁＋吸頂結果條**：手機 `390×844` 在 Calculator 分頁頂端設置同步摘要條（含 `#mobileShareBtn`），讓使用者調金額時不需切換分頁即可看見即時年稅額與分享入口。

### 踩坑與解法（防重踩）
- **2026-12-27｜`data-text` 不可同時掛在含子 SVG 的 `<button>` 上**：`#mobileShareBtn` 若同時在 `<button>` 與內部 `<span>` 掛 `data-text="shareResult"`，語系切換時 `node.textContent = ...` 會覆蓋掉 SVG 圖示。解法：`data-text` 只掛在純文字 `<span>` 上。
- **2026-12-27｜合併額度標籤與進度條口徑一致**：當填寫他處 ISK/KF/PEPP 已用額度時，進度條標籤與百分比須同時讀取 `calc.js` 回傳的 `totalAllowanceUsedOre` 與 `allowanceUsedPct`，避免文字顯示 `0 kr / 300k kr` 而進度條顯示 `100%`。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- **2026-12-27｜不連 BankID／券商 API 匯入持倉**：為守住 100% 離線與零上傳隱私底線，刻意不接入外部券商匯入或即時股價 API。

## 📥 第四層：近期討論收件區（待壓縮）

- `2027-01-01`（v002）：完成 A 軌 `calculator-kit` 同位取代（`se-isk-2025` / `se-isk-2026` 雙 `ruleSets`、2027-01-01 回傳 `notApplicable`、`calc.js` 改薄適配層、`se-isk-skatt.state.v1`↔`v2` 無損遷移與鏡像、10,500 組三方對拍零差異）。整合並升級 `SE-ISK-SKATT-P2-001` 為全 8 數值欄位嚴格驗證（支援千分位空白與全形數字、瑞典逗號小數 SLR、保留原值與顯示本地化 `role="alert"`、衍生結果撤回為 `—` 並停用分享／複製／列印、不自動順延 `reviewDue`）。Chrome 雙端實測無溢位，評審團 2.1 自評 **95/100**（0 P0/P1/P2）。
- `2026-12-27`：完成 `v001 · Beta` 首發實作、20/20 單元測試、`stability-lint --strict` 0 err/0 warn、`stability-smoke` 8/8 gates、評審團 2.1 最終複驗 **94/100**（0 P0/P1/P2），已由 GH 發布員建倉推送。
