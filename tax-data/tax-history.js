/* inlined: tax-history.js */
/**
 * TaxHistory - federal income tax brackets for 1990-2027 and Social Security COLAs, with the
 * average yearly growth of each, for long-range projections. Works offline.
 *
 * Edit this file, never the copies inside the pages, then run `python3 tax-data/build.py` and
 * `python3 tax-data/verify-history.py`.
 *
 * Sources: Congressional Research Service RL34498 (1990-2013 and 2017-2026), Tax Foundation
 * historical tables (1990-2025), PSLmodels Tax-Calculator (2013-2026), Rev. Proc. 2025-32 (2026),
 * Rev. Proc. 2026-35 (2027), SSA Office of the Chief Actuary COLA series (1990-2026).
 *
 * WHAT COUNTS AS INFLATION: bracket dollars also jump when Congress rewrites them. The yearly
 * bump therefore follows one line no law reset through 2025: the income where today's 22%
 * bracket starts for a single filer (28% in 1990, 25% from 2003). For 2026 it follows the start
 * of the 24% bracket, because the 2025 tax law gave the 10% and 12% brackets an extra increase.
 */
const TaxHistory = (function () {
    'use strict';
    // Rates that apply from 1990 on, newest set last. A year uses the last set at or before it.
    const RATES = {
        1990: [15, 28, 33, 28], 1991: [15, 28, 31], 1993: [15, 28, 31, 36, 39.6],
        2001: [15, 27.5, 30.5, 35.5, 39.1], 2002: [10, 15, 27, 30, 35, 38.6],
        2003: [10, 15, 25, 28, 33, 35], 2013: [10, 15, 25, 28, 33, 35, 39.6],
        2018: [10, 12, 22, 24, 32, 35, 37]
    };
    // year: [single starts, joint starts, standard deduction single, joint]. The first bracket starts at 0.
    // 1990: the 33% band's upper end varied with exemptions; these assume one for single, two for joint.
    const YEARS = {
        1990: [[19450, 47050, 109100], [32450, 78400, 185730], 3250, 5450],
        1991: [[20350, 49300], [34000, 82150], 3400, 5700],
        1992: [[21450, 51900], [35800, 86500], 3600, 6000],
        1993: [[22100, 53500, 115000, 250000], [36900, 89150, 140000, 250000], 3700, 6200],
        1994: [[22750, 55100, 115000, 250000], [38000, 91850, 140000, 250000], 3800, 6350],
        1995: [[23350, 56550, 117950, 256500], [39000, 94250, 143600, 256500], 3900, 6550],
        1996: [[24000, 58150, 121300, 263750], [40100, 96900, 147700, 263750], 4000, 6700],
        1997: [[24650, 59750, 124650, 271050], [41200, 99600, 151750, 271050], 4150, 6900],
        1998: [[25350, 61400, 128100, 278450], [42350, 102300, 155950, 278450], 4250, 7100],
        1999: [[25750, 62450, 130250, 283150], [43050, 104050, 158550, 283150], 4300, 7200],
        2000: [[26250, 63550, 132600, 288350], [43850, 105950, 161450, 288350], 4400, 7350],
        2001: [[27050, 65550, 136750, 297350], [45200, 109250, 166500, 297350], 4550, 7600],
        2002: [[6000, 27950, 67700, 141250, 307050], [12000, 46700, 112850, 171950, 307050], 4700, 7850],
        2003: [[7000, 28400, 68800, 143500, 311950], [14000, 56800, 114650, 174700, 311950], 4750, 9500],
        2004: [[7150, 29050, 70350, 146750, 319100], [14300, 58100, 117250, 178650, 319100], 4850, 9700],
        2005: [[7300, 29700, 71950, 150150, 326450], [14600, 59400, 119950, 182800, 326450], 5000, 10000],
        2006: [[7550, 30650, 74200, 154800, 336550], [15100, 61300, 123700, 188450, 336550], 5150, 10300],
        2007: [[7825, 31850, 77100, 160850, 349700], [15650, 63700, 128500, 195850, 349700], 5350, 10700],
        2008: [[8025, 32550, 78850, 164550, 357700], [16050, 65100, 131450, 200300, 357700], 5450, 10900],
        2009: [[8350, 33950, 82250, 171550, 372950], [16700, 67900, 137050, 208850, 372950], 5700, 11400],
        2010: [[8375, 34000, 82400, 171850, 373650], [16750, 68000, 137300, 209250, 373650], 5700, 11400],
        2011: [[8500, 34500, 83600, 174400, 379150], [17000, 69000, 139350, 212300, 379150], 5800, 11600],
        2012: [[8700, 35350, 85650, 178650, 388350], [17400, 70700, 142700, 217450, 388350], 5950, 11900],
        2013: [[8925, 36250, 87850, 183250, 398350, 400000], [17850, 72500, 146400, 223050, 398350, 450000], 6100, 12200],
        2014: [[9075, 36900, 89350, 186350, 405100, 406750], [18150, 73800, 148850, 226850, 405100, 457600], 6200, 12400],
        2015: [[9225, 37450, 90750, 189300, 411500, 413200], [18450, 74900, 151200, 230450, 411500, 464850], 6300, 12600],
        2016: [[9275, 37650, 91150, 190150, 413350, 415050], [18550, 75300, 151900, 231450, 413350, 466950], 6300, 12600],
        2017: [[9325, 37950, 91900, 191650, 416700, 418400], [18650, 75900, 153100, 233350, 416700, 470700], 6350, 12700],
        2018: [[9525, 38700, 82500, 157500, 200000, 500000], [19050, 77400, 165000, 315000, 400000, 600000], 12000, 24000],
        2019: [[9700, 39475, 84200, 160725, 204100, 510300], [19400, 78950, 168400, 321450, 408200, 612350], 12200, 24400],
        2020: [[9875, 40125, 85525, 163300, 207350, 518400], [19750, 80250, 171050, 326600, 414700, 622050], 12400, 24800],
        2021: [[9950, 40525, 86375, 164925, 209425, 523600], [19900, 81050, 172750, 329850, 418850, 628300], 12550, 25100],
        2022: [[10275, 41775, 89075, 170050, 215950, 539900], [20550, 83550, 178150, 340100, 431900, 647850], 12950, 25900],
        2023: [[11000, 44725, 95375, 182100, 231250, 578125], [22000, 89450, 190750, 364200, 462500, 693750], 13850, 27700],
        2024: [[11600, 47150, 100525, 191950, 243725, 609350], [23200, 94300, 201050, 383900, 487450, 731200], 14600, 29200],
        2025: [[11925, 48475, 103350, 197300, 250525, 626350], [23850, 96950, 206700, 394600, 501050, 751600], 15750, 31500],
        2026: [[12400, 50400, 105700, 201775, 256225, 640600], [24800, 100800, 211400, 403550, 512450, 768700], 16100, 32200],
        2027: [[12800, 52025, 109125, 208325, 264550, 661375], [25600, 104050, 218250, 416650, 529100, 793650], 16600, 33200]
    };
    // Years when Congress, not inflation, moved rates or dollar amounts.
    const LAW_CHANGES = {
        1991: '31% top rate replaced the 33% band',
        1993: '36% and 39.6% rates added; their starting points were held for 1994',
        2001: 'Rates cut; the 10% bracket arrived in 2002',
        2003: 'Rates cut again; 10% and 15% brackets and the joint standard deduction widened',
        2013: '39.6% rate returned at $400,000 single, $450,000 joint',
        2018: 'Current 10-37% rates began; upper brackets redrawn and standard deduction nearly doubled',
        2025: 'Standard deduction raised by law',
        2026: '10% and 12% brackets given an extra inflation increase'
    };
    // SSA automatic COLAs, percent, by the year they took effect (December); first paid the next January.
    // https://www.ssa.gov/oact/cola/colaseries.html
    const COLA = {
        1990: 5.4, 1991: 3.7, 1992: 3.0, 1993: 2.6, 1994: 2.8, 1995: 2.6, 1996: 2.9, 1997: 2.1, 1998: 1.3, 1999: 2.5,
        2000: 3.5, 2001: 2.6, 2002: 1.4, 2003: 2.1, 2004: 2.7, 2005: 4.1, 2006: 3.3, 2007: 2.3, 2008: 5.8, 2009: 0,
        2010: 0, 2011: 3.6, 2012: 1.7, 2013: 1.5, 2014: 1.7, 2015: 0, 2016: 0.3, 2017: 2.0, 2018: 2.8, 2019: 1.6,
        2020: 1.3, 2021: 5.9, 2022: 8.7, 2023: 3.2, 2024: 2.5, 2025: 2.8, 2026: 3.6
    };
    const FIRST = 1990, LAST = Math.max(...Object.keys(YEARS).map(Number));

    const ratesFor = year => RATES[Math.max(...Object.keys(RATES).map(Number).filter(y => y <= year))];
    // [{rate, over}] for one year. status: 'mfj' for joint, anything else for single.
    function brackets(year, status) {
        const starts = [0, ...YEARS[year][status === 'mfj' ? 1 : 0]];
        return ratesFor(year).map((rate, i) => ({ rate, over: starts[i] }));
    }
    const standardDeduction = (year, status) => YEARS[year][status === 'mfj' ? 3 : 2];

    // Percent the brackets rose for inflation going into `year`, on the line described at the top.
    function bracketBump(year) {
        const line = y => {
            const rates = ratesFor(y), s = brackets(y, 'single');
            if (year === 2026) return s[rates.indexOf(24)].over;
            return s[rates[0] === 15 ? 1 : 2].over;
        };
        return (line(year) / line(year - 1) - 1) * 100;
    }
    // COLA first paid in January of `year`.
    const colaPaid = year => COLA[year - 1];

    // Compound average, so growing at it for the whole period lands where history did.
    const compound = list => (Math.pow(list.reduce((p, v) => p * (1 + v / 100), 1), 1 / list.length) - 1) * 100;
    // Averages over the most recent `count` yearly changes; all of them when omitted.
    function averages(count) {
        const n = Math.min(count || LAST - FIRST, LAST - FIRST), years = [];
        for (let y = LAST - n + 1; y <= LAST; y++) years.push(y);
        return { from: years[0], to: LAST, years: n, bracket: compound(years.map(bracketBump)), cola: compound(years.map(colaPaid)) };
    }
    const tenth = v => Math.round(v * 10) / 10;
    const defaults = { bracketGrowthPct: tenth(averages().bracket), colaPct: tenth(averages().cola) };

    const grow = (amount, pct, years) => amount * Math.pow(1 + (Number(pct) || 0) / 100, Math.max(0, years));

    /**
     * Federal brackets, capital gains brackets and standard deduction for a later year.
     * Dollar limits grow at pct a year from baseYear and round down as the IRS does ($50 joint,
     * $25 others). Rates never change, and neither do the senior deduction amounts, which the
     * law does not index. A year at or before baseYear returns the base figures.
     */
    function projectFederal(constants, baseYear, year, pct) {
        const n = Math.max(0, year - baseYear);
        const up = (v, status) => {
            if (!Number.isFinite(v) || !n || !Number(pct)) return v;
            const step = status === 'mfj' ? 50 : 25;
            return Math.floor(grow(v, pct, n) / step + 1e-9) * step;
        };
        const tables = src => Object.fromEntries(Object.entries(src).map(([status, rows]) =>
            [status, rows.map(r => ({ ...r, min: up(r.min, status), max: up(r.max, status) }))]));
        const std = { ...constants.standardDeduction };
        ['single', 'mfj', 'mfs', 'hoh', 'dependent', 'additionalSingleHOH', 'additionalMFJ'].forEach(k => {
            if (std[k] !== undefined) std[k] = up(std[k], k === 'mfj' ? 'mfj' : 'single');
        });
        return { federalBrackets: tables(constants.federalBrackets), capitalGainsBrackets: tables(constants.capitalGainsBrackets), standardDeduction: std };
    }

    return { FIRST, LAST, LAW_CHANGES, COLA, brackets, standardDeduction, bracketBump, colaPaid, averages, defaults, grow, projectFederal };
})();
if (typeof window !== 'undefined') window.TaxHistory = TaxHistory;
if (typeof module !== 'undefined') module.exports = TaxHistory;
