"""Make pshs/app.html from the ACET app.html: same engine, PSHS-NCE content and a smaller home page."""
import re
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'app.html'); DST = os.path.join(ROOT, 'pshs', 'app.html')
s = open(SRC).read()
def rep(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (c, a[:70]); s = s.replace(a, b)
def cut(start, end, new):  # replace from start marker up to (not incl.) end marker
    global s
    i = s.index(start); j = s.index(end, i); s = s[:i] + new + s[j:]

rep('<title>ACET Practice Center</title>', '<title>PSHS-NCE Practice Center</title>')
s = re.sub(r'<meta name="claude:search" content="[^"]*">', '<meta name="claude:search" content="A practice center for the Philippine Science High School National Competitive Examination (PSHS-NCE): diagnostic answer entry, a full timed mock, and progress tracking for tutors and parents.">', s)
rep('<div><h1>ACET Practice Center</h1><p>Ateneo College Entrance Test · Metro Manila testing center · Saturday, January 16, 2027</p>',
    '<div><h1>PSHS-NCE Practice Center</h1><p>Philippine Science High School National Competitive Examination · Saturday, January 30, 2027</p>')
rep("const KEY = 'acet.v1.';", "const KEY = 'pshs.v1.';")
rep("const SECNAME = { english: 'English',", "const SECNAME = { science: 'Scientific ability', english: 'Verbal aptitude',")
rep("math: 'Mathematics', numerical:", "math: 'Quantitative ability', numerical:")
rep("const SECPACE = { english: 30,", "const SECPACE = { science: 75, english: 60,")
rep("const TEST_DATE = new Date(2027, 0, 16);", "const TEST_DATE = new Date(2027, 0, 30);")
cut("const ESSAYS = {", "for (const [c, t] of Object.entries(BANK.tests)) if (t.essay)", "const ESSAYS = {};\n")
cut("const PLAN = [", "// ---------- session materials", "const PLAN = [];\n\n")
cut("const MATBASE = ", "// ---------- helpers", "const MATBASE = 'https://saiphangel.github.io/ACET-Reviewer/pshs/materials/';\nconst MATERIALS = [];\n\n")
s = re.sub(r"const SPRINT = \{[^\n]*\};", "const SPRINT = {};", s, count=1)
rep("const MISSGROUP = { english: ['english', 'reading'], math: ['math', 'numerical'], logic: ['logic', 'abstract'], gk: ['gk'] };",
    "const MISSGROUP = { science: ['science'], english: ['english'], math: ['math'], abstract: ['abstract'] };")
rep("+ '<li>Essay: 25 min</li>' :", "+ (sess.essay ? '<li>Essay: 25 min</li>' : '') :")
rep("min at ACET pace</li>", "min</li>")

# ---- home page ----
i = s.index("  const banner = !API ? '' :"); j = s.index("  app.innerHTML = `${banner}", i)
k = s.index("function historyHTML()")
home_rest = s[j:k]
new_home = r"""  app.innerHTML = `${banner}
  <section class="today">
    <div class="facts">
      <div class="fact"><b>Four tests</b><span>Quantitative ability, verbal aptitude, scientific ability and abstract reasoning.</span></div>
      <div class="fact"><b>Never leave a blank</b><span>Shade an answer for every item. If one takes too long, guess, circle it and move on.</span></div>
      <div class="fact"><b>Sections lock</b><span>On the timed mock, each test locks when its time is up.</span></div>
      <div class="fact"><b>Missed items: ${Object.keys(miss).length}</b><span>Retry them under "Retry my misses" below.</span></div>
    </div>
  </section>

  <section class="sec"><h2>Paper tests: enter your answers</h2><p class="lead">Took a test on paper? Sign in, then type in only the letters you shaded. The site checks them, saves your score and shows your results by test. Your answers are kept as you go, so you can finish later.</p>
  <div class="grid">${ENTRY.map(c => { const t = BANK.tests[c]; const n = entryIds(c).flat().length; const d = Object.keys(load('entry.' + c, {})).length; return tile('enter:' + c, [c, t.title], lastScore(c) || (d ? `${d}/${n} entered, not yet checked` : `${n} answers to enter`)); }).join('')}</div>
  <p class="note" style="margin-top:8px"><b>Where the questions are:</b></p><ul class="plinks"><li>PD: the sample test in the official PSHS reviewer for the NCE (2024), on paper</li><li>PFA, PFV, PFM, PFS: the four 50-item tests in the PSHS Foundation reviewer (abstract reasoning, verbal aptitude, mathematics, science), on paper</li><li>P3A, P3V, P3S, P3M: volume 3 of the PSHS Foundation reviewer (100 abstract, 150 verbal, 100 science, 100 math items), on paper</li>${Object.keys(PAPERS).map(c => `<li>${paperLink(c)}</li>`).join('')}</ul></section>

  <section class="sec"><h2>Full mock on screen</h2><p class="lead">The same mock, timed on screen: each test locks when its time is up. Take it in one sitting, in the morning if you can.</p>
  <div class="grid">${['PM1'].map(c => { const t = BANK.tests[c]; const n = t.sections.reduce((a, s) => a + s.items.length + s.gen.reduce((b, g) => b + g.count, 0), 0); const m = Math.round(t.sections.reduce((a, s) => a + s.time, 0) / 60); return tile('test:' + c, [c, t.title], (lastScore(c) || `${n} items · about ${m} min`), 'big'); }).join('')}</div></section>

  <section class="sec"><h2>Retry my misses</h2><p class="lead">Every missed or blank answer from the mock lands here until you get it right.</p>
  <div class="grid">${[['all', 'All tests']].map(([g, l]) => `<button class="tile" data-a="miss:${g}"><span class="misscount">${mc(g)}</span><span class="t">${l}</span><span class="s">items to retry</span></button>`).join('')}</div></section>

  <section class="sec"><h2>Score history</h2>${historyHTML()}</section>
  <p class="note" style="margin-top:30px">Scores and misses are saved in this browser, and sent to your tutor when you are signed in. The diagnostic uses the sample test from the official PSHS reviewer; its questions are not on this site. The mock questions are original practice items modeled on the four NCE tests.</p>`;
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => startAction(b.dataset.a));
  { const b1 = $('#bin'); if (b1) b1.onclick = loginView; const b2 = $('#bdash'); if (b2) b2.onclick = dashboard; }
"""
# keep the history buttons code from the original tail
tail_start = home_rest.index("  const hc = $('#hclear');")
s = s[:j] + new_home + home_rest[tail_start:] + s[k:]
# day/plan lines at top of home
rep("  if (dayIdx === null) { dayIdx = PLAN.findIndex(p => p.d === today); if (dayIdx < 0) dayIdx = today < PLAN[0].d ? 0 : PLAN.length - 1; }\n  const D = PLAN[dayIdx]; const done = load('done', {});\n", "")
rep("const setTiles = codes =>", "const setTiles0 = codes =>")

# ---- paper tests ----
i = s.index("const ENTRY = ["); j = s.index("\n", i); s = s[:i] + "const ENTRY = ['PD', 'PM1', 'PFA', 'PFV', 'PFM', 'PFS', 'P3A', 'P3V', 'P3S', 'P3M'];" + s[j:]
i = s.index("const PAPERS = {"); j = s.index("};", i) + 2
s = s[:i] + "const PAPERS = { PM1: ['2026-12-26_PSHS_NCE_Mock_1_test_booklet.pdf', 'PM1: PSHS-NCE mock exam 1, test booklet and answer sheet', 'PDF, about 3 hours 20 minutes'] };" + s[j:]
rep("const SITE = 'https://saiphangel.github.io/ACET-Reviewer/';", "const SITE = 'https://saiphangel.github.io/ACET-Reviewer/pshs/';")
rep("Shade one circle per item. No penalty for wrong answers.", "Shade one circle per item.")
rep("${esc(t.intro)} No calculators. Shade answers on the answer sheet.", "${esc(t.intro)} Shade answers on the answer sheet.")

# ---- dashboard ----
rep("const tests = A.filter(a => /^(DX|M1|M2|M3|M4|M5)$/.test(a.code));", "const tests = A.filter(a => /^(PD|PM\\d+|PF[AVMS]|P3[AVSM])$/.test(a.code));")
rep("<div><b>${daysDone}/33</b><span>plan days fully done</span></div>", "<div><b>${A.filter(a => a.mode === 'paper').length}</b><span>paper tests entered</span></div>")
i = s.index('  <div class="sec"><h2>Daily plan progress</h2>'); j = s.index('  <div class="sec"><h2>Drills and tests: answered or not</h2>', i); s = s[:i] + s[j:]
rep("app.querySelectorAll('.dsq').forEach(", "app.querySelectorAll('.dsq-none').forEach(")
open(DST, 'w').write(s)
print('ok', len(s))
