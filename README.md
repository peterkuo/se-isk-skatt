# SE ISK Tax Calculator

An offline-first Swedish **Investeringssparkonto (ISK)** annual flat tax (*schablonskatt*) estimator for **2025** and **2026**, built to run 100% locally in your browser with zero server uploads.

## Key Features

- **2025 & 2026 Swedish Statutory Rates**:
  - **2026**: **300,000 SEK** tax-free basic level (*skattefri grundnivå*), Statslåneränta (SLR, 30 Nov 2025) **2.55%** → **3.55%** imputed income (*schablonränta*) → **1.065%** effective tax on taxable capital.
  - **2025**: **150,000 SEK** tax-free basic level, SLR (30 Nov 2024) **1.96%** → **2.96%** imputed income → **0.888%** effective tax on taxable capital.
  - Automatic enforcement of Sweden's **1.25%** minimum *schablonränta* floor.
- **Two Calculation Modes**:
  - **Quick estimate**: Enter your average ISK *kapitalunderlag* directly or tap presets (`150k`, `300k`, `500k`, `1M`, `2M` SEK).
  - **Quarterly (Q1–Q4)**: Compute *kapitalunderlag* from `1 Jan`, `1 Apr`, `1 Jul`, `1 Oct` balances plus annual deposits/transfers in: `(Q1 + Q2 + Q3 + Q4 + Insättningar) ÷ 4`.
- **2025 vs 2026 Comparison & Depå Break-Even**: Instantly shows how much the 300k SEK tax-free floor saves in 2026 vs 2025, plus the annual return needed to beat a standard 30% capital gains account (*Depå / AF-konto*).
- **Exceptions & Custom SLR**: Collapsible panel to deduct allowance already used in other ISK / Kapitalförsäkring (KF) / PEPP accounts, or simulate a custom Statslåneränta.
- **Bilingual (`sv` / `en`) & A4 Print Sheet**: Supports Swedish and English (falling back to English for unsupported primary languages) and prints a clean A4 summary sheet.

> **Disclaimer**: Strictly designed for Swedish ISK estimation (`Sweden · SE`). Calculations run locally on your device for reference only and do not constitute official tax, legal, or financial advice. Verify final figures against Skatteverket and Riksgälden.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/se-isk-skatt/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that never updates itself or makes network requests.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
