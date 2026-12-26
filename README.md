# BC Planning Tools

A browser-based suite of financial planning tools. Every tool is a standalone HTML page that runs locally, with no server, install, or build step.

## Getting started

1. Clone or download this repository and keep the folder structure intact.
2. Open `index.html` in a modern browser (Chrome, Edge, or Safari).
3. Pick a tool from the sidebar. Client profile data is shared across tools through the browser's `localStorage`.

## Tools

| Tool | File |
| --- | --- |
| Client Profile | `tools/client-profile.html` |
| Cash Flow Calculator | `tools/cashflow-calculator.html` |
| Effective Tax Calculator | `tools/tax-calculator.html` |
| RMD vs Roth Conversion | `tools/rmd-roth-tool.html` |
| Roth Conversion Ladder | `tools/conversion-ladder.html` |
| Money Flow Builder | `tools/money-flow.html` |
| Tax-Aware Rebalancing | `tools/tax-aware-rebalancing-tool.html` |
| Rebalance Gain/Loss Summary | `tools/rebalance-gain-loss-summary.html` |
| Investment Tax Efficiency | `tools/investment-tax-efficiency-dashboard.html` |
| Social Security Break-Even | `tools/social-security-breakeven.html` |
| W-4P Withholding Helper | `tools/w4p-helper.html` |
| Year-End Moves | `tools/year-end-moves.html` |
| Fund Evaluation Engine | `tools/fund-evaluation-engine.html` |
| Acquisition Tracker | `tools/acquisition-tracker.html` |
| Learning Resources | `tools/learning-resources.html` |
| Fund Research | `research/index.html` |
| Advisor Task Dashboard | `task-dashboard.html` |

`tools/present.js` is a shared helper loaded by several tools. Tax tables, limits, and other shared code are embedded in each page.

The Effective Tax Calculator covers 2026 and 2027, with a switch at the top. Its yearly figures are kept in `tax-data/`; see `tax-data/README.md` to add a year.

### Tax Calculator to RMD vs Roth

**Import data to RMD vs Roth tool**, in the Tax Calculator's Scenario Manager, opens the RMD tool with that scenario as the base income. In the RMD tool, **How taxes are figured** switches between a simple flat rate and imported tax data, and its drop-down also lists every scenario saved in the Tax Calculator. In imported mode the RMD tool loads `tools/tax-calculator.html` in a hidden frame and uses its tax engine for each projected year, so keep both files in the same folder.

## Privacy

Everything entered stays in your browser's local storage. Nothing is sent to a server.

## Disclaimer

These tools are for planning and illustration only and do not constitute tax, legal, or investment advice. Verify figures before client use.

© 2026 BC Planning Tools
