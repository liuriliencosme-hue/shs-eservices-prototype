/* Dashboards (one per role), audit log, settings, and the "restricted" screen. */
(function (App) {
  'use strict';
  var u = App.u, C = App.config, S = App.store, K = App.calc, Cur = App.curriculum, esc = u.esc;
  var V = App.views = App.views || {};

  function tile(n, label, href, kind) {
    return '<a class="tile' + (kind ? ' ' + kind : '') + '" href="#' + href + '"><span class="n">' + n + '</span><span class="l">' + esc(label) + '</span></a>';
  }

  V.dash = function (el) {
    var r = S.session.role;
    if (r === 'adviser') return dashAdviser(el);
    if (r === 'registrar') return dashRegistrar(el);
    if (r === 'guidance') return dashGuidance(el);
    return dashAdmin(el);
  };

  function dashRegistrar(el) {
    var E = S.db.enrollments, R = S.db.requests, today = u.today();
    var sub = E.filter(function (e) { return e.status === 'Submitted'; }).length, ver = E.filter(function (e) { return e.status === 'For verification'; }).length,
      ready = E.filter(function (e) { return e.status === 'Verified'; }).length;
    var open = R.filter(K.isOpen), over = R.filter(K.isOverdue), wk = R.filter(function (x) { return x.releasedAt && u.dateOf(x.releasedAt).slice(0, 7) === today.slice(0, 7); }).length;
    var todo = over.map(function (x) { return { href: '/requests/' + x.id, code: x.code, what: C.docs[x.doc].name, who: x.requester, tag: K.timeBadge(x), st: x.status }; })
      .concat(E.filter(function (e) { return ['Submitted', 'For verification', 'Verified'].indexOf(e.status) >= 0; }).map(function (e) {
        return { href: '/enrollments/' + e.id, code: e.code, what: 'Enrollment · Grade ' + e.grade + ' ' + e.program, who: u.fullName(e), tag: '', st: e.status };
      }))
      .concat(open.filter(function (x) { return !K.isOverdue(x); }).sort(function (a, b) { return K.due(a) < K.due(b) ? -1 : 1; }).map(function (x) {
        return { href: '/requests/' + x.id, code: x.code, what: C.docs[x.doc].name, who: x.requester, tag: K.timeBadge(x), st: x.status };
      }));
    el.innerHTML = u.head('Registrar', u.fmtDay(today) + ' · ' + C.syLabel(C.sy)) +
      '<div class="tiles">' + tile(sub, 'New pre-registrations', '/enrollments') + tile(ver + ready, 'Being verified / ready to enroll', '/enrollments') +
      tile(open.length, 'Open document requests', '/requests') + tile(over.length, 'Overdue (RA 11032)', '/requests', over.length ? 'bad' : '') + tile(wk, 'Released this month', '/releaselog') + '</div>' +
      '<div class="card flush"><h3 class="pad">Needs action</h3><table class="table click"><thead><tr><th>Code</th><th>What</th><th>Who</th><th>Time</th><th>Status</th></tr></thead><tbody>' +
      (todo.map(function (t) {
        return '<tr data-href="' + t.href + '"><td class="mono">' + esc(t.code) + '</td><td>' + esc(t.what) + '</td><td>' + esc(t.who) + '</td><td>' + t.tag + '</td><td>' + u.stamp(t.st) + '</td></tr>';
      }).join('') || '<tr><td colspan="5" class="empty">All caught up.</td></tr>') + '</tbody></table></div>';
    V.bindRows(el);
  }

  function dashAdviser(el) {
    var sec = S.section(S.session.sectionId), L = S.sectionLearners(sec.id), today = u.today();
    var sheet = (S.db.att[today] || {})[sec.id], taken = sheet && Object.keys(sheet).length;
    var present = taken ? Object.keys(sheet).filter(function (k) { return sheet[k] !== 'A'; }).length : 0;
    var ym = today.slice(0, 7);
    var watch = L.map(function (l) { return { l: l, a: K.attMonth(l, ym).A }; }).filter(function (x) { return x.a >= 3; });
    var enc = 0, tot = 0, low = [];
    L.forEach(function (l) {
      var b = S.currentBlock(l.lrn); if (!b) return;
      var oi = Cur.openIndex(b);
      b.subjects.forEach(function (s) {
        tot++; if (s.q[oi] != null) enc++;
        s.q.forEach(function (x) { if (x != null && x < 75 && low.indexOf(l) < 0) low.push(l); });
      });
    });
    var newcomers = L.filter(function (l) { return l.via === 'eservices'; });
    el.innerHTML = u.head(sec.name, sec.adviser + ' · ' + u.fmtDay(today)) +
      '<div class="tiles">' + tile(L.length, 'Learners', '/masterlist') +
      tile(u.isSchoolDay(today) ? (taken ? present + ' / ' + L.length : 'Not yet') : 'No class', u.isSchoolDay(today) ? 'Present today' : 'Today', '/attendance', u.isSchoolDay(today) && !taken ? 'warn' : '') +
      tile(watch.length, '3+ absences this month', '/attendance', watch.length ? 'bad' : '') + tile(Math.round(enc * 100 / (tot || 1)) + '%', 'Q' + C.currentQuarter + ' grades encoded', '/grades') + '</div>' +
      '<div class="cols"><div class="col-main"><div class="card"><h3>Absence watch · ' + u.monthLabel(ym) + '</h3>' +
      (watch.length ? '<ul class="plain">' + watch.map(function (x) { return '<li><a href="#/learner/' + esc(x.l.lrn) + '">' + esc(u.fullName(x.l)) + '</a> · <span class="tag bad">' + x.a + ' absences</span> · guardian ' + esc(x.l.guardian.phone) + '</li>'; }).join('') + '</ul>' : '<p>No one with 3 or more absences this month.</p>') +
      '</div><div class="card"><h3>Grades below 75</h3>' + (low.length ? '<ul class="plain">' + low.map(function (l) { return '<li><a href="#/learner/' + esc(l.lrn) + '">' + esc(u.fullName(l)) + '</a></li>'; }).join('') + '</ul>' : '<p>None.</p>') + '</div></div>' +
      '<div class="col-side"><div class="card"><h3>New in your class</h3>' + (newcomers.length ? '<ul class="plain">' + newcomers.map(function (l) { return '<li>' + esc(u.fullName(l)) + '<br><span class="muted">enrolled ' + u.fmtDate(l.enrolledOn) + ' through eServices</span></li>'; }).join('') + '</ul>' : '<p class="hint">Learners enrolled through eServices show up here and in your master list automatically.</p>') +
      '</div><div class="card"><h3>Concern about a learner?</h3><p class="hint">File it with the guidance office. You will not see the case afterwards; only Guidance / CPC can.</p><a class="btn block" href="#/report">Report a concern</a></div></div></div>';
  }

  function dashGuidance(el) {
    var Cs = S.db.cases, fresh = Cs.filter(function (c) { return c.status === 'New'; }), open = Cs.filter(function (c) { return c.status !== 'Closed'; });
    var ref = Cs.filter(function (c) { return c.status === 'Referred'; }).length, closed = Cs.filter(function (c) { return c.status === 'Closed'; }).length;
    var byCat = {};
    Cs.forEach(function (c) { byCat[c.category] = (byCat[c.category] || 0) + 1; });
    var max = Math.max.apply(null, Object.keys(byCat).map(function (k) { return byCat[k]; }).concat([1]));
    el.innerHTML = u.head('Guidance / CPC', 'Confidential · ' + u.fmtDay(u.today())) +
      '<div class="tiles">' + tile(fresh.length, 'New reports: need intake', '/cases', fresh.length ? 'bad' : '') + tile(open.length, 'Open cases', '/cases') +
      tile(ref, 'Referred out', '/cases') + tile(closed, 'Closed this school year', '/cases') + '</div>' +
      '<div class="cols"><div class="col-main"><div class="card flush"><h3 class="pad">Open cases</h3><table class="table click"><thead><tr><th>Code</th><th>Concern</th><th>Reported by</th><th>Working days open</th><th>Status</th></tr></thead><tbody>' +
      (open.map(function (c) { return '<tr data-href="/cases/' + esc(c.id) + '"' + (c.status === 'New' ? ' class="row-bad"' : '') + '><td class="mono">' + esc(c.code) + '</td><td>' + esc(c.category) + '</td><td>' + (c.anonymous ? u.stamp('Anonymous') : esc(c.reporterRole)) + '</td><td>' + K.daysOpen(c) + '</td><td>' + u.stamp(c.status) + '</td></tr>'; }).join('') ||
        '<tr><td colspan="5" class="empty">No open cases.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="col-side"><div class="card"><h3>Reports by kind</h3>' + Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; }).map(function (k) {
        return '<div class="bar-row"><span>' + esc(k) + '</span><span class="bar"><i style="width:' + Math.round(byCat[k] * 100 / max) + '%"></i></span><b>' + byCat[k] + '</b></div>';
      }).join('') + '<a class="btn block" href="#/casereport">Summary report (no names)</a></div></div></div>';
    V.bindRows(el);
  }

  function dashAdmin(el) {
    var Ls = S.db.learners;
    el.innerHTML = u.head('Admin', 'System overview · case contents are not visible to this role') +
      '<div class="tiles">' + tile(Ls.filter(function (l) { return l.status === 'Enrolled'; }).length, 'Enrolled learners', '/masterlist') +
      tile(Ls.filter(function (l) { return l.via === 'eservices'; }).length, 'Enrolled through eServices', '/masterlist') +
      tile(S.db.requests.length, 'Document requests', '/audit') + tile(S.db.cases.length, 'Case reports (count only)', '/audit') + '</div>' +
      '<div class="card flush"><h3 class="pad">Latest activity</h3>' + auditTable(S.db.audit.slice(0, 10)) + '<p class="pad"><a href="#/audit">Full audit log &rarr;</a></p></div>';
  }

  function auditTable(list) {
    return '<table class="table compact"><thead><tr><th>When</th><th>Role</th><th>Who</th><th>Module</th><th>Action</th><th>Record</th></tr></thead><tbody>' +
      (list.map(function (a) {
        return '<tr><td>' + u.fmtStamp(a.at) + '</td><td>' + esc((App.ROLES[a.role] || {}).label || a.role) + '</td><td>' + esc(a.actor) + '</td><td>' + esc(a.module) + '</td><td>' + esc(a.action) + '</td><td class="mono">' + esc(a.target) + '</td></tr>';
      }).join('') || '<tr><td colspan="6" class="empty">No activity.</td></tr>') + '</tbody></table>';
  }

  V._au = { mod: 'all' };
  V.audit = function (el) {
    var mods = ['all', 'Enrollment', 'Document requests', 'Cases', 'Records', 'System'];
    var list = S.db.audit.filter(function (a) { return V._au.mod === 'all' || a.module === V._au.mod; });
    el.innerHTML = u.head('Audit log', 'Who did what, and when. Case entries hold only the case code, never what the report says.') +
      '<div class="toolbar"><div class="field inline"><label for="auM">Module</label><select id="auM">' + u.options(mods.map(function (m) { return [m, m === 'all' ? 'All modules' : m]; }), V._au.mod) + '</select></div>' +
      '<span class="muted">' + u.plural(list.length, 'entry', 'entries') + '</span></div><div class="card flush scroll-x">' + auditTable(list.slice(0, 300)) + '</div>';
    u.$('#auM', el).onchange = function () { V._au.mod = this.value; V.audit(el); };
  };

  V.settings = function (el) {
    var db = S.db;
    el.innerHTML = u.head('Settings', 'Prototype settings') +
      '<div class="cols"><div class="col-main"><div class="card"><h3>School</h3><dl class="kv">' +
      [['School', C.school], ['Address', C.address], ['Division', C.division + ', ' + C.region], ['School year', C.syLabel(C.sy)], ['Quarter being encoded', 'Q' + C.currentQuarter]]
        .map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
      '<div class="card"><h3>About this prototype</h3><ul class="plain">' +
      '<li><b>Everything is sample data.</b> Names are invented, LRNs start with 999999, phone numbers start with 0900-555.</li>' +
      '<li><b>Data stays in this browser</b> (localStorage). Nothing is sent anywhere. Another computer starts fresh.</li>' +
      '<li><b>School records</b> (master list, attendance, grades) are a light stand-in for the school\'s own system, to show where eServices connect.</li>' +
      '<li><b>Not included yet:</b> real logins and passwords, real SMS, file storage, LIS connection, the school\'s actual subject loads and calendar.</li></ul></div></div>' +
      '<div class="col-side"><div class="card actions-card"><h3>Demo data</h3><p class="hint">Created ' + u.fmtDate(db.seededOn) + ' · ' + u.plural(db.learners.length, 'learner') + ', ' +
      u.plural(db.enrollments.length, 'pre-registration') + ', ' + u.plural(db.requests.length, 'request') + ', ' + u.plural(db.cases.length, 'case') + '.</p>' +
      '<button class="btn danger block" id="stReset">Reset sample data</button><p class="hint">Puts everything back to the starting sample, dated from today. Use it before each demo.</p></div></div></div>';
    u.$('#stReset', el).onclick = function () { App.askReset(); };
  };

  V.restrictedHtml = function (title, why) {
    return '<div class="restricted"><div class="lock" aria-hidden="true"></div><h1>' + esc(title) + '</h1><p>' + why + '</p>' +
      '<p><a class="btn" href="#' + App.ROLES[S.session.role].home + '">Go to my ' + (S.session.role === 'public' ? 'home page' : 'dashboard') + '</a></p></div>';
  };
})(window.App);
