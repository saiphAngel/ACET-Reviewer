# ACET Practice Center

Live site: https://saiphangel.github.io/ACET-Reviewer/

A one-page practice app for the Ateneo College Entrance Test (ACET), January 16, 2027. It includes a diagnostic, three timed mock exams, 26 drill sets, and unlimited speed-math, number-series and abstract-figure generators. It also has essay prompts with a timer and a 33-day review plan.

## Files

- `index.html`: the finished app, a single file, served by GitHub Pages. `build/ACET_Practice_Center.html` is the same file.
- `out/`: printable PDF test booklets with answer sheets, plus a separate answer key.
- `content/`: every question, in a compact text format (see the docstring at the top of `parse.py`).
- `gen.js`: seeded generators for speed math (N), series (S) and abstract figures (A).
- `app.html`: the app template.
- `parse.py`: turns `content/*.txt` into `build/bank.json` and checks every item has an answer and an explanation.
- `build.py`: runs the parser and puts the bank and generators into the template.

## Rebuild

```
python3 build.py
```

Scores, missed items and essay drafts are saved in the browser's localStorage only.
