"""Like rebalance.py but for items with any number of options (4 or 5), per section."""
import sys, re, random
path, secs = sys.argv[1], sys.argv[2].split(',')
L = open(path, encoding='utf-8').read().split('\n')
SKIP = re.compile(r'cannot be determined|^None of|^Both |^All of|^No error', re.I)
rng = random.Random(11)
sec = None; counts = None; i = 0; moved = 0
while i < len(L):
    line = L[i]
    if line.startswith('@section '):
        sec = line.split()[1]; counts = [0] * 5
    if sec in secs and line.startswith('? '):
        j = i + 1
        while j < len(L) and not re.match(r'^a\) ', L[j]): j += 1
        k = j
        while re.match(r'^[a-e]\) ', L[k]): k += 1
        n = k - j; assert L[k].startswith('!'), (i, L[k])
        ans = 'abcde'.index(L[k][1].lower()); texts = [o[3:] for o in L[j:k]]
        if any(SKIP.search(t) for t in texts) or re.match(r'^\d', texts[0]) and all(re.match(r'^[\d.,₱−-]', t) for t in texts) and False:
            counts[ans] += 1
        else:
            low = min(counts[:n]); cands = [p for p in range(n) if counts[p] == low]
            tgt = ans if ans in cands else rng.choice(cands)
            if tgt != ans: right = texts.pop(ans); texts.insert(tgt, right); moved += 1
            for m in range(n): L[j + m] = 'abcde'[m] + ') ' + texts[m]
            L[k] = '!' + 'abcde'[tgt]; counts[tgt] += 1
        i = k
    i += 1
open(path, 'w', encoding='utf-8').write('\n'.join(L)); print('moved', moved)
