"""Build the deployable copy of the Volume Browser in _dist/.

    python -I _tools/package.py

Only what the running site uses goes in: the page, its scripts and styles, the media they
reference and Cloudflare's _headers file. Working files (_source, _tools, _versions,
_old-recording-version), build-only JSON and unreferenced Readymag downloads stay out.
Run it again after every change; _dist/ is always rebuilt from scratch.
"""
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '_dist')
RM = os.path.join(ROOT, 'rm')
WHOLE_FOLDERS = ('grid', 'ui', 'vid')  # file names are partly built at runtime
MAX_FILE = 25 * 1024 * 1024  # Cloudflare Pages limit per file
MAX_FILES = 20000            # Cloudflare Pages limit per deployment

HEADERS = """\
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN

/rm/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
"""


def read(path):
    with open(path, encoding='utf-8', errors='replace') as f:
        return f.read()


def main():
    page_files = [f for f in sorted(os.listdir(ROOT))
                  if f in ('index.html', 'favicon.png', 'apple-touch-icon.png', 'og.png') or f.endswith(('.js', '.css'))]
    corpus = '\n'.join(read(os.path.join(ROOT, f)) for f in page_files if not f.endswith('.png'))

    # top-level rm/ files: kept when referenced; kept HTML snippets can reference more
    loose = [f for f in sorted(os.listdir(RM)) if os.path.isfile(os.path.join(RM, f))]
    kept = set()
    grew = True
    while grew:
        grew = False
        for f in loose:
            if f not in kept and f in corpus:
                kept.add(f)
                grew = True
                if f.endswith(('.html', '.css')):
                    corpus += '\n' + read(os.path.join(RM, f))

    copies = [(os.path.join(ROOT, f), f) for f in page_files]
    copies += [(os.path.join(RM, f), f'rm/{f}') for f in sorted(kept)]
    for folder in WHOLE_FOLDERS:
        base = os.path.join(RM, folder)
        copies += [(os.path.join(base, f), f'rm/{folder}/{f}') for f in sorted(os.listdir(base))
                   if not f.endswith('.json')]
    shots = os.path.join(RM, 'shots')
    for shot in sorted(os.listdir(shots)):
        if shot in corpus:
            base = os.path.join(shots, shot)
            copies += [(os.path.join(base, f), f'rm/shots/{shot}/{f}') for f in sorted(os.listdir(base))
                       if (int(f.split('.')[0]) - 1) % 2 == 0]  # rm.js only asks for every 2nd frame

    published = {rel for _, rel in copies}
    missing = sorted({m for m in re.findall(r'rm/[\w./%-]+\.[a-z0-9]{2,5}\b', corpus)
                      if m not in published})
    too_big = [(rel, os.path.getsize(src)) for src, rel in copies if os.path.getsize(src) > MAX_FILE]
    problems = [f'referenced but not packaged: {m}' for m in missing]
    problems += [f'over 25 MB: {rel} ({size / 1024 / 1024:.1f} MB)' for rel, size in too_big]
    if len(copies) + 1 > MAX_FILES:
        problems.append(f'too many files: {len(copies) + 1}')
    if problems:
        print('\n'.join(problems), file=sys.stderr)
        return 1

    shutil.rmtree(OUT, ignore_errors=True)
    for src, rel in copies:
        target = os.path.join(OUT, rel)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        shutil.copy2(src, target)
    with open(os.path.join(OUT, '_headers'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADERS)

    total = sum(os.path.getsize(src) for src, _ in copies)
    largest_rel, largest = max(((rel, os.path.getsize(src)) for src, rel in copies), key=lambda x: x[1])
    print(f'_dist: {len(copies) + 1} files, {total / 1024 / 1024:.1f} MB; '
          f'largest {largest_rel} ({largest / 1024 / 1024:.1f} MB)')
    skipped = [f for f in loose if f not in kept]
    print(f'left out {len(skipped)} unreferenced files from rm/, '
          f'{sum(os.path.getsize(os.path.join(RM, f)) for f in skipped) / 1024 / 1024:.1f} MB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
