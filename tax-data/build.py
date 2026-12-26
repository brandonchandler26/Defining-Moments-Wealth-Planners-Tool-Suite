#!/usr/bin/env python3
"""Copies the data files in tax-data/ into the pages that use them, so each page stays one offline file."""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
TARGETS = {
    'tax-years.js': ['tax-calculator.html'],
    'tax-history.js': ['rmd-roth-tool.html', 'tax-calculator.html'],
}
for name, pages in TARGETS.items():
    data = (root / 'tax-data' / name).read_text(encoding='utf-8')
    assert data.startswith(f'/* inlined: {name} */') and '</script' not in data
    for page_name in pages:
        page = root / 'tools' / page_name
        raw = page.read_bytes().decode('utf-8')
        eol = '\r\n' if '\r\n' in raw else '\n'
        block = re.compile(r'<script>/\* inlined: ' + re.escape(name) + r' \*/.*?</script>', re.S)
        assert len(block.findall(raw)) == 1, f'{name} block not found exactly once in {page_name}'
        new = block.sub(lambda m: '<script>' + data.replace('\n', eol) + '</script>', raw)
        page.write_bytes(new.encode('utf-8'))
        print(f'tools/{page_name}: {name}', 'already current' if new == raw else 'updated')
