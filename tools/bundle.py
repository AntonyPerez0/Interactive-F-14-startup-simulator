#!/usr/bin/env python3
"""
Flatten the project into one self-contained HTML file.

The project runs as-is over http (GitHub Pages, or `npm run dev`). This is only
for handing someone a single file to double-click, or for file:// where the
browser blocks ES module imports.

    python3 tools/bundle.py            -> dist/trainer.html

Each module becomes an IIFE returning its exports; imports become destructuring
from the already-evaluated module. Dependencies are emitted first.
"""
import base64, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXPORTS = {}
OUT  = ROOT / 'dist' / 'trainer.html'

IMPORT_RE = re.compile(
    r"^\s*import\s+(?:(?P<ns>\*\s+as\s+\w+)|(?P<named>\{[^}]*\})|(?P<def>\w+))"
    r"\s+from\s+'(?P<spec>[^']+)';?[ \t]*(?://[^\n]*)?$", re.M)
# `export * from './x.js';` and `export { a, b as c } from './x.js';`, and without the `from` for what is the module's own
AGAIN_RE = re.compile(
    r"^[ \t]*export\s+(?:(?P<all>\*)|\{(?P<named>[^}]*)\})"
    r"(?:\s+from\s+'(?P<spec>[^']+)')?;?[ \t]*(?://[^\n]*)?$", re.M)


def pairs(named):
    """[(what it is called there, what it is called here)] of `a, b as c`"""
    return [tuple((n.split(' as ') * 2)[:2]) for n in (re.sub(r'\s+', ' ', w).strip() for w in named.split(',')) if n]


def resolve(spec, importer):
    p = (importer.parent / spec).resolve()
    if not p.exists():
        sys.exit('cannot resolve %s from %s' % (spec, importer))
    return p


def collect(entry, seen=None, order=None):
    seen = set() if seen is None else seen
    order = [] if order is None else order
    if entry in seen:
        return order
    seen.add(entry)
    src = entry.read_text()
    for m in [*IMPORT_RE.finditer(src), *(a for a in AGAIN_RE.finditer(src) if a.group('spec'))]:
        collect(resolve(m.group('spec'), entry), seen, order)
    order.append(entry)
    return order


def modname(path):
    return '__m_' + re.sub(r'\W', '_', str(path.relative_to(ROOT)).rsplit('.', 1)[0])


def more_on_line(rest):
    """The B of `export const A = [1, 2], B = 3;` — commas inside brackets or strings do not count."""
    flat, depth, quote = '', 0, ''
    for ch in rest:
        if quote:
            quote = '' if ch == quote else quote
        elif ch in '\'"`':
            quote = ch
        elif ch in '([{':
            depth += 1
        elif ch in ')]}':
            depth -= 1
        elif ch == ';' and not depth:
            break
        elif not depth:
            flat += ch
    return re.findall(r',\s*([A-Za-z_$][\w$]*)\s*=(?![=>])', flat)


def later(m, there, dep):
    """What is imported from a module that comes after this one is looked up when it is called. That only does for functions."""
    src, out = there.read_text(), []
    for a, b in pairs((m.group('named') or '').strip('{} ')):
        if not re.search(r'(?:function\*?\s+%s\s*\(|(?:const|,)\s+%s\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>)' % (re.escape(a), re.escape(a)), src):
            sys.exit('%s is imported in a circle, and it is not a function: %s' % (a, there.relative_to(ROOT)))
        out.append('const %s = (...a) => %s.%s(...a);' % (b, dep, a))
    if not out:
        sys.exit('a module imported whole in a circle: ' + str(there.relative_to(ROOT)))
    return ' '.join(out)


def transform(path):
    src = path.read_text()
    names, passed = set(), {}               # what it exports itself, and what it only hands on: { name: the code for it }

    def again(m):
        if not m.group('spec'):
            passed.update({b: a for a, b in pairs(m.group('named'))})
            return ''
        dep = resolve(m.group('spec'), path)
        for a, b in ([(n, n) for n in EXPORTS[dep] if n != 'default'] if m.group('all') else pairs(m.group('named'))):
            passed[b] = '%s.%s' % (modname(dep), a)
        return ''
    src = AGAIN_RE.sub(again, src)

    def imp(m):
        there = resolve(m.group('spec'), path)
        dep = modname(there)
        if there not in EXPORTS:               # two modules that import each other: this one is evaluated first
            return later(m, there, dep)
        if m.group('ns'):
            return 'const %s = %s;' % (m.group('ns').split()[-1], dep)
        if m.group('named'):
            # `import { a as b }` becomes `const { a: b }` — destructuring renames
            # with a colon, not `as`
            names = m.group('named').strip('{} ').split(',')
            fields = ', '.join(n.strip().replace(' as ', ': ') for n in names if n.strip())
            return 'const { %s } = %s;' % (fields, dep)
        return 'const %s = %s.default;' % (m.group('def'), dep)
    src = IMPORT_RE.sub(imp, src)

    if re.search(r'^\s*export\s+default\s', src, re.M):
        src = re.sub(r'^\s*export\s+default\s+', 'const __default = ', src, flags=re.M)
        names.add('default')
    # JS identifiers may start with $ or _, which \w alone will not match
    for m in re.finditer(r'^\s*export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)', src, re.M):
        names.add(m.group(1))
        names.update(more_on_line(src[m.end():].split('\n', 1)[0]))
    for m in re.finditer(r'^\s*export\s+(?:async\s+)?function\*?\s+([A-Za-z_$][\w$]*)', src, re.M):
        names.add(m.group(1))
    passed = {n: v for n, v in passed.items() if n not in names}         # its own name wins over one handed on
    EXPORTS[path] = names | set(passed)
    src = re.sub(r'^(\s*)export\s+', r'\1', src, flags=re.M)

    fields = ', '.join(('default: __default' if n == 'default' else n) for n in sorted(names))
    fields = ', '.join([f for f in [fields] if f] + ['%s: %s' % (n, v) for n, v in sorted(passed.items())])
    return ('\n/* ===== %s ===== */\nconst %s = (function () {\n%s\nreturn { %s };\n})();\n'
            % (path.relative_to(ROOT), modname(path), src, fields))


