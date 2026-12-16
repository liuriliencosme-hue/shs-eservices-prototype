/* Data lives in this browser only (localStorage). "Reset sample data" rebuilds it. */
(function (App) {
  'use strict';
  var u = App.u, C = App.config;
  var KEY = 'shs-eservices-prototype-v1', SKEY = 'shs-eservices-prototype-session';

  var S = App.store = { db: null, session: { role: 'public', sectionId: C.sections[0].id } };

  S.load = function () {
    try { S.db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S.db = null; }
    if (!S.db || S.db.v !== 1) S.reset();
    try {
      var s = JSON.parse(localStorage.getItem(SKEY) || 'null');
      if (s && App.ROLES[s.role]) S.session = s;
    } catch (e2) { /* keep default */ }
  };
  S.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(S.db)); }
    catch (e) { u.toast('Could not save: this browser blocked or filled its storage.', 'bad'); }
  };
  S.reset = function () { S.db = App.seed(u.today()); S.save(); };
  S.setSession = function (patch) {
    Object.keys(patch).forEach(function (k) { S.session[k] = patch[k]; });
    try { localStorage.setItem(SKEY, JSON.stringify(S.session)); } catch (e) { /* ignore */ }
  };

  S.actor = function () {
    var r = S.session.role;
    if (r === 'adviser') return S.section(S.session.sectionId).adviser;
    if (r === 'public') return 'Public user (online)';
    return C.staff[r] || r;
  };
  S.audit = function (module, action, target) {
    S.db.audit.unshift({ at: u.nowStamp(), role: S.session.role, actor: S.actor(), module: module, action: action, target: target || '' });
    if (S.db.audit.length > 800) S.db.audit.length = 800;
  };

  /* ---------- lookups ---------- */
  S.section = function (id) { return C.sections.filter(function (s) { return s.id === id; })[0] || null; };
  S.learner = function (lrn) { return S.db.learners.filter(function (l) { return l.lrn === lrn; })[0] || null; };
  S.byName = function (a, b) {
    if (a.sex !== b.sex) return a.sex === 'M' ? -1 : 1; // SF1 lists boys first, then girls
    return (a.last + a.first).localeCompare(b.last + b.first);
  };
  S.sectionLearners = function (id) {
    return S.db.learners.filter(function (l) { return l.sectionId === id && l.status === 'Enrolled'; }).sort(S.byName);
  };
  S.blocks = function (lrn) { return S.db.grades[lrn] || []; };
  S.currentBlock = function (lrn) {
    var l = S.learner(lrn);
    if (!l) return null;
    var want = l.curriculum === 'sshs' ? 'Y' : (C.currentQuarter <= 2 ? '1' : '2');
    return S.blocks(lrn).filter(function (b) { return b.sy === C.sy && b.sem === want; })[0] || null;
  };
  S.allCodes = function () {
    var c = {};
    S.db.enrollments.forEach(function (x) { c[x.code] = 1; });
    S.db.requests.forEach(function (x) { c[x.code] = 1; });
    S.db.cases.forEach(function (x) { c[x.code] = 1; });
    return c;
  };
  S.newCode = function (prefix) {
    var used = S.allCodes(), c;
    do { c = u.randomCode(prefix); } while (used[c]);
    return c;
  };
  S.newId = function (prefix) { return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); };
  S.findCode = function (code) {
    code = String(code || '').trim().toUpperCase();
    var e = S.db.enrollments.filter(function (x) { return x.code === code; })[0];
    if (e) return { kind: 'enr', item: e };
    var r = S.db.requests.filter(function (x) { return x.code === code; })[0];
    if (r) return { kind: 'doc', item: r };
    var c = S.db.cases.filter(function (x) { return x.code === code; })[0];
    if (c) return { kind: 'case', item: c };
    return null;
  };

  /* ---------- calculations ---------- */
  var K = App.calc = {};
  K.final = function (q) {
    if (!q || !q.length) return null;
    for (var i = 0; i < q.length; i++) if (q[i] == null || q[i] === '') return null;
    return Math.round(q.reduce(function (a, b) { return a + Number(b); }, 0) / q.length);
  };
  K.genAve = function (block) {
    var f = block.subjects.map(function (s) { return K.final(s.q); });
    if (!f.length || f.some(function (x) { return x == null; })) return null;
    return Math.round(f.reduce(function (a, b) { return a + b; }, 0) / f.length);
  };
  K.due = function (r) { return u.addWorkingDays(u.dateOf(r.submittedAt), C.docs[r.doc].days); };
  K.isOpen = function (r) { return r.status === 'Received' || r.status === 'Processing' || r.status === 'Ready for release'; };
  /* The RA 11032 clock stops when the document is ready for release. */
  K.isOverdue = function (r) { return (r.status === 'Received' || r.status === 'Processing') && u.today() > K.due(r); };
  K.daysLeft = function (r) { return u.workingDaysBetween(u.today(), K.due(r)); };
  K.taken = function (r) {
    var end = r.readyAt || r.releasedAt;
    return end ? u.workingDaysBetween(u.dateOf(r.submittedAt), u.dateOf(end)) : null;
  };
  K.timeBadge = function (r) {
    if (!K.isOpen(r)) return '';
    if (r.status === 'Ready for release') return '<span class="tag ok">Done in ' + u.plural(K.taken(r), 'day') + '</span>';
    var left = K.daysLeft(r);
    if (left < 0) return '<span class="tag bad">Overdue by ' + u.plural(-left, 'working day') + '</span>';
    if (left === 0) return '<span class="tag warn">Due today</span>';
    return '<span class="tag">' + u.plural(left, 'working day') + ' left</span>';
  };
  /* attendance for one learner in month 'YYYY-MM' */
  K.attMonth = function (l, ym) {
    var res = { days: 0, P: 0, A: 0, L: 0 };
    if (S.db.attMonthly[l.lrn] && S.db.attMonthly[l.lrn][ym]) {
      var m = S.db.attMonthly[l.lrn][ym];
      return { days: m.days, P: m.days - m.absent, A: m.absent, L: 0, summary: true };
    }
    Object.keys(S.db.att).forEach(function (d) {
      if (d.slice(0, 7) !== ym) return;
      var sec = S.db.att[d][l.sectionId];
      var v = sec && sec[l.lrn];
      if (!v) return;
      res.days++;
      res[v]++;
    });
    return res;
  };
  K.daysOpen = function (c) { return u.workingDaysBetween(u.dateOf(c.createdAt), c.closedAt ? u.dateOf(c.closedAt) : u.today()); };
})(window.App);
