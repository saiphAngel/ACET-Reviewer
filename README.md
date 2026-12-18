# ACET Practice Center

Live site: https://saiphangel.github.io/ACET-Reviewer/

A one-page practice app for the Ateneo College Entrance Test (ACET), January 16, 2027. It includes a diagnostic, three timed mock exams, 26 drill sets, and unlimited speed-math, number-series and abstract-figure generators. It also has essay prompts with a timer and a 33-day review plan.

## Files

- `index.html`: the finished app, a single file, served by GitHub Pages. `build/ACET_Practice_Center.html` is the same file.
- `out/`: printable PDF test booklets with answer sheets, plus a separate answer key.
- `materials/`: the slides and papers used in each tutoring session, listed by date under **Session materials** on the site. To add one, put the PDF here and add a line to `MATERIALS` in `app.html`.
- Mock exam 1 is the collegeRev ACET Practice Test 1 booklet (275 items, booklet order and answer letters; error identification has three parts with D = No error). A few clear errors in the booklet are corrected and each correction is noted in that item's explanation. Its figures are in `content/figs/`.
- Mock exams 2 and 3 follow the same pattern (same sections, item types and timing, 275 items plus 15 generated abstract items and an essay). Mock 2 is at about the booklet's level; Mock 3 is a little harder. All their passages are original or in the public domain.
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

## Tracking (admin, parent and student accounts)

Results, daily plan ticks and essays sync to a Google Sheet through a small Apps Script, so the tutor (admin) and the parent can follow the student from any device.

1. Open the tracker Sheet, then **Extensions > Apps Script**.
2. Replace everything in `Code.gs` with [`apps-script/Code.gs`](apps-script/Code.gs) and save.
3. **Deploy > New deployment**, type **Web app**, *Execute as:* **Me**, *Who has access:* **Anyone**. Authorize, then copy the web app URL.
4. Put the URL in `config.json` (`"api": "https://script.google.com/macros/s/.../exec"`) and run `python3 build.py`.
5. Open the site and click **Sign in**: the first account becomes the admin. The admin then adds the student and the parent (linked to the student) under **Manage accounts**.

Passwords are stored salted and hashed in the Accounts tab; every request is checked against the account's role on the server. If you change `Code.gs` later, use **Deploy > Manage deployments > Edit > New version** so the URL stays the same.
