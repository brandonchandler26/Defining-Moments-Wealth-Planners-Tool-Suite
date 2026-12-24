#!/usr/bin/env python3
"""Checks tools/tax-calculator.html offline in Chrome.

python3 tax-data/verify.py            earlier years must match tax-data/golden.json exactly
python3 tax-data/verify.py --record   adds years missing from golden.json (never edits recorded ones)

Needs Python Playwright and Chrome or Chromium. golden.json holds AGI, federal, state and total tax
for 408 mixed scenarios per year (8 per state and DC). A changed number in a recorded year is an
error to explain, not something to re-record.
"""
import json, pathlib, shutil, sys, tempfile
from playwright.sync_api import sync_playwright

here = pathlib.Path(__file__).resolve().parent
golden_path = here / 'golden.json'
golden = json.loads(golden_path.read_text()) if golden_path.exists() else {}
page_src = (here.parent / 'tools' / 'tax-calculator.html').read_bytes().decode('utf-8').replace('\r\n', '\n')
for anchor, hook in (('  const calculateFinancials = rawScenarioData => {', '  window.__init = initialScenarioState;\n'),
                     ('  const scenarioCalculations = useMemo(', '  window.__calc = calculateFinancials;\n')):
    assert page_src.count(anchor) == 1, 'test hook anchor moved: ' + anchor
    page_src = page_src.replace(anchor, hook + anchor)

RUN = r'''year => {
  bindTaxYear(year);
  let seed = 2027; const R = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const amt = (p, m) => R() < p ? Math.round(R() * m) : 0, out = [];
  const states = Object.keys(StateTaxData), statuses = ['single', 'mfj', 'mfs', 'hoh'];
  for (let i = 0; i < 408; i++) {
    const fs = statuses[Math.floor(i / 51) % 4], joint = fs === 'mfj', by = 1936 + Math.floor(R() * 60), sby = 1936 + Math.floor(R() * 60);
    const d = { ...window.__init, filingStatus: fs, selectedState: states[i % 51], birthYearOfOldestFiler: by, spouseBirthYear: sby,
      w2IncomeP1: amt(.6, 400000), w2IncomeP2: joint ? amt(.4, 150000) : 0, selfEmploymentIncome: amt(.2, 150000),
      form1099RIncome: amt(.5, 150000), form1099RIncomeP2: joint ? amt(.4, 90000) : 0, socialSecurityIncome: amt(.5, 48000),
      taxableInterest: amt(.5, 30000), qualifiedDividends: amt(.4, 60000), longTermCapitalGains: amt(.4, 300000), rothConversion: amt(.2, 100000),
      traditional401k: amt(.3, 26000), saltTaxes: amt(.5, 60000), mortgageInterest: amt(.4, 40000), charitableContributions: amt(.4, 30000),
      numChildren: fs === 'single' ? 0 : Math.floor(R() * 4) };
    d.numFilers65Plus = (year - by >= 65 ? 1 : 0) + (joint && year - sby >= 65 ? 1 : 0);
    const r = window.__calc(d);
    out.push([r.calculatedAGI, r.netFederalIncomeTax, r.stateIncomeTax, r.totalEstimatedTax].map(v => Math.round(v * 100) / 100));
  }
  return out;
}'''
problems = []
with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    test_page = pathlib.Path(tmp) / 'tool.html'
    test_page.write_text(page_src, encoding='utf-8')
    exe = shutil.which('google-chrome') or shutil.which('chromium')
    browser = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
    page = browser.new_context(offline=True).new_page()
    page.on('pageerror', lambda e: problems.append('page error: ' + str(e)))
    page.goto(test_page.as_uri())
    page.wait_for_function('() => !!window.__calc')
    years = page.evaluate('TaxYears.list()')
    for year in years:
        got, want = page.evaluate(RUN, year), golden.get(str(year))
        if any(v is None or v != v for row in got for v in row):
            problems.append(f'{year}: a result is not a number')
        if want is None:
            if '--record' in sys.argv:
                golden[str(year)] = got
                print(year, 'recorded')
            else:
                print(year, 'not in golden.json yet: check it by hand against the source tables, then run with --record')
        else:
            diffs = [i for i, (a, b) in enumerate(zip(got, want)) if any(abs(x - y) > .01 for x, y in zip(a, b))]
            print(year, 'matches golden.json' if not diffs else f'{len(diffs)} scenarios differ, first #{diffs[0]}: {want[diffs[0]]} -> {got[diffs[0]]}')
            if diffs:
                problems.append(f'{year}: results changed')
    # Every bracket table must rise, start at zero and end open.
    problems += page.evaluate('''() => { const bad = [];
      for (const y of TaxYears.list()) { bindTaxYear(y);
        if (FinancialConstants.currentYear !== y) bad.push(y + ': currentYear');
        for (const t of ['federalBrackets', 'capitalGainsBrackets']) for (const [fs, rows] of Object.entries(FinancialConstants[t]))
          if (rows[0].min !== 0 || rows.at(-1).max !== Infinity || rows.some((r, i) => r.max <= r.min || (i && (r.min !== rows[i - 1].max || r.rate <= rows[i - 1].rate)))) bad.push(y + ' ' + t + ' ' + fs);
        if (y !== TaxYears.BASE_YEAR) for (const s of Object.keys(StateTaxData)) if (/^Not reviewed/.test((TaxYears.stateStatus(s) || {}).note || '')) bad.push(y + ': no status note for ' + s); }
      return bad; }''')
    browser.close()
if '--record' in sys.argv:
    golden_path.write_text(json.dumps(golden, separators=(',', ':')).replace('],[', '],\n[') + '\n')
print('PROBLEMS:\n  ' + '\n  '.join(problems) if problems else 'All checks passed.')
sys.exit(bool(problems))
