#!/usr/bin/env python3
"""Checks tax-history.js inside both pages, offline: python3 tax-data/verify-history.py

Needs Python Playwright and Chrome or Chromium.
"""
import pathlib, shutil, sys
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
CHECK = r'''() => { const T = TaxHistory, C = FinancialConstants, bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const median = a => a.sort((x, y) => x - y)[a.length >> 1];
  for (let y = T.FIRST; y <= T.LAST; y++) for (const s of ['single', 'mfj']) {
    const b = T.brackets(y, s);
    ok(b.every((r, i) => Number.isFinite(r.over) && (!i || r.over > b[i - 1].over)), y + ' ' + s + ': starts must rise');
    if (y === T.FIRST) continue;
    ok(Number.isFinite(T.colaPaid(y)), y + ': COLA missing');
    // The line used for the average must agree with the typical bracket that year.
    const a = T.brackets(y - 1, s);
    if (a.length === b.length && a.every((r, i) => r.rate === b[i].rate)) {
      const typical = median(b.slice(1).map((r, i) => (r.over / a[i + 1].over - 1) * 100));
      ok(Math.abs(typical - T.bracketBump(y)) < .3, y + ' ' + s + ': bump ' + T.bracketBump(y).toFixed(2) + ' vs typical ' + typical.toFixed(2));
    }
  }
  // History must equal the figures the tools already use for the page's base year.
  const base = C.currentYear || 2026;
  for (const s of ['single', 'mfj']) {
    ok(JSON.stringify(T.brackets(base, s).map(r => r.over)) === JSON.stringify(C.federalBrackets[s].map(r => r.min)), base + ' ' + s + ': differs from FinancialConstants');
    ok(T.standardDeduction(base, s) === C.standardDeduction[s], base + ' ' + s + ': standard deduction differs');
  }
  const same = T.projectFederal(C, 2026, 2026, 2.6), up = T.projectFederal(C, 2026, 2036, 2.6);
  ok(JSON.stringify(same.federalBrackets) === JSON.stringify(C.federalBrackets), 'base year must not change');
  for (const t of ['federalBrackets', 'capitalGainsBrackets']) for (const [s, rows] of Object.entries(up[t])) {
    ok(rows[0].min === 0 && rows.at(-1).max === Infinity && rows.every((r, i) => r.max > r.min && (!i || r.min === rows[i - 1].max)), 'projected ' + t + ' ' + s);
    ok(rows.every((r, i) => r.rate === C[t][s][i].rate), 'rates must not change: ' + t + ' ' + s);
  }
  ok(up.standardDeduction.seniorDeduction === C.standardDeduction.seniorDeduction, 'senior deduction is not indexed');
  ok(Math.abs(T.grow(1000, 10, 2) - 1210) < 1e-9 && T.grow(1000, 10, -3) === 1000, 'grow');
  return bad; }'''
problems = []
with sync_playwright() as p:
    exe = shutil.which('google-chrome') or shutil.which('chromium')
    browser = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
    for name in ('rmd-roth-tool.html', 'tax-calculator.html'):
        page = browser.new_context(offline=True).new_page()
        page.on('pageerror', lambda e, n=name: problems.append(f'{n}: page error: {e}'))
        page.goto((root / 'tools' / name).as_uri())
        page.wait_for_function('() => typeof TaxHistory !== "undefined" && document.querySelector("#root")?.children.length > 0')
        problems += [f'{name}: {m}' for m in page.evaluate(CHECK)]
    browser.close()
print('PROBLEMS:\n  ' + '\n  '.join(problems) if problems else 'All checks passed.')
sys.exit(bool(problems))
