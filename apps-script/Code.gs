/**
 * ACET Reviewer tracker.
 * Paste this whole file into Extensions > Apps Script of the "ACET Reviewer Tracker" Google Sheet,
 * then Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * The website sends every request here as a POST; the Sheet's tabs are created automatically.
 */
const TABS = {
  Accounts: ['username', 'name', 'role', 'student', 'salt', 'hash', 'created', 'updated'],
  Attempts: ['id', 'time', 'student', 'code', 'title', 'mode', 'correct', 'total', 'percent', 'by_section', 'items'],
  Progress: ['student', 'task', 'done', 'updated'],
  Essays: ['student', 'code', 'words', 'text', 'updated']
};
const ROLES = ['admin', 'parent', 'student'];
const TOKEN_DAYS = 60;

function doGet() {
  return ContentService.createTextOutput('ACET Reviewer tracker is running.');
}

function doPost(e) {
  let res;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = ACTIONS[req.action];
    if (!fn) throw new Error('Unknown action.');
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { setup_(); res = fn(req); } finally { lock.releaseLock(); }
  } catch (err) {
    res = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- sheet helpers ----------
function book_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function sh_(name) { return book_().getSheetByName(name); }
function setup_() {
  const b = book_();
  Object.keys(TABS).forEach(function (name) {
    if (sh_(name)) return;
    let s;
    const first = b.getSheets()[0];
    if (name === 'Accounts' && b.getSheets().length === 1 && first.getLastRow() === 0) { s = first; s.setName(name); }
    else s = b.insertSheet(name);
    s.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
    s.setFrozenRows(1);
  });
}
function rows_(name) {
  const v = sh_(name).getDataRange().getValues();
  const head = v.shift() || [];
  return v.map(function (r, i) { const o = { _row: i + 2 }; head.forEach(function (k, j) { o[k] = r[j]; }); return o; });
}
function cell_(v) { // keep text as text: never let a value start a formula
  if (typeof v === 'string' && /^[=+\-@]/.test(v)) return "'" + v;
  return v === undefined || v === null ? '' : v;
}
function write_(name, o, row) {
  const vals = [TABS[name].map(function (k) { return cell_(o[k]); })];
  const s = sh_(name);
  if (row) s.getRange(row, 1, 1, vals[0].length).setValues(vals);
  else s.getRange(s.getLastRow() + 1, 1, 1, vals[0].length).setValues(vals);
}

// ---------- passwords and tokens ----------
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function hash_(salt, pw) {
  let h = salt + ':' + pw;
  for (let i = 0; i < 300; i++) h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  return h;
}
function secret_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
  return s;
}
function sign_(payload) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(payload, secret_())); }
function token_(username) {
  const payload = username + '|' + (Date.now() + TOKEN_DAYS * 864e5);
  return Utilities.base64EncodeWebSafe(payload) + '.' + sign_(payload);
}
function account_(username) { return rows_('Accounts').filter(function (a) { return String(a.username) === username; })[0]; }
function auth_(req, role) {
  const t = String(req.token || '').split('.');
  if (t.length !== 2) throw new Error('Please sign in.');
  const payload = Utilities.newBlob(Utilities.base64DecodeWebSafe(t[0])).getDataAsString();
  if (sign_(payload) !== t[1]) throw new Error('Please sign in again.');
  const parts = payload.split('|');
  if (Number(parts[1]) < Date.now()) throw new Error('Your session expired. Please sign in again.');
  const a = account_(parts[0]);
  if (!a) throw new Error('This account no longer exists.');
  if (role && a.role !== role) throw new Error('This account cannot do that.');
  return a;
}
function pub_(a) { return { username: String(a.username), name: String(a.name), role: String(a.role), student: String(a.student || '') }; }
function cleanUser_(u) {
  u = String(u || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new Error('Usernames are 3 to 30 letters, numbers, dots, dashes or underscores.');
  return u;
}
function checkPw_(pw) { if (String(pw || '').length < 8) throw new Error('Passwords need at least 8 characters.'); return String(pw); }
function newAccount_(u, name, role, pw, student) {
  if (ROLES.indexOf(role) < 0) throw new Error('Unknown role.');
  if (account_(u)) throw new Error('That username is taken.');
  const salt = Utilities.getUuid();
  const now = new Date();
  write_('Accounts', { username: u, name: String(name || u).slice(0, 60), role: role, student: role === 'parent' ? student : '', salt: salt, hash: hash_(salt, checkPw_(pw)), created: now, updated: now });
}

// ---------- student data ----------
function dataFor_(student) {
  const attempts = rows_('Attempts').filter(function (r) { return String(r.student) === student; }).map(function (r) {
    return { id: String(r.id), t: new Date(r.time).getTime(), code: String(r.code), title: String(r.title), mode: String(r.mode), c: Number(r.correct), n: Number(r.total), by: parse_(r.by_section, {}), items: parse_(r.items, []) };
  });
  const progress = rows_('Progress').filter(function (r) { return String(r.student) === student && r.done === true; }).map(function (r) { return String(r.task); });
  const essays = rows_('Essays').filter(function (r) { return String(r.student) === student; }).map(function (r) {
    return { code: String(r.code), words: Number(r.words), text: String(r.text), updated: new Date(r.updated).getTime() };
  });
  return { attempts: attempts, progress: progress, essays: essays };
}
function parse_(s, d) { try { return JSON.parse(s); } catch (e) { return d; } }
function upsert_(name, match, o) {
  const hit = rows_(name).filter(match)[0];
  write_(name, o, hit ? hit._row : null);
}

// ---------- actions ----------
const ACTIONS = {
  status: function () {
    return { ok: true, needsSetup: !rows_('Accounts').some(function (a) { return a.role === 'admin'; }) };
  },
  setup: function (r) { // only works while no admin exists
    if (rows_('Accounts').some(function (a) { return a.role === 'admin'; })) throw new Error('An admin account already exists. Please sign in.');
    const u = cleanUser_(r.username);
    newAccount_(u, r.name, 'admin', r.password, '');
    return { ok: true, token: token_(u), user: pub_(account_(u)) };
  },
  login: function (r) {
    const u = String(r.username || '').trim().toLowerCase();
    const a = account_(u);
    if (!a || hash_(String(a.salt), String(r.password || '')) !== String(a.hash)) throw new Error('Wrong username or password.');
    return { ok: true, token: token_(u), user: pub_(a) };
  },
  me: function (r) { return { ok: true, user: pub_(auth_(r)) }; },
  changePassword: function (r) {
    const a = auth_(r);
    if (hash_(String(a.salt), String(r.old || '')) !== String(a.hash)) throw new Error('Your current password is wrong.');
    const salt = Utilities.getUuid();
    write_('Accounts', Object.assign({}, a, { salt: salt, hash: hash_(salt, checkPw_(r.password)), updated: new Date() }), a._row);
    return { ok: true };
  },
  saveAttempt: function (r) {
    const a = auth_(r, 'student'); const x = r.attempt || {};
    const id = String(x.id || '').slice(0, 40);
    if (!id) throw new Error('Missing attempt id.');
    if (rows_('Attempts').some(function (row) { return String(row.id) === id && String(row.student) === String(a.username); })) return { ok: true, duplicate: true };
    const n = Number(x.n) || 0, c = Number(x.c) || 0;
    write_('Attempts', { id: id, time: new Date(Number(x.t) || Date.now()), student: a.username, code: String(x.code || '').slice(0, 40), title: String(x.title || '').slice(0, 120), mode: String(x.mode || ''), correct: c, total: n, percent: n ? Math.round(100 * c / n) : 0, by_section: JSON.stringify(x.by || {}), items: JSON.stringify(x.items || []).slice(0, 45000) });
    return { ok: true };
  },
  saveProgress: function (r) {
    const a = auth_(r, 'student'); const task = String(r.task || '').slice(0, 40);
    upsert_('Progress', function (row) { return String(row.student) === String(a.username) && String(row.task) === task; }, { student: a.username, task: task, done: !!r.done, updated: new Date() });
    return { ok: true };
  },
  saveEssay: function (r) {
    const a = auth_(r, 'student'); const code = String(r.code || '').slice(0, 10); const text = String(r.text || '').slice(0, 40000);
    upsert_('Essays', function (row) { return String(row.student) === String(a.username) && String(row.code) === code; }, { student: a.username, code: code, words: Number(r.words) || 0, text: text, updated: new Date() });
    return { ok: true };
  },
  myData: function (r) { const a = auth_(r, 'student'); return Object.assign({ ok: true }, dataFor_(String(a.username))); },
  dashboard: function (r) {
    const a = auth_(r);
    const students = rows_('Accounts').filter(function (x) { return x.role === 'student'; }).map(pub_);
    let s;
    if (a.role === 'parent') s = String(a.student);
    else if (a.role === 'student') s = String(a.username);
    else s = String(r.student || (students[0] && students[0].username) || '');
    const acct = students.filter(function (x) { return x.username === s; })[0];
    if (!acct) return { ok: true, student: null, students: a.role === 'admin' ? students : [] };
    return Object.assign({ ok: true, student: acct, students: a.role === 'admin' ? students : [] }, dataFor_(s));
  },
  listAccounts: function (r) {
    auth_(r, 'admin');
    return { ok: true, accounts: rows_('Accounts').map(function (a) { return Object.assign(pub_(a), { created: new Date(a.created).getTime() }); }) };
  },
  createAccount: function (r) {
    auth_(r, 'admin');
    const u = cleanUser_(r.username); const role = String(r.role);
    let st = '';
    if (role === 'parent') { st = String(r.student || ''); const s = account_(st); if (!s || s.role !== 'student') throw new Error('Choose the student this parent follows.'); }
    newAccount_(u, r.name, role, r.password, st);
    return { ok: true };
  },
  updateAccount: function (r) {
    const me = auth_(r, 'admin'); const a = account_(String(r.username || ''));
    if (!a) throw new Error('No such account.');
    const o = Object.assign({}, a, { updated: new Date() });
    if (r.name) o.name = String(r.name).slice(0, 60);
    if (a.role === 'parent' && r.student !== undefined) { const s = account_(String(r.student)); if (!s || s.role !== 'student') throw new Error('Choose a student.'); o.student = String(r.student); }
    if (r.password) { o.salt = Utilities.getUuid(); o.hash = hash_(o.salt, checkPw_(r.password)); }
    write_('Accounts', o, a._row);
    return { ok: true };
  },
  deleteAccount: function (r) {
    const me = auth_(r, 'admin'); const a = account_(String(r.username || ''));
    if (!a) throw new Error('No such account.');
    if (String(a.username) === String(me.username)) throw new Error('You cannot delete your own account.');
    sh_('Accounts').deleteRow(a._row);
    return { ok: true };
  }
};
