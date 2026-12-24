/* inlined: tax-years.js */
/**
 * TaxYears - every tax year the Tax Calculator offers, in one place.
 *
 * 2026 is the BASE year: its figures live in constants.js, state-tax-data.js and
 * state-rules-2026.js inside tools/tax-calculator.html. Every later year is an entry in
 * YEARS below that lists only what CHANGED. Years stack: 2028 starts from 2027.
 *
 * To add a year: add one entry, run `python3 tax-data/build.py`, then
 * `python3 tax-data/verify.py`. The year switch is built from this list: a two-way toggle
 * while there are two years, a drop-down (newest first) from the third year on.
 * Steps and source list: tax-data/README.md.
 *
 * federal     -> merged into FinancialConstants (arrays are replaced whole)
 * stateData   -> merged into StateTaxData
 * stateParams -> 'ST.name' amounts read by the state engines through P('ST.name', 2026 value)
 * stateStatus -> 'updated'   2027 amounts published or enacted and loaded
 *                'unchanged' confirmed: same as the prior year
 *                'partial'   some 2027 amounts loaded, some not yet published
 *                'carried'   2027 indexed amounts not published; prior-year amounts used
 */
const TaxYears = (function () {
    'use strict';
    const BASE_YEAR = 2026;
    const INF = Infinity;
    // Bracket rows from [upper bound, rate] pairs, in the shape constants.js uses.
    const rows = list => list.map(([max, rate], i) => ({ min: i ? list[i - 1][0] : 0, max, rate }));
    const ORD = [.10, .12, .22, .24, .32, .35, .37];
    const ordinary = tops => rows([...tops, INF].map((t, i) => [t, ORD[i]]));
    const gains = (zero, fifteen) => rows([[zero, 0], [fifteen, .15], [INF, .20]]);
    const irmaaTiers = (premium, list) => list.map(([magiMax, surcharge], i) => {
        const tier = { magiMax, surcharge, totalPremium: Math.round((premium + surcharge) * 100) / 100 };
        // CMS words the top boundary as "less than", so the second-to-last limit is exclusive.
        if (i === list.length - 2) tier.exclusiveMax = true;
        return tier;
    });

    const YEARS = {
        2026: {
            checked: '2026-10-25',
            headline: 'Rev. Proc. 2025-32, SSA and CMS 2026 figures',
            revProc: 'Rev. Proc. 2025-32',
            dependentEarnedAdd: 450,
            educatorMax: 350,
            mileageSource: 'Sources: IRS Notice 2026-10 and Announcement 2026-11 (Internal Revenue Bulletin 2026-29, p. 49).',
            hsaTestingPeriod: 'December1,2026 through December31,2027'
        },

        2027: {
            checked: '2026-12-23',
            headline: 'Rev. Proc. 2026-35, SSA and CMS 2027 figures',
            revProc: 'Rev. Proc. 2026-35',
            dependentEarnedAdd: 500,
            educatorMax: 350,   // Rev. Proc. 2026-35 (IRC 62(a)(2)(D)), unchanged.
            mileageSource: 'The IRS had not announced the 2027 business, medical or moving rates as of December 23, 2026. Charitable is fixed by statute (IRC 170(i)).',
            hsaTestingPeriod: 'December1,2027 through December31,2028',
            pending: [
                'IRS 2027 standard mileage rates (not announced as of December 23, 2026).'
            ],
            sources: [
                ['Brackets, standard deduction, capital gains, AMT, QBI, child tax credit, education phase-outs, FSA, estate and gift', 'Rev. Proc. 2026-35', 'https://www.irs.gov/pub/irs-drop/rp-26-35.pdf'],
                ['401(k), IRA, SIMPLE, Roth, 415(c), QCD', 'Notice 2026-66', 'https://www.irs.gov/pub/irs-drop/n-26-66.pdf'],
                ['HSA and HDHP', 'Rev. Proc. 2026-24', 'https://www.irs.gov/pub/irs-drop/rp-26-24.pdf'],
                ['Social Security wage base and earnings test', 'SSA 2027 COLA fact sheet, October 14, 2026', 'https://www.ssa.gov/oact/cola/'],
                ['Part B premium and IRMAA', 'CMS fact sheet, November 17, 2026', 'https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles'],
                ['SALT cap and phase-down', 'IRC 164(b)(6)-(7): 101% of the prior-year amounts', 'https://www.govinfo.gov/content/pkg/PLAW-119publ21/pdf/PLAW-119publ21.pdf']
            ],

            federal: {
                currentYear: 2027,
                referenceVersion: '2027.2026-12-23',
                meta: { taxYear: 2027, lastVerified: '2026-12-23' },
                // Rev. Proc. 2026-35, Tables 1-4. HOH differs slightly from Single at 32% and up.
                federalBrackets: {
                    single: ordinary([12800, 52025, 109125, 208325, 264550, 661375]),
                    mfj: ordinary([25600, 104050, 218250, 416650, 529100, 793650]),
                    mfs: ordinary([12800, 52025, 109125, 208325, 264550, 396825]),
                    hoh: ordinary([18250, 69650, 109100, 208300, 264550, 661350])
                },
                standardDeduction: {
                    single: 16600, mfj: 33200, mfs: 16600, hoh: 24925, dependent: 1400,
                    additionalSingleHOH: 2100, additionalMFJ: 1700
                    // $6,000 senior deduction: IRC 151(d)(5)(C), 2025-2028, not indexed.
                },
                capitalGainsBrackets: {
                    single: gains(51050, 563200), mfj: gains(102100, 633600),
                    mfs: gains(51050, 316800), hoh: gains(68350, 598400)
                },
                fica: { socialSecurityWageBase: 192300 },
                socialSecurity: { maxTaxableEarnings: 192300 },
                ssEarningsTest: { underFRALimit: 25560, fraYearLimit: 67920 },
                retirementLimits: {
                    elective401k: 25500, catchUp401k: 8500, catchUp401kSuper: 11750,
                    simple: 17500, simpleEnhanced: 19100, simpleEnhancedCatchUp: 3850,
                    simpleCatchUp: 4000, simpleCatchUpSuper: 5250,
                    rothCatchUpWageThreshold: 155000,
                    iraContribution: 7500, iraCatchUp: 1100,
                    iraDeductionPhaseout: {
                        single: { start: 83000, end: 93000 },
                        mfj_covered: { start: 133000, end: 153000 },
                        mfj_spouse_covered: { start: 250000, end: 260000 },
                        mfs: { start: 0, end: 10000 }
                    },
                    rothPhaseout: {
                        single: { start: 158000, end: 173000 },
                        mfj: { start: 250000, end: 260000 },
                        mfs: { start: 0, end: 10000 }
                    },
                    qcdLimit: 114000
                },
                section415: { totalDCLimit: 75000, compensationLimit: 375000 },
                healthcare: {
                    fsaHealthcare: 3500, hsaIndividual: 4500, hsaFamily: 9000,
                    hdhpMinDeductibleIndividual: 1750, hdhpMinDeductibleFamily: 3500,
                    hdhpMaxOOPIndividual: 8700, hdhpMaxOOPFamily: 17400
                },
                estateTax: {
                    federalExemption: 15480000, gstExemption: 15480000,
                    annualGiftExclusion: 20000, noncitizenSpouseGift: 201000
                },
                amt: {
                    exemption: { single: 93000, hoh: 93000, mfj: 144700, mfs: 72350 },
                    phaseoutThreshold: { single: 515950, hoh: 515950, mfj: 1031900, mfs: 515950 },
                    breakpoint: 252500, breakpointMFS: 126250
                },
                education: {
                    studentLoanInterestDeduction: { phaseout: {
                        single: { start: 90000, end: 105000 }, mfj: { start: 180000, end: 210000 } } },
                    savingsBondExclusion: { phaseout: {
                        single: { start: 105100, end: 120100 }, mfj: { start: 157600, end: 187600 } } }
                },
                salt: { limit: 40804, limitMFS: 20402, phasedownThreshold: 510050, phasedownThresholdMFS: 255025 },
                childTaxCredit: { amount: 2300 },
                qbi: {
                    minimumDeduction: 415, minimumDeductionIncomeFloor: 1030,
                    thresholds: {
                        single: { min: 208300, max: 283300 }, mfj: { min: 416600, max: 566600 },
                        mfs: { min: 208325, max: 283325 }, hoh: { min: 208300, max: 283300 }
                    }
                },
                irmaa: {
                    standardPremium: 209.40,
                    thresholds: {
                        single: irmaaTiers(209.40, [[112000, 0], [141000, 83.7], [177000, 209.4], [212000, 335], [500000, 460.6], [INF, 502.4]]),
                        hoh: irmaaTiers(209.40, [[112000, 0], [141000, 83.7], [177000, 209.4], [212000, 335], [500000, 460.6], [INF, 502.4]]),
                        mfj: irmaaTiers(209.40, [[224000, 0], [282000, 83.7], [354000, 209.4], [424000, 335], [750000, 460.6], [INF, 502.4]]),
                        mfs: irmaaTiers(209.40, [[112000, 0], [388000, 460.6], [INF, 502.4]])
                    }
                },
                mileage: { version: '2027.pending', periods: [] }
            },

            stateData: {
                AZ: { deductions: { standard: { single: 16600, mfj: 33200, mfs: 16600, hoh: 24925 } },
                    summary: 'Flat 2.5% tax. Exempts SS benefits. Base standard deduction $16,600/$33,200 (statutory federal-style indexing derivation). Offers a 25% deduction for long-term capital gains.' },
                CO: { type: 'graduated',
                    capitalGains: { notes: 'Taxed at the graduated rates (3.7% to 8.4%).' },
                    brackets: { all: [[25000, .037], [100000, .042], [500000, .044], [750000, .074], [1000000, .079], [INF, .084]].map(([max, rate]) => ({ max, rate })) },
                    summary: 'New for 2027: Amendment 87 (approved November 3, 2026) replaces the flat 4.4% with six rates from 3.7% to 8.4%. One schedule for all filing statuses, not indexed. A lawsuit filed November 19, 2026 is pending.' },
                GA: { summary: 'Flat 4.99% (the 2026 rate). A cut to 4.865% for 2027 depends on state revenue tests; no Department of Revenue confirmation was found as of December 23, 2026. Retirement exclusion rises to $70,000 at 65+, and military retirees under 65 may exclude up to $65,000.' },
                HI: { brackets: {
                        single: [[14400, .014], [19200, .025], [24000, .05], [36000, .064], [48000, .068], [125000, .072], [175000, .076], [225000, .0825], [275000, .09], [325000, .10], [500000, .11], [INF, .13]].map(([max, rate]) => ({ max, rate })),
                        mfj: [[28800, .014], [38400, .025], [48000, .05], [72000, .064], [96000, .068], [250000, .072], [350000, .076], [450000, .0825], [550000, .09], [650000, .10], [1000000, .11], [INF, .13]].map(([max, rate]) => ({ max, rate })) },
                    summary: 'Progressive tax up to 13%. Act 24 (2026) widens the lower brackets for 2027, cuts two lower rates and adds a 13% rate above $500,000 single / $1,000,000 joint. Exempts SS and most pensions, but taxes 401k/IRA income. 7.25% maximum capital gains rate.' },
                IL: { exemptions: { personal: { amount: 3025 }, dependent: { amount: 3025 } } },
                IN: { rate: .029, capitalGains: { notes: 'Taxed at the flat 2.9% rate.' },
                    summary: 'Flat rate reduced to 2.9% for 2027, plus mandatory county income taxes. Exempts SS but taxes other retirement income.' },
                KS: { summary: 'Two-bracket system (5.2% and 5.58%), confirmed unchanged for 2027 (KDOR Notice 26-11). Personal exemption $9,160/$18,320 plus $2,320 per dependent. Social Security fully exempt.' },
                KY: { deductions: { standard: { single: 3470, mfj: 3470, mfs: 3470, hoh: 3470 } },
                    summary: 'Flat 3.5% for 2027, standard deduction $3,470. Exempts SS and offers a large $31,110 retirement income exclusion. Widespread local income taxes.' },
                MA: { surtax: { threshold: 1143700, notes: 'Surtax threshold indexed for 2027.' },
                    summary: '5% flat tax, plus a 4% surtax on Massachusetts taxable income over $1,143,700 (2027). Exempts SS and public pensions. Short-term capital gains taxed at 8.5%.' },
                ME: {
                    // MRS 2027 schedule (Nov 5, 2026). Deduction phase-out start: 2027 withholding methods.
                    standardPolicy2026: {
                        standard: { single: 16600, mfs: 16600, hoh: 24925, mfj: 33200, widow: 33200 },
                        additional: { unmarried: 2100, married: 1700 },
                        deductionStart: { single: 105400, mfs: 105400, hoh: 158100, mfj: 210850, widow: 210850 },
                        exemptionAmount: 5450,
                        schedules: {
                            single: [{ over: 0, base: 0, rate: .058 }, { over: 28250, base: 1639, rate: .0675 }, { over: 66850, base: 4245, rate: .0715 }],
                            hoh: [{ over: 0, base: 0, rate: .058 }, { over: 42350, base: 2456, rate: .0675 }, { over: 100300, base: 6368, rate: .0715 }],
                            mfj: [{ over: 0, base: 0, rate: .058 }, { over: 56500, base: 3277, rate: .0675 }, { over: 133750, base: 8491, rate: .0715 }]
                        },
                        surchargeStart: { single: 1030400, mfs: 772800, hoh: 1545600, mfj: 1545600, widow: 1545600 }
                    },
                    pensionPolicy2026: { cap: 50256 },   // SSA 2027 maximum benefit at full retirement age, $4,188 x 12.
                    retirement: { partial: { amount: 50256 } },
                    deductions: { standard: { single: 16600, mfs: 16600, hoh: 24925, mfj: 33200, widow: 33200 } },
                    exemptions: { personal: { amount: 5450 } },
                    summary: '2027 standard deductions match federal: $16,600 single/MFS, $24,925 HOH, $33,200 joint/surviving spouse. Taxpayer/spouse exemption $5,450 each. Rates 5.8% to 7.15%, plus a 2% surcharge above $1,030,400 single / $1,545,600 joint. Pension calculations use advisor-classified income; the pension phaseout start requires review.' },
                MI: { exemptions: { personal: { amount: 6100 }, dependent: { amount: 6100 } },
                    summary: 'Flat 4.25% tax plus city income taxes. Personal exemption $6,100 (2027). Exempts SS. Retirement income is exempt up to the state maximum.' },
                MN: { deductions: { standard: { single: 15800, mfj: 31600, mfs: 15800, hoh: 23750 } }, exemptions: { dependent: { amount: 5500 } },
                    brackets: {
                        single: [[34390, .0535], [112980, .068], [209740, .0785], [INF, .0985]].map(([max, rate]) => ({ max, rate })),
                        mfj: [[50280, .0535], [199750, .068], [348890, .0785], [INF, .0985]].map(([max, rate]) => ({ max, rate })) },
                    summary: 'Progressive tax up to 9.85%. 2027 inflation-indexed brackets. Social Security and retirement income are conditionally taxable.' },
                MO: { brackets: { all: [[1392, 0], [2784, .02], [4176, .025], [5568, .03], [6960, .035], [8352, .04], [9744, .045], [INF, .047]].map(([max, rate]) => ({ max, rate })) },
                    summary: 'Graduated tax with top rate 4.7% above $9,744 (2027). SS exclusion requires recipient age62+ or qualifying disability. 100% capital gains deduction (HB 594, effective 2025). Conforms to the federal standard deduction and allows limited federal tax deduction.' },
                MS: { rate: .0375, brackets: { all: [{ rate: 0, max: 10000 }, { rate: .0375, max: INF }] },
                    summary: 'Rate reduced to 3.75% for 2027 (applies to income over $10k). Fully exempts all SS and retirement income.' },
                MT: { brackets: { single: [{ rate: .047, max: 65000 }, { rate: .054, max: INF }], mfj: [{ rate: .047, max: 130000 }, { rate: .054, max: INF }] },
                    summary: 'Two brackets for 2027: 4.7% up to $65,000 single / $97,500 HOH / $130,000 joint, 5.4% above (HB 337). Starts with federal taxable income.' },
                NC: { rate: .0349, capitalGains: { notes: 'Taxed at the flat 3.49% rate.' },
                    summary: 'Flat 3.49% tax for 2027 (S.L. 2026-41). Exempts SS. Uses fixed state standard deduction (does not conform to federal).' },
                NE: { deductions: { standard: { single: 9100, mfj: 18200, mfs: 9100, hoh: 13400 }, notes: 'Nebraska state standard deduction (2027), not federal conformity.' },
                    brackets: {
                        single: [[4270, .0246], [25570, .0351], [INF, .0399]].map(([max, rate]) => ({ max, rate })),
                        mfj: [[8520, .0246], [51150, .0351], [INF, .0399]].map(([max, rate]) => ({ max, rate })) },
                    summary: 'Three-rate system with top rate cut to 3.99% for 2027 (final LB 754 step). Social Security benefits fully exempt.' },
                NM: { summary: 'Graduated tax up to 5.9% (six brackets, not indexed). SS is conditionally taxed, but exempt for most via high AGI thresholds. Conforms to the 2027 federal standard deduction ($16,600/$33,200).' },
                NY: { summary: 'Highly progressive state tax. The first five bracket rates fall another 0.1 point for 2027 (3.8% to 5.8%); thresholds are not indexed. NYC/Yonkers local tax is separate. Exempts SS and public pensions, with a $20k exclusion for private retirement income.',
                    brackets: {
                        single: [[8500, .038], [11700, .043], [13900, .0505], [80650, .053], [215400, .058], [1077550, .0685], [5000000, .0965], [25000000, .103], [INF, .109]].map(([max, rate]) => ({ max, rate })),
                        mfj: [[17150, .038], [23600, .043], [27900, .0505], [161550, .053], [323200, .058], [2155350, .0685], [5000000, .0965], [25000000, .103], [INF, .109]].map(([max, rate]) => ({ max, rate })) } },
                OR: { deductions: { standard: { single: 3000, mfj: 6000, mfs: 3000 }, notes: 'Oregon uses its own small standard deduction ($3,000/$6,000 for 2027), NOT the federal amount. Head of household still uses the 2026 amount.' },
                    summary: 'Graduated tax up to 9.9%. Exempts SS. Oregon\'s own standard deduction is $3,000/$6,000 for 2027; brackets and exemption credit are still 2026 amounts.' },
                RI: { deductions: { standard: { single: 11550, mfj: 23150, mfs: 11575, hoh: 17350 }, notes: 'RI state standard deduction (2027); phases out above $269,550 modified AGI.' },
                    brackets: { all: [[84700, .0375], [192550, .0475], [1000000, .0599], [INF, .0699]].map(([max, rate]) => ({ max, rate })) },
                    summary: 'Graduated tax up to 5.99% (2027 indexed brackets) plus a new 1% surtax on taxable income over $1,000,000. The age test for the Social Security exclusion ends in 2027; the income limit still applies.' },
                VA: { deductions: { standard: { single: 9200, mfj: 18400 } },
                    summary: 'Graduated tax up to 5.75%. Standard deduction $9,200(S)/$18,400(J) for 2027. Exempts SS and offers a $12,000 retirement income deduction for those 65+.' }
            },

            stateParams: {
                'AZ.std': { single: 16600, mfs: 16600, hoh: 24925, mfj: 33200, widow: 33200 },
                'CO.schedule': [[25000, .037], [100000, .042], [500000, .044], [750000, .074], [1000000, .079], [INF, .084]],
                'GA.exclusion65': 70000,
                'GA.militaryUnder65': 65000,
                'HI.schedule': [[14400, .014], [19200, .025], [24000, .05], [36000, .064], [48000, .068], [125000, .072], [175000, .076], [225000, .0825], [275000, .09], [325000, .10], [500000, .11], [INF, .13]],
                'HI.gainsFloor': 125000,       // top of the last band taxed below 7.25% (HRS 235-51(f)).
                'ID.retirementLimit': 50256,   // SSA 2027 maximum benefit, $4,188 x 12.
                'ID.filingFloor': 16600,
                'IL.exemption': 3025,
                'IN.rate': .029,
                'KY.std': 3470,
                'MA.surtaxThreshold': 1143700,
                'MI.exemption': 6100,
                'MN.ssThreshold': { single: 89210, hoh: 89210, mfs: 57185, mfj: 114370, widow: 114370 },
                'MN.additional': { unmarried: 2100, married: 1650 },
                'MN.std': { single: 15800, mfs: 15800, hoh: 23750, mfj: 31600, widow: 31600 },
                'MN.dependent': 5500,
                'MN.schedules': {
                    single: [[34390, .0535], [112980, .068], [209740, .0785], [INF, .0985]],
                    mfs: [[25140, .0535], [99875, .068], [174445, .0785], [INF, .0985]],
                    hoh: [[42340, .0535], [170140, .068], [278810, .0785], [INF, .0985]],
                    mfj: [[50280, .0535], [199750, .068], [348890, .0785], [INF, .0985]]
                },
                'MS.rate': .0375,
                'MT.lowTop': { single: 65000, mfs: 65000, hoh: 97500, mfj: 130000, widow: 130000 },
                'MT.topRate': .054,
                'NE.std': { single: 9100, mfs: 9100, hoh: 13400, mfj: 18200, widow: 18200 },
                'NE.additional': { unmarried: 2150, married: 1750 },
                'NE.schedules': {
                    single: [[4270, .0246], [25570, .0351], [INF, .0399]],
                    mfj: [[8520, .0246], [51150, .0351], [INF, .0399]],
                    hoh: [[7960, .0246], [40910, .0351], [INF, .0399]]
                },
                'NE.credit': 181,
                'NY.rates': [.038, .043, .0505, .053, .058, .0685, .0965, .103, .109],
                'OR.std': { single: 3000, mfs: 3000, hoh: 4650, mfj: 6000, widow: 6000 },
                'RI.incomeLimit': { joint: 138100, other: 110500 },   // 2026 limits, the latest published (ADV 2026-24).
                'RI.ssAgeTest': false,
                'RI.phaseout': { start: 269550, end: 300350, step: 7700 },
                'RI.std': { single: 11550, mfs: 11575, hoh: 17350, mfj: 23150, widow: 23150 },
                'RI.exemption': 5400,
                'RI.schedule': [[84700, .0375], [192550, .0475], [1000000, .0599], [INF, .0699]],
                'VA.std': { joint: 18400, other: 9200 }
            },

            stateStatus: {
                AL: ['carried', 'No 2027 change found; not separately confirmed.'],
                AZ: ['updated', 'Standard deduction follows the 2027 federal amounts by statute (derived). Rate unchanged at 2.5%.'],
                AR: ['carried', 'Arkansas had not published its 2027 indexed brackets as of December 23, 2026.'],
                CA: ['carried', 'California publishes its 2027 indexed brackets in fall 2027.'],
                CO: ['updated', 'Graduated rates under Amendment 87 are loaded. A lawsuit filed November 19, 2026 asks a court to block them.'],
                CT: ['carried', 'No 2027 change found; not separately confirmed.'],
                DE: ['carried', 'No 2027 change found; not separately confirmed.'],
                DC: ['carried', 'No 2027 change found; not separately confirmed.'],
                GA: ['partial', 'Rate held at 4.99%. If the state certifies its revenue tests, 2027 becomes 4.865% with a $15,375/$30,750 standard deduction and a $5,125 dependent exemption. The higher 2027 retirement exclusions are loaded.'],
                HI: ['updated', 'Act 24 (2026) brackets. Standard deduction is unchanged until 2028.'],
                ID: ['partial', 'Rate unchanged at 5.3%. The zero bracket is the prior-year amount until Idaho publishes 2027. Retirement limit derived from the 2027 maximum Social Security benefit.'],
                IL: ['updated', '4.95% rate; exemption $3,025 (2027 IL-700-T).'],
                IN: ['updated', '2.90% rate for 2027 (HB 1001, 2023).'],
                IA: ['unchanged', 'Flat 3.8%; the base follows 2027 federal taxable income.'],
                KS: ['unchanged', 'Kansas Department of Revenue Notice 26-11 (October 15, 2026): no rate cut for 2027.'],
                KY: ['partial', '3.5% rate and $3,470 standard deduction (DOR, September 11, 2026). Family Size Tax Credit thresholds are 2026 amounts.'],
                LA: ['carried', 'Rate unchanged at 3%. The 2027 indexed standard deduction was not published as of December 23, 2026.'],
                ME: ['partial', '2027 rate schedule, exemption and surcharge are loaded. Personal-exemption phase-out starts are 2026 amounts; the HOH deduction phase-out start is derived.'],
                MD: ['carried', 'Maryland had not published its 2027 standard deduction or pension exclusion as of December 23, 2026.'],
                MA: ['updated', 'Surtax threshold $1,143,700 (2027 Circular M). Other amounts are fixed in statute.'],
                MI: ['partial', '4.25% rate and $6,100 exemption (Treasury). The maximum retirement deduction is the 2026 amount.'],
                MN: ['updated', 'Department of Revenue 2027 inflation-adjusted amounts.'],
                MS: ['updated', '3.75% rate for 2027 (HB 1, 2025).'],
                MO: ['partial', '2027 brackets and 4.7% top rate from the Department of Revenue 2027 formula. The public pension cap is still the 2026 amount, $48,967; the 2027 cap was not published.'],
                MT: ['partial', 'HB 337 rates and brackets for 2027. The age-65 subtraction is the 2026 amount.'],
                NE: ['updated', '2027 Form 1040N-ES: 3.99% top rate, standard deduction and exemption credit.'],
                NJ: ['carried', 'No 2027 change found; not separately confirmed.'],
                NM: ['carried', 'No 2027 change found; not separately confirmed. The federal amounts it uses are 2027.'],
                NY: ['updated', 'Tax Law 601: the five lowest rates fall 0.1 point for 2027. Thresholds are not indexed.'],
                NC: ['updated', '3.49% rate for 2027 (S.L. 2026-41; NCDOR 2027 withholding tables).'],
                ND: ['carried', 'North Dakota had not published its 2027 brackets as of December 23, 2026.'],
                OH: ['carried', '2.75% rate continues. Ohio adjusts the $26,050 threshold and exemptions in August 2027.'],
                OK: ['unchanged', 'Rates stay at 0% to 4.5%. The earliest trigger cut is January 1, 2028.'],
                OR: ['partial', 'Standard deduction $3,000/$6,000 (Department of Revenue). Head-of-household deduction, brackets, federal-tax subtraction cap and credit are 2026 amounts.'],
                PA: ['unchanged', 'Flat 3.07%.'],
                RI: ['partial', 'ADV 2026-24 brackets, deductions, exemption and the new 1% surtax. The Social Security and pension income limits are the 2026 amounts; 2027 limits were not published.'],
                SC: ['carried', 'Rates 1.99% and 5.21% per the 2027 withholding formula. Indexed amounts are 2026. The state can lower the top rate by February 15, 2027.'],
                UT: ['carried', 'Rate stays at 4.45%. Credit phase-out bases are prior-year amounts.'],
                VT: ['carried', 'Vermont had not published its 2027 brackets as of December 23, 2026.'],
                VA: ['updated', 'Standard deduction $9,200/$18,400 for 2027 (2026 Appropriation Act). Rates unchanged.'],
                WA: ['carried', 'No wage income tax. The capital-gains deduction shown is a prior-year amount.'],
                WV: ['unchanged', 'Rates stay at 2.11% to 4.58%; the 2027 trigger was not met.'],
                WI: ['carried', 'Wisconsin had not published its 2027 brackets as of December 23, 2026.']
            }
        }
    };

    // ---- engine: nothing below changes when a year is added ----
    const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
    const clone = v => Array.isArray(v) ? v.map(clone) : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)])) : v;
    const merge = (target, patch) => {
        for (const [k, v] of Object.entries(patch || {})) {
            if (isObj(v) && isObj(target[k])) merge(target[k], v); else target[k] = clone(v);
        }
        return target;
    };
    const list = () => Object.keys(YEARS).map(Number).sort((a, b) => a - b);
    const newest = () => Math.max(...list());
    const has = y => Object.prototype.hasOwnProperty.call(YEARS, y);
    // Opens on the calendar year; before a year is loaded, on the newest one available.
    const defaultYear = (now = new Date()) => {
        const y = now.getFullYear();
        return has(y) ? y : Math.min(newest(), Math.max(BASE_YEAR, y));
    };
    let base = null, active = BASE_YEAR, params = {};
    function snapshot() {
        const constants = {};
        for (const [k, v] of Object.entries(FinancialConstants)) if (typeof v !== 'function') constants[k] = clone(v);
        base = { constants, states: clone(StateTaxData) };
    }
    // Rebuilds the shared constants for one year: base figures, then each year's changes in order.
    function set(year) {
        year = Number(year);
        if (!has(year)) throw new RangeError('Tax year ' + year + ' is not loaded.');
        if (!base) snapshot();
        const constants = clone(base.constants), states = clone(base.states);
        params = {};
        for (const y of list()) {
            if (y > year) break;
            merge(constants, YEARS[y].federal);
            merge(states, YEARS[y].stateData);
            Object.assign(params, YEARS[y].stateParams);
        }
        Object.assign(FinancialConstants, constants);
        for (const k of Object.keys(StateTaxData)) StateTaxData[k] = states[k];
        active = year;
        return year;
    }
    const info = (year = active) => YEARS[year];
    const NO_TAX = ['none', 'No individual income tax.'];
    function stateStatus(code, year = active) {
        if (year === BASE_YEAR || !code || !StateTaxData[code]) return null;
        const row = StateTaxData[code].type === 'none' ? NO_TAX : (YEARS[year].stateStatus || {})[code] || ['carried', 'Not reviewed for ' + year + '.'];
        const label = { updated: year + ' figures loaded', unchanged: 'Confirmed unchanged for ' + year, partial: year + ' figures partly loaded',
            carried: 'Using ' + (year - 1) + ' figures', none: 'No income tax' }[row[0]];
        return { status: row[0], label, note: row[1] };
    }
    return { BASE_YEAR, list, newest, has, defaultYear, set, info, stateStatus,
        stateParam: key => params[key], get active() { return active; } };
})();
if (typeof window !== 'undefined') window.TaxYears = TaxYears;
if (typeof module !== 'undefined' && module.exports) module.exports = TaxYears;
