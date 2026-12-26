"""Move correct answers so each letter is used about equally, per section, in a fixed-order test file."""
import sys, re, random
path, secs = sys.argv[1], sys.argv[2].split(',')
L = open(path, encoding='utf-8').read().split('\n')
SKIP = re.compile(r'^\(|cannot be improved|correct as written|cannot be determined|^Either |^None of|^Both |^All of', re.I)
rng = random.Random(7)
sec = None; counts = None; i = 0; moved = 0
while i < len(L):
    line = L[i]
    if line.startswith('@section '):
        sec = line.split()[1]; counts = [0, 0, 0, 0]
    if sec in secs and line.startswith('? '):
        j = i + 1
        while j < len(L) and not re.match(r'^a\) ', L[j]): j += 1
        opts = L[j:j + 4]; k = j + 4
        assert all(re.match(r'^[a-d]\) ', o) for o in opts), (path, i, opts)
        assert L[k].startswith('!'), (i, L[k])
        ans = 'abcd'.index(L[k][1].lower())
        texts = [o[3:] for o in opts]
        if any(SKIP.search(t) for t in texts):
            counts[ans] += 1
        else:
            low = min(counts); cands = [p for p in range(4) if counts[p] == low]
            tgt = ans if ans in cands else rng.choice(cands)
            if tgt != ans:
                right = texts.pop(ans); texts.insert(tgt, right); moved += 1
            for n in range(4): L[j + n] = 'abcd'[n] + ') ' + texts[n]
            L[k] = '!' + 'abcd'[tgt]
            counts[tgt] += 1
        i = k
    i += 1
open(path, 'w', encoding='utf-8').write('\n'.join(L))
print('moved', moved)
