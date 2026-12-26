"""Parse the compact content format into one JSON bank.

Format
  @set CODE            start a drill set (key: value header lines follow)
  @test CODE           start a test (diagnostic or mock)
  @section key | Title | seconds [| start N]   start a timed section inside a test (start N: booklet numbering for answer entry)
  @gen KIND COUNT SEED  generated items (N, S, A) inside a section or set
  @passage ID Title ... @endpassage   passage; following items use it until @endgroup
  ? stem / ?e stem with {A|..}..{D|..}
  !* marks a free-point (bonus) item: counted correct whatever is answered
  a) .. d) options, !x answer, = explanation
"""
import json, re, sys, glob

def parse(paths):
    sets, tests = {}, {}
    cur = None          # current set dict or test section dict
    curtest = None
    passage = None
    item = None
    passages = {}

    def flush():
        nonlocal item
        if item is None:
            return
        target = cur
        if target is None:
            raise SystemExit("item outside set: %r" % item)
        target['items'].append(item)
        item = None

    for path in paths:
        lines = open(path, encoding='utf-8').read().split('\n')
        i = 0
        while i < len(lines):
            raw = lines[i]
            line = raw.rstrip()
            i += 1
            if line.startswith('@set '):
                flush(); passage = None; curtest = None
                code = line.split()[1]
                cur = {'code': code, 'items': [], 'gen': []}
                sets[code] = cur
                # header lines
                while i < len(lines) and re.match(r'^(title|section|secs|intro):', lines[i]):
                    k, v = lines[i].split(':', 1)
                    cur[k] = v.strip()
                    i += 1
                continue
            if line.startswith('@test '):
                flush(); passage = None
                code = line.split()[1]
                curtest = {'code': code, 'sections': []}
                tests[code] = curtest
                while i < len(lines) and re.match(r'^(title|essay|intro|order):', lines[i]):
                    k, v = lines[i].split(':', 1)
                    curtest[k] = v.strip()
                    i += 1
                cur = None
                continue
            if line.startswith('@section '):
                flush(); passage = None
                parts = [p.strip() for p in line[len('@section '):].split('|')]
                cur = {'key': parts[0], 'title': parts[1], 'time': int(parts[2]), 'items': [], 'gen': []}
                if len(parts) > 3 and parts[3].startswith('start '): cur['start'] = int(parts[3][6:])
                curtest['sections'].append(cur)
                continue
            if line.startswith('@gen '):
                flush()
                _, kind, count, seed = line.split()
                cur['gen'].append({'kind': kind, 'count': int(count), 'seed': int(seed)})
                continue
            if line.startswith('@passage '):
                flush()
                bits = line.split(None, 2)
                pid, title = bits[1], (bits[2] if len(bits) > 2 else '')
                body = []
                while not lines[i].startswith('@endpassage'):
                    body.append(lines[i]); i += 1
                i += 1
                text = '\n'.join(body).strip()
                passages[pid] = {'id': pid, 'title': title, 'text': text}
                passage = pid
                continue
            if line.startswith('@endgroup'):
                flush(); passage = None
                continue
            if line.startswith('?e '):
                flush()
                stem = line[3:].strip()
                parts = 'ABCD' if '{D|' in stem else 'ABC'
                item = {'type': 'err', 'stem': stem, 'opts': list(parts) + ['No error'], 'passage': passage}
                continue
            if line.startswith('? '):
                flush()
                item = {'type': 'mc', 'stem': line[2:].strip(), 'opts': [], 'passage': passage}
                continue
            m = re.match(r'^([a-e])\) (.*)$', line)
            if m and item is not None:
                item['opts'].append(m.group(2).strip())
                continue
            if line.startswith('!') and item is not None:
                a = line[1:].strip()
                if a == '*':
                    item['ans'] = 0; item['bonus'] = True
                elif item['type'] == 'err':
                    item['ans'] = 'ABCDE'.index(a)
                else:
                    item['ans'] = 'abcde'.index(a)
                continue
            if line.startswith('= ') and item is not None:
                item['exp'] = line[2:].strip()
                continue
            if item is not None and 'exp' not in item and not item['opts'] and 'ans' not in item and line.strip() and not line.startswith('#'):
                item['stem'] += '\n' + line.strip()
                continue
            if line.strip() == '':
                continue
            if line.startswith('#'):
                continue
            raise SystemExit('%s:%d unparsed line: %r' % (path, i, line))
        flush()
    return sets, tests, passages

def check(sets, tests):
    errs = []
    def chk(code, it, n):
        if 'ans' not in it: errs.append('%s#%d no answer' % (code, n))
        if 'exp' not in it: errs.append('%s#%d no explanation' % (code, n))
        if it['type'] == 'mc' and len(it['opts']) < 2: errs.append('%s#%d few options' % (code, n))
        if it['type'] == 'mc' and it.get('ans', 0) >= len(it['opts']): errs.append('%s#%d answer out of range' % (code, n))
        if it['type'] == 'err':
            for L in 'ABCD'[:len(it['opts']) - 1]:
                if '{%s|' % L not in it['stem']: errs.append('%s#%d missing {%s|' % (code, n, L))
        if it['type'] == 'mc' and len(set(it['opts'])) != len(it['opts']): errs.append('%s#%d duplicate options' % (code, n))
    for code, s in sets.items():
        for n, it in enumerate(s['items'], 1):
            chk(code, it, n)
            it['id'] = '%s-%d' % (code, n)
    for code, t in tests.items():
        n = 0
        for sec in t['sections']:
            for it in sec['items']:
                n += 1
                chk(code, it, n)
                it['id'] = '%s-%d' % (code, n)
    return errs

if __name__ == '__main__':
    CDIR = sys.argv[1] if len(sys.argv) > 1 else 'content'
    OUT = sys.argv[2] if len(sys.argv) > 2 else 'build/bank.json'
    files = sorted(glob.glob(CDIR + '/*.txt'))
    sets, tests, passages = parse(files)
    for t in tests.values():
        if t.get('order') == 'fixed':
            for sec in t['sections']:
                for it in sec['items']: it['fixed'] = True
    import base64, os
    figs = {os.path.basename(f)[:-4]: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(CDIR + '/figs/*.png'))}
    errs = check(sets, tests)
    for e in errs: print('ERR', e)
    total = sum(len(s['items']) for s in sets.values()) + sum(len(sec['items']) for t in tests.values() for sec in t['sections'])
    print('sets', len(sets), 'tests', len(tests), 'passages', len(passages), 'hand items', total)
    for c, s in sets.items():
        print(' ', c, len(s['items']), s.get('section'), s.get('title'))
    for c, t in tests.items():
        print(' ', c, [(sec['key'], len(sec['items']), sec['gen']) for sec in t['sections']])
    # answer-position balance
    from collections import Counter
    cnt = Counter()
    for s in list(sets.values()) + [sec for t in tests.values() for sec in t['sections']]:
        for it in s['items']:
            if it['type'] == 'mc': cnt[it['ans']] += 1
    print('mc answer positions', dict(cnt))
    json.dump({'sets': sets, 'tests': tests, 'passages': passages, 'figs': figs}, open(OUT, 'w'), ensure_ascii=False)
    if errs: sys.exit(1)