def verify(mods):
    """Every name a module imports must actually be exported by its dependency."""
    bad = []
    for m in mods:
        src = m.read_text()
        for im in [*IMPORT_RE.finditer(src), *AGAIN_RE.finditer(src)]:
            if not im.group('named') or not im.group('spec'):
                continue
            dep = resolve(im.group('spec'), m)
            wanted = [a for a, _ in pairs(im.group('named').strip('{} '))]
            for w in wanted:
                if w not in EXPORTS.get(dep, set()):
                    bad.append('%s imports %s from %s, which does not export it'
                               % (m.relative_to(ROOT), w, dep.relative_to(ROOT)))
    if bad:
        for b in bad:
            print('  ERROR ' + b)
        sys.exit(1)


def check(js):
    """Run the flattened script through node so a bad transform fails the build."""
    import shutil, subprocess, tempfile
    node = shutil.which('node')
    if not node:
        print('  (node not found — skipping the syntax check)')
        return
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as fh:
        fh.write(js)
        path = fh.name
    r = subprocess.run([node, '--check', path], capture_output=True, text=True)
    if r.returncode:
        print('BUNDLE DOES NOT PARSE:\n' + r.stderr[:900])
        sys.exit(1)


def main():
    entry = ROOT / 'src' / 'core' / 'app.js'
    mods = collect(entry)
    body = ''.join(transform(m) for m in mods)
    verify(mods)

    html = (ROOT / 'index.html').read_text()

    drawn = {p.stem for p in (ROOT / 'tools/jets').glob('*.json')}

    def datauri(rel):
        p = ROOT / rel
        if p.suffix == '.mp3':
            return 'data:audio/mpeg;base64,' + base64.b64encode(p.read_bytes()).decode()
        if p.suffix == '.jpg' and p.parent.name in drawn:       # there are many of these: the smaller twin
            p = p.with_suffix('.webp')
        mime = 'image/' + {'.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp'}.get(p.suffix, 'png')
        return 'data:%s;base64,%s' % (mime, base64.b64encode(p.read_bytes()).decode())

    # asset paths may be single or double quoted, so catch both
    for asset in sorted({a for a in re.findall(r"['\"](assets/[^'\"]+)['\"]", body)}):
        uri = datauri(asset)
        body = body.replace("'%s'" % asset, "'%s'" % uri)
        body = body.replace('"%s"' % asset, '"%s"' % uri)

    # A single file cannot resolve sibling paths, so inline the one icon worth
    # keeping and drop the links that would only 404.
    svg = ROOT / 'favicon.svg'
    if svg.exists():
        uri = 'data:image/svg+xml;base64,' + base64.b64encode(svg.read_bytes()).decode()
        html = re.sub(r'<link rel="icon" href="favicon\.svg"[^>]*>',
                      '<link rel="icon" href="%s" type="image/svg+xml">' % uri, html)
    html = re.sub(r'<link rel="icon" href="(?!data:)[^"]*"[^>]*>\s*', '', html)
    html = re.sub(r'<link rel="apple-touch-icon"[^>]*>\s*', '', html)
    html = re.sub(r'<link rel="manifest"[^>]*>\s*', '', html)
    # the crawlable #about block links to /<aircraft>/ pages a lone file cannot
    # reach; the menu copes with it being absent
    html = re.sub(r'<!-- about:start[\s\S]*?<!-- about:end -->\s*', '', html)

    # the lettering goes in with the styles, so there is nothing to fetch ahead
    html = re.sub(r'<link rel="preload"[^>]*>\s*', '', html)

    def styles(rel):
        return re.sub(r'url\(\.\./\.\./(assets/fonts/[\w-]+\.woff2)\)', lambda f: 'url(data:font/woff2;base64,%s)'
                      % base64.b64encode((ROOT / f.group(1)).read_bytes()).decode(), (ROOT / rel).read_text())
    html = re.sub(r'<link rel="stylesheet" href="(src/core/[^"]+\.css)">',
                  lambda m: '<style>\n' + styles(m.group(1)) + '\n</style>', html)
    html = html.replace('<script type="module" src="src/core/app.js"></script>',
                        '<script>\n' + body + '\n</script>')

    # never ship a bundle that will not parse
    check(body)

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html)
    print('wrote %s  (%.2f MB, %d modules)'
          % (OUT.relative_to(ROOT), OUT.stat().st_size / 1e6, len(mods)))


if __name__ == '__main__':
    main()
