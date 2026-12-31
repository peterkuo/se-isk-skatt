# LAW-SPEC: Sweden 2026 ISK Tax (SEK 300,000 Tax-Free Floor & 1.065% Effective Rate) (`se-isk-skatt`)

## 1. Metadata & Effective Window
- **App Slug**: `se-isk-skatt`
- **Jurisdiction**: Sweden (SE — Skatteverket)
- **Statute / Scheme**: Inkomstskattelagen Kap. 42 (2026 ISK / Kapitalförsäkring — Tax-Free Floor Raised to SEK 300,000; Statslåneränta 30 Nov 2025 = 2.55% + 1.00% = 3.55% Schablonintäkt × 30% Capital Tax = 1.065% Effective Rate)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: SEK (kr); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Skatteverket (Swedish Tax Agency) | Skatt på investeringssparkonto (ISK) 2026 — Skattefri grundnivå 300 000 kr, Statslåneränta 2,55 %, Schablonintäkt 3,55 %, Effektiv skatt 1,065 % | https://www.skatteverket.se/privat/skatter/vardepapper/investeringssparkontoisk.4.5fc8c94513259a4ba1d800037851.html |
| S2 | Riksgälden / Skatteverket | Statslåneränta per 30 november 2025 (2,55 % för inkomstår 2026) | https://www.riksgalden.se/sv/var-verksamhet/statslanerantan/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `capitalBaseSek` | number | `>= 0` | `500000` | Annual ISK *kapitalunderlag* (`(Q1 + Q2 + Q3 + Q4 + deposits) / 4`) in SEK. |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **2026 Tax-Free Floor (*Skattefri grundnivå*)**: **`SEK 300,000`** per individual across all ISK, KF, and PEPP accounts (doubled from `SEK 150,000` in 2025).
2. **2026 Statslåneränta (SLR, 30 Nov 2025)**: **`2.55%`**.
3. **2026 Schablonintäkt Rate**: `max(1.25%, 2.55% + 1.00%)` = **`3.55%`**.
4. **2026 Effective ISK Tax Rate**: `3.55% × 30%` = **`1.065%`** (`0.01065`) on `max(0, capitalBaseSek - 300,000)`.

### 3.3 Exact Calculation Algorithm
```text
taxableBaseSek = max(0, capitalBaseSek - 300000)
schablonIntaktSek = round2(taxableBaseSek * 0.0355)
iskTaxSek = round2(schablonIntaktSek * 0.30) # = round2(taxableBaseSek * 0.01065)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Capital base SEK 200,000 <= SEK 300,000 -> SEK 0.00 tax)**: `capitalBaseSek=200000, taxableBaseSek=0, iskTaxSek=0` (S1).
2. **Case 2 (Capital base SEK 300,000 exact 2026 floor -> SEK 0.00 tax)**: `capitalBaseSek=300000, taxableBaseSek=0, iskTaxSek=0` (S1).
3. **Case 3 (Capital base SEK 500,000 -> taxable SEK 200,000 × 1.065% = SEK 2,130.00 tax)**: `capitalBaseSek=500000, taxableBaseSek=200000, schablonIntaktSek=7100, iskTaxSek=2130` (S1, S2).
4. **Case 4 (Capital base SEK 1,000,000 -> taxable SEK 700,000 × 1.065% = SEK 7,455.00 tax)**: `capitalBaseSek=1000000, taxableBaseSek=700000, schablonIntaktSek=24850, iskTaxSek=7455` (S1).
5. **Case 5 (Capital base SEK 2,300,000 -> taxable SEK 2,000,000 × 1.065% = SEK 21,300.00 tax)**: `capitalBaseSek=2300000, taxableBaseSek=2000000, iskTaxSek=21300` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Sweden 2026 ISK tax (SEK 300,000 tax-free floor, SLR 2.55% -> 3.55% schablonintäkt -> 1.065% effective rate) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B13 NO-SE | `verified-enacted-in-force` | MATCH (LOW): calc.js TAX_YEARS[2026] (SEK 300,000 floor, 2.55% SLR, 3.55% schablon, 1.065% effective rate) matches all 5 spot checks to exact øre. | S1, S2 |
