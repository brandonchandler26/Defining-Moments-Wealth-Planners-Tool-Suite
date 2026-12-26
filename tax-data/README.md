# Tax-year data for the Tax Calculator

`tools/tax-calculator.html` is one self-contained offline page. Its yearly figures come from `tax-years.js` in this folder, which `build.py` copies into the page. Edit `tax-years.js`, never the copy inside the page.

| File | Purpose |
| --- | --- |
| `tax-years.js` | Every tax year after 2026, each listing only what changed, with sources and a status note per state |
| `tax-history.js` | Federal brackets 1990 to 2027 and Social Security COLAs, with average yearly growth. Used by the RMD vs Roth tool's "Bracket & COLA growth" card |
| `build.py` | Copies both data files into the pages that use them |
| `verify.py` | Runs the page offline and compares every recorded year with `golden.json` |
| `verify-history.py` | Checks `tax-history.js` inside both pages, offline |
| `golden.json` | Recorded results for 408 scenarios per year |

The base year, 2026, lives in the page itself (`constants.js`, `state-tax-data.js` and `state-rules-2026.js` blocks). The state engines read a yearly amount with `P('ST.name', 2026 amount)`. Search the page for `P('` to see every name a new year can set.

## Adding a year

1. Copy the newest entry in `YEARS`, change the year, and keep only what changed. Years stack, so a figure left out carries over from the year before.
2. Fill it from primary sources:
   - Federal brackets, deductions, AMT, QBI, credits, estate and gift: the IRS revenue procedure published in October or November.
   - 401(k), IRA, SIMPLE, Roth, QCD: the IRS cost-of-living notice published in November.
   - HSA and HDHP: the IRS revenue procedure published in May.
   - Wage base and earnings test: the SSA fact sheet published in October.
   - Part B premium and IRMAA: the CMS fact sheet published in October or November.
   - Mileage: the IRS notice, usually mid to late December.
   - States: each revenue department. Start with Missouri (withholding formula) and Kansas (rate-trigger notice). EY's yearly state withholding chart helps find changes, but is not the source.
3. Check provisions with end dates. The senior, tips, overtime and car-loan interest deductions cover 2025 to 2028. The higher SALT cap runs through 2029 and returns to $10,000 in 2030.
4. Give every state with an income tax a `stateStatus` note. Never estimate a figure: if a state has not published, use `carried` or `partial` and say what is missing.
5. A new rule, not just a new number, needs a code change in the page as well.
6. Run `python3 tax-data/build.py`, then `python3 tax-data/verify.py`. Earlier years must match.
7. In `tax-history.js`, add the year's single and joint bracket starts, the standard deductions and the new COLA. The averages and projections update themselves. If a law moved the brackets, add a `LAW_CHANGES` note and make sure `bracketBump` still follows a line that only inflation moved. Run the build again, then `python3 tax-data/verify-history.py`.
8. Check the new year by hand against the source tables, then run `python3 tax-data/verify.py --record`.

The switch is a two-way toggle while there are two years. A third year turns it into a drop-down, newest first. The page opens on the current calendar year.

## Still open for 2027 (as of December 23, 2026)

- IRS standard mileage rates.
- Georgia: whether the 4.865% rate and higher deductions take effect.
- Colorado: the lawsuit against Amendment 87.
- Missouri: the 2027 public pension cap.
- States marked `carried` or `partial` in `tax-years.js`.
