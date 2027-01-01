'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "se-isk-skatt",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "SE",
    "jurisdiction": "SE-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2026-12-31",
    "authority": "Skatteverket & Riksgälden",
    "officialUrl": "https://www.skatteverket.se/privat/skatter/vardepapper/investeringssparkontoisk.4.5fc8c94513259a4ba1d800037851.html",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Stockholm",
    "sources": [
      "Inkomstskattelagen (IL) 42 kap. 36-41 §§",
      "Lag (2024:1203) — 2025 tax-free basic level SEK 150,000, SLR 1.96%",
      "Prop. 2025/26:1 & Skatteverket — 2026 tax-free basic level SEK 300,000, SLR 2.55% (30 Nov 2025)"
    ],
    "exclusions": [
      "Excludes bank/broker-specific fee structures, foreign withholding taxes, and KF/PEPP account-level reporting rules"
    ],
    "assumptions": [
      "Tax-free floor (150k / 300k SEK) is shared per person across all ISK, Kapitalförsäkring (KF), and PEPP accounts combined",
      "Annual capital base in quarterly mode follows (Q1 + Q2 + Q3 + Q4 + deposits) / 4 in integer SEK"
    ]
  },
  "ruleSets": [
    {
      "id": "se-isk-2025",
      "from": "2025-01-01",
      "toExclusive": "2026-01-01",
      "paramsRef": "se2025"
    },
    {
      "id": "se-isk-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "se2026"
    }
  ],
  "format": {
    "currency": "SEK",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "quick",
        "quarterly"
      ],
      "default": "quick",
      "privacy": "public",
      "required": true
    },
    {
      "id": "directSek",
      "type": "integer",
      "min": "0",
      "max": "1000000000",
      "default": "500000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "q1Sek",
      "type": "integer",
      "min": "0",
      "max": "1000000000",
      "default": "460000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "q2Sek",
      "type": "integer",
      "min": "0",
      "max": "1000000000",
      "default": "480000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "q3Sek",
      "type": "integer",
      "min": "0",
      "max": "1000000000",
      "default": "510000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "q4Sek",
      "type": "integer",
      "min": "0",
      "max": "1000000000",
      "default": "550000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "depositsSek",
      "type": "integer",
      "min": "0",
      "max": "1000000000",
      "default": "0",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "otherIskUsedSek",
      "type": "integer",
      "min": "0",
      "max": "1000000000",
      "default": "0",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "useCustomSlr",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "customSlrPct",
      "type": "decimal",
      "scale": 2,
      "decimal": ".",
      "allowGrouping": false,
      "min": "0",
      "max": "2500",
      "default": "2.55",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "quick-500k",
      "kind": "synthetic",
      "values": {
        "mode": "quick",
        "directSek": "500000"
      }
    },
    {
      "id": "quick-300k-floor",
      "kind": "synthetic",
      "values": {
        "mode": "quick",
        "directSek": "300000"
      }
    },
    {
      "id": "quick-1m",
      "kind": "synthetic",
      "values": {
        "mode": "quick",
        "directSek": "1000000"
      }
    }
  ],
  "params": {
    "se2025": {
      "activeYear": "2025",
      "slr2025Bps": "196",
      "taxFree2025Sek": "150000",
      "slr2026Bps": "255",
      "taxFree2026Sek": "300000",
      "minSchablonBps": "125",
      "capitalTaxPct": "30"
    },
    "se2026": {
      "activeYear": "2026",
      "slr2025Bps": "196",
      "taxFree2025Sek": "150000",
      "slr2026Bps": "255",
      "taxFree2026Sek": "300000",
      "minSchablonBps": "125",
      "capitalTaxPct": "30"
    }
  },
  "nodes": [
    {
      "id": "isQuarterly",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        {
          "literal": "quarterly"
        }
      ]
    },
    {
      "id": "qSum12",
      "op": "math.add",
      "args": [
        "$in.q1Sek",
        "$in.q2Sek"
      ]
    },
    {
      "id": "qSum34",
      "op": "math.add",
      "args": [
        "$in.q3Sek",
        "$in.q4Sek"
      ]
    },
    {
      "id": "qSum1234",
      "op": "math.add",
      "args": [
        "$n.qSum12",
        "$n.qSum34"
      ]
    },
    {
      "id": "qSumTotal",
      "op": "math.add",
      "args": [
        "$n.qSum1234",
        "$in.depositsSek"
      ]
    },
    {
      "id": "qSumOre",
      "op": "math.mul",
      "args": [
        "$n.qSumTotal",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "qBaseOre",
      "op": "math.divRound",
      "args": [
        "$n.qSumOre",
        {
          "int": "4"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "directOre",
      "op": "math.mul",
      "args": [
        "$in.directSek",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "capitalBaseOre",
      "op": "logic.if",
      "args": [
        "$n.isQuarterly",
        "$n.qBaseOre",
        "$n.directOre"
      ]
    },
    {
      "id": "otherIskUsedOre",
      "op": "math.mul",
      "args": [
        "$in.otherIskUsedSek",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "y25_slrBps",
      "op": "logic.if",
      "args": [
        "$in.useCustomSlr",
        "$in.customSlrPct",
        "$p.slr2025Bps"
      ]
    },
    {
      "id": "y25_slrPlus100",
      "op": "math.add",
      "args": [
        "$n.y25_slrBps",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "y25_schablonRateBps",
      "op": "math.max",
      "args": [
        "$p.minSchablonBps",
        "$n.y25_slrPlus100"
      ]
    },
    {
      "id": "y25_taxFreeLimitOre",
      "op": "math.mul",
      "args": [
        "$p.taxFree2025Sek",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "y25_remAllowRaw",
      "op": "math.sub",
      "args": [
        "$n.y25_taxFreeLimitOre",
        "$n.otherIskUsedOre"
      ]
    },
    {
      "id": "y25_remainingAllowanceOre",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.y25_remAllowRaw"
      ]
    },
    {
      "id": "y25_taxFreeAppliedOre",
      "op": "math.min",
      "args": [
        "$n.capitalBaseOre",
        "$n.y25_remainingAllowanceOre"
      ]
    },
    {
      "id": "y25_taxableBaseOre",
      "op": "math.sub",
      "args": [
        "$n.capitalBaseOre",
        "$n.y25_taxFreeAppliedOre"
      ]
    },
    {
      "id": "y25_otherClampedOre",
      "op": "math.min",
      "args": [
        "$n.otherIskUsedOre",
        "$n.y25_taxFreeLimitOre"
      ]
    },
    {
      "id": "y25_totalAllowRaw",
      "op": "math.add",
      "args": [
        "$n.y25_taxFreeAppliedOre",
        "$n.y25_otherClampedOre"
      ]
    },
    {
      "id": "y25_totalAllowanceUsedOre",
      "op": "math.min",
      "args": [
        "$n.y25_taxFreeLimitOre",
        "$n.y25_totalAllowRaw"
      ]
    },
    {
      "id": "y25_schablonIntaktOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.y25_taxableBaseOre",
        "$n.y25_schablonRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "y25_annualTaxOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.y25_schablonIntaktOre",
        "$p.capitalTaxPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "y25_monthlyTaxOre",
      "op": "math.divRound",
      "args": [
        "$n.y25_annualTaxOre",
        {
          "int": "12"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "y25_isFullyTaxFree",
      "op": "logic.eq",
      "args": [
        "$n.y25_taxableBaseOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "y25_statutoryTaxRateMillipct",
      "op": "math.mulDivRound",
      "args": [
        "$n.y25_schablonRateBps",
        "$p.capitalTaxPct",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "y26_slrBps",
      "op": "logic.if",
      "args": [
        "$in.useCustomSlr",
        "$in.customSlrPct",
        "$p.slr2026Bps"
      ]
    },
    {
      "id": "y26_slrPlus100",
      "op": "math.add",
      "args": [
        "$n.y26_slrBps",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "y26_schablonRateBps",
      "op": "math.max",
      "args": [
        "$p.minSchablonBps",
        "$n.y26_slrPlus100"
      ]
    },
    {
      "id": "y26_taxFreeLimitOre",
      "op": "math.mul",
      "args": [
        "$p.taxFree2026Sek",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "y26_remAllowRaw",
      "op": "math.sub",
      "args": [
        "$n.y26_taxFreeLimitOre",
        "$n.otherIskUsedOre"
      ]
    },
    {
      "id": "y26_remainingAllowanceOre",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.y26_remAllowRaw"
      ]
    },
    {
      "id": "y26_taxFreeAppliedOre",
      "op": "math.min",
      "args": [
        "$n.capitalBaseOre",
        "$n.y26_remainingAllowanceOre"
      ]
    },
    {
      "id": "y26_taxableBaseOre",
      "op": "math.sub",
      "args": [
        "$n.capitalBaseOre",
        "$n.y26_taxFreeAppliedOre"
      ]
    },
    {
      "id": "y26_otherClampedOre",
      "op": "math.min",
      "args": [
        "$n.otherIskUsedOre",
        "$n.y26_taxFreeLimitOre"
      ]
    },
    {
      "id": "y26_totalAllowRaw",
      "op": "math.add",
      "args": [
        "$n.y26_taxFreeAppliedOre",
        "$n.y26_otherClampedOre"
      ]
    },
    {
      "id": "y26_totalAllowanceUsedOre",
      "op": "math.min",
      "args": [
        "$n.y26_taxFreeLimitOre",
        "$n.y26_totalAllowRaw"
      ]
    },
    {
      "id": "y26_schablonIntaktOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.y26_taxableBaseOre",
        "$n.y26_schablonRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "y26_annualTaxOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.y26_schablonIntaktOre",
        "$p.capitalTaxPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "y26_monthlyTaxOre",
      "op": "math.divRound",
      "args": [
        "$n.y26_annualTaxOre",
        {
          "int": "12"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "y26_isFullyTaxFree",
      "op": "logic.eq",
      "args": [
        "$n.y26_taxableBaseOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "y26_statutoryTaxRateMillipct",
      "op": "math.mulDivRound",
      "args": [
        "$n.y26_schablonRateBps",
        "$p.capitalTaxPct",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "isActive2025",
      "op": "logic.eq",
      "args": [
        "$p.activeYear",
        {
          "literal": "2025"
        }
      ]
    },
    {
      "id": "activeYear",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        {
          "int": "2025"
        },
        {
          "int": "2026"
        }
      ]
    },
    {
      "id": "activeSlrBps",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_slrBps",
        "$n.y26_slrBps"
      ]
    },
    {
      "id": "activeSchablonRateBps",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_schablonRateBps",
        "$n.y26_schablonRateBps"
      ]
    },
    {
      "id": "activeTaxFreeLimitOre",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_taxFreeLimitOre",
        "$n.y26_taxFreeLimitOre"
      ]
    },
    {
      "id": "activeRemainingAllowanceOre",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_remainingAllowanceOre",
        "$n.y26_remainingAllowanceOre"
      ]
    },
    {
      "id": "activeTaxFreeAppliedOre",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_taxFreeAppliedOre",
        "$n.y26_taxFreeAppliedOre"
      ]
    },
    {
      "id": "activeTotalAllowanceUsedOre",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_totalAllowanceUsedOre",
        "$n.y26_totalAllowanceUsedOre"
      ]
    },
    {
      "id": "activeTaxableBaseOre",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_taxableBaseOre",
        "$n.y26_taxableBaseOre"
      ]
    },
    {
      "id": "activeSchablonIntaktOre",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_schablonIntaktOre",
        "$n.y26_schablonIntaktOre"
      ]
    },
    {
      "id": "activeAnnualTaxOre",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_annualTaxOre",
        "$n.y26_annualTaxOre"
      ]
    },
    {
      "id": "activeMonthlyTaxOre",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_monthlyTaxOre",
        "$n.y26_monthlyTaxOre"
      ]
    },
    {
      "id": "activeIsFullyTaxFree",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_isFullyTaxFree",
        "$n.y26_isFullyTaxFree"
      ]
    },
    {
      "id": "activeStatutoryTaxRateMillipct",
      "op": "logic.if",
      "args": [
        "$n.isActive2025",
        "$n.y25_statutoryTaxRateMillipct",
        "$n.y26_statutoryTaxRateMillipct"
      ]
    },
    {
      "id": "savings2026Vs2025Ore",
      "op": "math.sub",
      "args": [
        "$n.y25_annualTaxOre",
        "$n.y26_annualTaxOre"
      ]
    },
    {
      "id": "yearCostCompare",
      "op": "compare.cost",
      "planIds": [
        "2025",
        "2026"
      ],
      "args": [
        "$n.y25_annualTaxOre",
        "$n.y26_annualTaxOre"
      ]
    }
  ],
  "outputs": [
    {
      "id": "capitalBaseOre",
      "ref": "$n.capitalBaseOre",
      "type": "money"
    },
    {
      "id": "activeYear",
      "ref": "$n.activeYear",
      "type": "integer"
    },
    {
      "id": "activeSlrBps",
      "ref": "$n.activeSlrBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "activeSchablonRateBps",
      "ref": "$n.activeSchablonRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "activeStatutoryTaxRateMillipct",
      "ref": "$n.activeStatutoryTaxRateMillipct",
      "type": "integer",
      "unit": "millipct"
    },
    {
      "id": "activeTaxFreeLimitOre",
      "ref": "$n.activeTaxFreeLimitOre",
      "type": "money"
    },
    {
      "id": "activeRemainingAllowanceOre",
      "ref": "$n.activeRemainingAllowanceOre",
      "type": "money"
    },
    {
      "id": "activeTaxFreeAppliedOre",
      "ref": "$n.activeTaxFreeAppliedOre",
      "type": "money"
    },
    {
      "id": "activeTotalAllowanceUsedOre",
      "ref": "$n.activeTotalAllowanceUsedOre",
      "type": "money"
    },
    {
      "id": "activeTaxableBaseOre",
      "ref": "$n.activeTaxableBaseOre",
      "type": "money"
    },
    {
      "id": "activeSchablonIntaktOre",
      "ref": "$n.activeSchablonIntaktOre",
      "type": "money"
    },
    {
      "id": "activeAnnualTaxOre",
      "ref": "$n.activeAnnualTaxOre",
      "type": "money"
    },
    {
      "id": "activeMonthlyTaxOre",
      "ref": "$n.activeMonthlyTaxOre",
      "type": "money"
    },
    {
      "id": "activeIsFullyTaxFree",
      "ref": "$n.activeIsFullyTaxFree",
      "type": "boolean"
    },
    {
      "id": "y25_slrBps",
      "ref": "$n.y25_slrBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "y25_schablonRateBps",
      "ref": "$n.y25_schablonRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "y25_statutoryTaxRateMillipct",
      "ref": "$n.y25_statutoryTaxRateMillipct",
      "type": "integer",
      "unit": "millipct"
    },
    {
      "id": "y25_taxFreeLimitOre",
      "ref": "$n.y25_taxFreeLimitOre",
      "type": "money"
    },
    {
      "id": "y25_remainingAllowanceOre",
      "ref": "$n.y25_remainingAllowanceOre",
      "type": "money"
    },
    {
      "id": "y25_taxFreeAppliedOre",
      "ref": "$n.y25_taxFreeAppliedOre",
      "type": "money"
    },
    {
      "id": "y25_totalAllowanceUsedOre",
      "ref": "$n.y25_totalAllowanceUsedOre",
      "type": "money"
    },
    {
      "id": "y25_taxableBaseOre",
      "ref": "$n.y25_taxableBaseOre",
      "type": "money"
    },
    {
      "id": "y25_schablonIntaktOre",
      "ref": "$n.y25_schablonIntaktOre",
      "type": "money"
    },
    {
      "id": "y25_annualTaxOre",
      "ref": "$n.y25_annualTaxOre",
      "type": "money"
    },
    {
      "id": "y25_monthlyTaxOre",
      "ref": "$n.y25_monthlyTaxOre",
      "type": "money"
    },
    {
      "id": "y25_isFullyTaxFree",
      "ref": "$n.y25_isFullyTaxFree",
      "type": "boolean"
    },
    {
      "id": "y26_slrBps",
      "ref": "$n.y26_slrBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "y26_schablonRateBps",
      "ref": "$n.y26_schablonRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "y26_statutoryTaxRateMillipct",
      "ref": "$n.y26_statutoryTaxRateMillipct",
      "type": "integer",
      "unit": "millipct"
    },
    {
      "id": "y26_taxFreeLimitOre",
      "ref": "$n.y26_taxFreeLimitOre",
      "type": "money"
    },
    {
      "id": "y26_remainingAllowanceOre",
      "ref": "$n.y26_remainingAllowanceOre",
      "type": "money"
    },
    {
      "id": "y26_taxFreeAppliedOre",
      "ref": "$n.y26_taxFreeAppliedOre",
      "type": "money"
    },
    {
      "id": "y26_totalAllowanceUsedOre",
      "ref": "$n.y26_totalAllowanceUsedOre",
      "type": "money"
    },
    {
      "id": "y26_taxableBaseOre",
      "ref": "$n.y26_taxableBaseOre",
      "type": "money"
    },
    {
      "id": "y26_schablonIntaktOre",
      "ref": "$n.y26_schablonIntaktOre",
      "type": "money"
    },
    {
      "id": "y26_annualTaxOre",
      "ref": "$n.y26_annualTaxOre",
      "type": "money"
    },
    {
      "id": "y26_monthlyTaxOre",
      "ref": "$n.y26_monthlyTaxOre",
      "type": "money"
    },
    {
      "id": "y26_isFullyTaxFree",
      "ref": "$n.y26_isFullyTaxFree",
      "type": "boolean"
    },
    {
      "id": "savings2026Vs2025Ore",
      "ref": "$n.savings2026Vs2025Ore",
      "type": "money"
    },
    {
      "id": "yearCostCompare",
      "ref": "$n.yearCostCompare",
      "type": "comparison"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi",
        "refs": [
          "activeAnnualTaxOre",
          "activeMonthlyTaxOre"
        ]
      },
      {
        "type": "compare",
        "refs": [
          "yearCostCompare"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "calculator",
      "breakdown"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "SE-ISK-2026-FLOOR-200K",
      "SE-ISK-2026-EXACT-300K",
      "SE-ISK-2026-500K-STD",
      "SE-ISK-2026-1M-STD",
      "SE-ISK-2026-2.3M-STD",
      "SE-ISK-2025-150K-FLOOR",
      "SE-ISK-2025-500K-STD",
      "SE-ISK-2026-QUARTERLY-AVG",
      "SE-ISK-2026-OTHER-ISK-SLR-FLOOR",
      "SE-ISK-2026-MAX-1B"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "comparison",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
