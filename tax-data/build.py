#!/usr/bin/env python3
"""Copies tax-data/tax-years.js into tools/tax-calculator.html, so the page stays one offline file."""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
page = root / 'tools' / 'tax-calculator.html'
data = (root / 'tax-data' / 'tax-years.js').read_text(encoding='utf-8')
assert data.startswith('/* inlined: tax-years.js */') and '</script' not in data
raw = page.read_bytes().decode('utf-8')
eol = '\r\n' if '\r\n' in raw else '\n'
block = re.compile(r'<script>/\* inlined: tax-years\.js \*/.*?</script>', re.S)
assert len(block.findall(raw)) == 1, 'tax-years.js block not found exactly once'
new = block.sub(lambda m: '<script>' + data.replace('\n', eol) + '</script>', raw)
page.write_bytes(new.encode('utf-8'))
print('tools/tax-calculator.html:', 'already current' if new == raw else 'updated')
