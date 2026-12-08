/**
 * present.js - shared presentation mode for the DMWP suite (audit item #40).
 *
 * Include with <script src="present.js"></script> at the end of <body>.
 * Adds a floating "Present" button that toggles a meeting-friendly view:
 *   - type scaled up ~20%
 *   - anything marked data-present="hide" (input panels, dense config)
 *     disappears - results-forward, client-facing
 *   - single-column layout so the results own the screen
 * Toggle off (or press P) to return to the dense desk/build view.
 * NOTE: this file is intentionally pure ASCII (unicode via escapes) so it
 * survives any charset guessing when opened from file:// or inlined.
 */
(function () {
    'use strict';
    if (window.__dmwpPresentLoaded) return;
    window.__dmwpPresentLoaded = true;

    var css = [
        'body.dmwp-present{font-size:120%;}',
        'body.dmwp-present [data-present="hide"]{display:none!important;}',
        'body.dmwp-present .grid{grid-template-columns:1fr!important;}',
        'body.dmwp-present .container{max-width:1250px;}',
        'body.dmwp-present .verdict{font-size:30px!important;}',
        'body.dmwp-present .verdict-sub{font-size:16px!important;}',
        'body.dmwp-present table{font-size:15px!important;}',
        'body.dmwp-present .card-hd{font-size:15px!important;}',
        '#dmwpPresentBtn{position:fixed;bottom:18px;right:18px;z-index:900;',
        'background:#00205B;color:#fff;border:2px solid #D4AF37;border-radius:24px;',
        'padding:9px 18px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;',
        'box-shadow:0 4px 14px rgba(0,32,91,.35);}',
        '#dmwpPresentBtn.on{background:#D4AF37;color:#00205B;}',
        '@media print{#dmwpPresentBtn{display:none;}}'
    ].join('\n');
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var LBL_ON = '■ Exit Present', LBL_OFF = '▶ Present';
    var btn = document.createElement('button');
    btn.id = 'dmwpPresentBtn';
    btn.type = 'button';
    btn.textContent = LBL_OFF;
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', toggle);
    document.body.appendChild(btn);

    function toggle() {
        var on = document.body.classList.toggle('dmwp-present');
        btn.textContent = on ? LBL_ON : LBL_OFF;
        btn.classList.toggle('on', on);
        btn.setAttribute('aria-pressed', String(on));
    }

    document.addEventListener('keydown', function (e) {
        // plain "p" - but never while typing in a field
        if (e.key !== 'p' && e.key !== 'P') return;
        var t = document.activeElement;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        toggle();
    });
})();
