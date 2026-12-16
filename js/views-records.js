/* School records: a light STAND-IN for the school's own records system (master list, attendance, grades).
   It exists to show where the eServices plug in; the real records system stays the school's. */
(function (App) {
  'use strict';
  var u = App.u, C = App.config, S = App.store, K = App.calc, Cur = App.curriculum, esc = u.esc;
  var V = App.views = App.views || {};

  /* shared bits */
  V.timeline = function (items) {
    return '<ol class="timeline">' + items.slice().reverse().map(function (x) {
      return '<li><span class="when">' + u.fmtStamp(x.at) + '</span><b>' + esc(x.title) + '</b><span class="by">' + esc(x.by) + '</span>' + (x.note ? '<p>' + esc(x.note) + '</p>' : '') + '</li>';
    }).join('') + '</ol>';
  };
  V.bindRows = function (el) {
    u.$$('tr[data-href]', el).forEach(function (tr) {
      tr.tabIndex = 0;
      tr.onclick = function () { u.go(tr.getAttribute('data-href')); };
      tr.onkeydown = function (e) { if (e.key === 'Enter') u.go(tr.getAttribute('data-href')); };
    });
  };
  V.standin = function () { return '<p class="standin">Stand-in for the school\'s own records system · shown only to demonstrate where eServices connect</p>'; };

  /* ---------- master list ---------- */
  V._ml = { sec: C.sections[0].id, q: '' };
  V.masterlist = function (el) {
    var role = S.session.role, adviser = role === 'adviser';
    var sec = adviser ? S.session.sectionId : V._ml.sec;
    var opts = C.sections.map(function (s) { return [s.id, s.name]; }).concat([['incoming', 'Incoming Grade 11 · ' + C.syLabel(C.nextSy)], ['alumni', 'Graduates']]);
    function rows() {
      var list = sec === 'incoming' ? S.db.learners.filter(function (l) { return l.status === 'Pre-registered'; }) :
        sec === 'alumni' ? S.db.learners.filter(function (l) { return l.status === 'Graduated'; }) : S.sectionLearners(sec);
      list = list.slice().sort(S.byName);
      var q = V._ml.q.toLowerCase();
      if (q) list = list.filter(function (l) { return (l.lrn + ' ' + l.first + ' ' + l.last + ' ' + l.middle).toLowerCase().indexOf(q) >= 0; });
      return list;
    }
    var title = adviser ? 'Master list · ' + S.section(sec).name : 'Master list';
    el.innerHTML = V.standin() + u.head(title, C.syLabel(sec === 'incoming' ? C.nextSy : C.sy) + ' · boys first, then girls, as on SF1', role === 'registrar' ? '<button class="btn" id="mlDl">Download CSV</button>' : '') +
      '<div class="toolbar">' + (adviser ? '' : '<div class="field inline"><label for="mlSec">Section</label><select id="mlSec">' + u.options(opts, sec) + '</select></div>') +
      '<div class="field inline grow"><label for="mlQ">Search</label><input id="mlQ" placeholder="Name or LRN" value="' + esc(V._ml.q) + '"></div></div>' +
      '<div class="card flush scroll-x" id="mlTable"></div>';
    function draw() {
      var list = rows(), m = list.filter(function (l) { return l.sex === 'M'; }).length;
      u.$('#mlTable', el).innerHTML = '<table class="table click"><thead><tr><th>#</th><th>LRN</th><th>Name</th><th>Sex</th><th>Birthdate</th><th>Barangay</th><th>Parent / guardian</th><th>Contact</th><th>Remarks</th></tr></thead><tbody>' +
        (list.map(function (l, i) {
          return '<tr data-href="/learner/' + esc(l.lrn) + '"><td class="muted">' + (i + 1) + '</td><td class="mono">' + esc(l.lrn) + '</td><td><b>' + esc(u.fullName(l)) + '</b></td><td>' + l.sex + '</td>' +
            '<td>' + u.fmtDate(l.birth) + ' <span class="muted">(' + u.age(l.birth) + ')</span></td><td>' + esc(l.brgy) + '</td><td>' + esc(l.guardian.name) + ' <span class="muted">· ' + esc(l.guardian.rel) + '</span></td>' +
            '<td class="mono">' + esc(l.guardian.phone) + '</td><td>' + (l.via === 'eservices' ? u.stamp('via eServices') + ' <span class="muted">' + u.fmtDate(l.enrolledOn) + '</span>' : l.status === 'Graduated' ? 'Class of ' + l.gradYear + ' · ' + esc(l.program) : '') + '</td></tr>';
        }).join('') || '<tr><td colspan="9" class="empty">No learners.</td></tr>') + '</tbody><tfoot><tr><td colspan="9">Male <b>' + m + '</b> · Female <b>' + (list.length - m) + '</b> · Total <b>' + list.length + '</b></td></tr></tfoot></table>';
      V.bindRows(el);
      return list;
    }
    draw();
    var s = u.$('#mlSec', el);
    if (s) s.onchange = function () { V._ml.sec = s.value; V.masterlist(el); };
    u.$('#mlQ', el).oninput = function () { V._ml.q = this.value; draw(); };
    var dl = u.$('#mlDl', el);
    if (dl) dl.onclick = function () {
      var list = rows();
      u.download('master-list-' + sec + '.csv', u.csv([['LRN', 'Last name', 'First name', 'Middle name', 'Ext', 'Sex', 'Birthdate', 'Street', 'Barangay', 'Guardian', 'Relationship', 'Contact', 'Source']].concat(
        list.map(function (l) { return [l.lrn, l.last, l.first, l.middle, l.ext, l.sex, l.birth, l.street, l.brgy, l.guardian.name, l.guardian.rel, l.guardian.phone, l.via]; }))));
    };
  };

  /* ---------- one learner ---------- */
  V.learner = function (el, p) {
    var l = S.learner(p.lrn), role = S.session.role;
    if (!l) { el.innerHTML = '<div class="card">No learner with that LRN.</div>'; return; }
    if (role === 'adviser' && l.sectionId !== S.session.sectionId) {
      el.innerHTML = V.restrictedHtml('This learner is not in your advisory class.', 'Advisers see only their own section. Switch the section in the top bar if you handle another class.');
      return;
    }
    var sec = S.section(l.sectionId), seeGrades = role === 'adviser' || role === 'registrar';
    var h = V.standin() + u.head(u.fullName(l), '<span class="mono">' + esc(l.lrn) + '</span> · ' + (sec ? esc(sec.name) : esc(l.status)) + ' · ' + esc(l.program) +
      (l.via === 'eservices' ? ' · ' + u.stamp('via eServices') : ''), '<a class="btn" href="#/masterlist">&larr; Master list</a>');
    h += '<div class="cols"><div class="col-main"><div class="card"><h3>Learner information</h3><dl class="kv">' +
      [['Sex', l.sex === 'M' ? 'Male' : 'Female'], ['Birthdate', u.fmtDate(l.birth) + ' (age ' + u.age(l.birth) + ')'], ['Address', l.street + ', Brgy. ' + l.brgy + ', ' + C.town],
        ['Parent / guardian', l.guardian.name + ' (' + l.guardian.rel + ')'], ['Contact', l.guardian.phone], ['Curriculum', Cur.curriculumLabel(l.curriculum)],
        ['Previous school', l.lastSchool || '—'], ['In the records since', u.fmtDate(l.enrolledOn)]]
      .map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>';
    if (l.via === 'eservices') {
      var e = S.db.enrollments.filter(function (x) { return x.code === l.enrollCode; })[0];
      h += '<div class="note ok">Came in through eServices: pre-registration <span class="mono">' + esc(l.enrollCode) + '</span>' +
        (e && role === 'registrar' ? ' · <a href="#/enrollments/' + esc(e.id) + '">open it</a>' : '') + '. Nothing was typed twice.</div>';
    }
    h += '</div>';
    if (l.status === 'Enrolled') {
      var months = ['2026-11', '2026-12'];
      h += '<div class="card"><h3>Attendance</h3><table class="table compact"><thead><tr><th>Month</th><th>School days</th><th>Present</th><th>Late</th><th>Absent</th></tr></thead><tbody>' +
        months.map(function (m) { var a = K.attMonth(l, m); return '<tr><td>' + u.monthLabel(m) + '</td><td>' + a.days + '</td><td>' + (a.P + a.L) + '</td><td>' + a.L + '</td><td>' + (a.A >= 3 ? '<span class="tag bad">' + a.A + '</span>' : a.A) + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    }
    if (seeGrades) {
      var cur = S.blocks(l.lrn).filter(function (b) { return b.sy === l.sy; });
      cur.forEach(function (b) {
        var ql = Cur.quarterLabels(b.sem), open = Cur.openIndex(b);
        h += '<div class="card"><h3>Grades · ' + esc(Cur.semLabel(b.sem)) + '</h3><table class="table compact"><thead><tr><th>Subject</th>' + ql.map(function (q, i) { return '<th' + (i === open ? ' class="now"' : '') + '>' + q + '</th>'; }).join('') + '<th>Final</th></tr></thead><tbody>' +
          b.subjects.map(function (s) {
            var f = K.final(s.q);
            return '<tr><td>' + esc(s.name) + '</td>' + s.q.map(function (x) { return '<td>' + (x == null ? '<span class="muted">—</span>' : x < 75 ? '<span class="tag bad">' + x + '</span>' : x) + '</td>'; }).join('') + '<td><b>' + (f == null ? '' : f) + '</b></td></tr>';
          }).join('') + '</tbody></table></div>';
      });
    } else {
      h += '<div class="card note">Grades are not shown to the ' + esc(App.ROLES[role].label) + ' role.</div>';
    }
    h += '</div><div class="col-side"><div class="card actions-card"><h3>Records</h3>' +
      (seeGrades ? '<a class="btn block" href="#/print/sf9/' + esc(l.lrn) + '">Report card (SF9)</a>' : '') +
      (role === 'registrar' ? '<a class="btn block" href="#/print/sf10/' + esc(l.lrn) + '">Permanent record (SF10 / Form 137)</a>' : '') +
      (!seeGrades && role !== 'registrar' ? '<p class="hint">Printable records are for the adviser and the registrar.</p>' : '') + '</div></div></div>';
    el.innerHTML = h;
  };

  /* ---------- attendance (adviser) ---------- */
  V._att = { date: null };
  V.attendance = function (el) {
    var sec = S.section(S.session.sectionId), today = u.today();
    var dates = Object.keys(S.db.att).sort();
    if (u.isSchoolDay(today) && dates.indexOf(today) < 0) dates.push(today);
    var date = V._att.date && dates.indexOf(V._att.date) >= 0 ? V._att.date : dates[dates.length - 1];
    var learners = S.sectionLearners(sec.id).filter(function (l) { return l.enrolledOn <= date; });
    var saved = (S.db.att[date] || {})[sec.id] || {};
    var sheet = {};
    learners.forEach(function (l) { sheet[l.lrn] = saved[l.lrn] || ''; });
    var taken = Object.keys(saved).length > 0;
    el.innerHTML = V.standin() + u.head('Attendance · ' + sec.name, 'Daily attendance, as on SF2. P = present, L = late, A = absent.') +
      '<div class="toolbar"><div class="field inline"><label for="atD">Date</label><select id="atD">' +
      u.options(dates.slice().reverse().map(function (d) { return [d, u.fmtDay(d) + (d === today ? ' (today)' : '') + ((S.db.att[d] || {})[sec.id] && Object.keys(S.db.att[d][sec.id]).length ? '' : ' · not taken')]; }), date) + '</select></div>' +
      '<button type="button" class="btn" id="atAll">Mark all present</button><button type="button" class="btn primary" id="atSave">Save attendance</button>' +
      '<span class="muted" id="atState">' + (taken ? 'Saved' : 'Not taken yet') + '</span></div>' +
      '<div class="card flush"><table class="table att-grid"><thead><tr><th>#</th><th>Name</th><th>Status</th></tr></thead><tbody>' +
      learners.map(function (l, i) {
        return '<tr><td class="muted">' + (i + 1) + '</td><td>' + esc(u.fullName(l)) + (l.via === 'eservices' ? ' ' + u.stamp('via eServices') : '') + '</td><td><div class="seg" data-lrn="' + esc(l.lrn) + '">' +
          ['P', 'L', 'A'].map(function (s) { return '<button type="button" class="seg-' + s + (sheet[l.lrn] === s ? ' on' : '') + '" data-s="' + s + '" aria-pressed="' + (sheet[l.lrn] === s) + '">' + s + '</button>'; }).join('') + '</div></td></tr>';
      }).join('') + '</tbody></table></div><div class="card" id="atSum"></div>';
    function setState(t) { u.$('#atState', el).textContent = t; }
    u.$$('.seg', el).forEach(function (g) {
      u.$$('button', g).forEach(function (b) {
        b.onclick = function () {
          sheet[g.getAttribute('data-lrn')] = b.getAttribute('data-s');
          u.$$('button', g).forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
          setState('Unsaved changes');
        };
      });
    });
    u.$('#atD', el).onchange = function () { V._att.date = this.value; V.attendance(el); };
    u.$('#atAll', el).onclick = function () {
      Object.keys(sheet).forEach(function (k) { if (!sheet[k]) sheet[k] = 'P'; });
      u.$$('.seg', el).forEach(function (g) { var v = sheet[g.getAttribute('data-lrn')]; u.$$('button', g).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-s') === v); }); });
      setState('Unsaved changes');
    };
    u.$('#atSave', el).onclick = function () {
      var missing = Object.keys(sheet).filter(function (k) { return !sheet[k]; }).length;
      if (missing) { u.toast(u.plural(missing, 'learner') + ' still without a mark.', 'bad'); return; }
      S.db.att[date] = S.db.att[date] || {};
      S.db.att[date][sec.id] = JSON.parse(JSON.stringify(sheet));
      S.audit('Records', 'Saved attendance for ' + u.fmtDate(date), sec.name);
      S.save();
      V._att.date = date;
      u.toast('Attendance saved for ' + u.fmtDay(date) + '.', 'ok');
      V.attendance(el);
    };
    // month summary
    var ym = date.slice(0, 7);
    var all = S.sectionLearners(sec.id);
    u.$('#atSum', el).innerHTML = '<h3>' + u.monthLabel(ym) + ' summary</h3><table class="table compact"><thead><tr><th>Name</th><th>Days</th><th>Present</th><th>Late</th><th>Absent</th></tr></thead><tbody>' +
      all.map(function (l) {
        var a = K.attMonth(l, ym);
        return '<tr' + (a.A >= 3 ? ' class="row-bad"' : '') + '><td>' + esc(u.fullName(l)) + '</td><td>' + a.days + '</td><td>' + (a.P + a.L) + '</td><td>' + a.L + '</td><td>' + (a.A >= 3 ? '<b>' + a.A + '</b> <span class="tag bad">3+ absences</span>' : a.A) + '</td></tr>';
      }).join('') + '</tbody></table>';
  };

  /* ---------- grades (adviser) ---------- */
  V._gr = { code: null };
  V.grades = function (el) {
    var sec = S.section(S.session.sectionId), learners = S.sectionLearners(sec.id);
    var first = learners.map(function (l) { return S.currentBlock(l.lrn); }).filter(Boolean)[0];
    if (!first) { el.innerHTML = '<div class="card">No grading sheet for this section yet.</div>'; return; }
    var subs = first.subjects, code = V._gr.code && subs.some(function (s) { return s.code === V._gr.code; }) ? V._gr.code : subs[0].code;
    var ql = Cur.quarterLabels(first.sem), open = Cur.openIndex(first);
    el.innerHTML = V.standin() + u.head('Grades · ' + sec.name, esc(Cur.curriculumLabel(first.curriculum)) + ' · ' + esc(Cur.semLabel(first.sem)) + ' · now encoding <b>Q' + C.currentQuarter + '</b>') +
      '<div class="toolbar"><div class="field inline grow"><label for="grS">Subject</label><select id="grS">' + u.options(subs.map(function (s) { return [s.code, s.name]; }), code) + '</select></div>' +
      '<button type="button" class="btn primary" id="grSave">Save Q' + C.currentQuarter + ' grades</button><span class="muted" id="grState"></span></div>' +
      '<div class="card flush"><table class="table grades"><thead><tr><th>#</th><th>Name</th>' + ql.map(function (q, i) { return '<th' + (i === open ? ' class="now"' : '') + '>' + q + (i < open ? ' <span class="muted">(locked)</span>' : '') + '</th>'; }).join('') + '<th>Final</th></tr></thead><tbody>' +
      learners.map(function (l, n) {
        var b = S.currentBlock(l.lrn), s = b && b.subjects.filter(function (x) { return x.code === code; })[0];
        if (!s) return '';
        return '<tr data-lrn="' + esc(l.lrn) + '"><td class="muted">' + (n + 1) + '</td><td>' + esc(u.fullName(l)) + '</td>' + s.q.map(function (x, i) {
          if (i === open) return '<td><input class="gin mono" type="number" min="60" max="100" step="1" value="' + (x == null ? '' : x) + '" aria-label="' + esc(ql[i] + ' grade for ' + u.fullName(l)) + '"></td>';
          return '<td>' + (x == null ? '<span class="muted">—</span>' : x) + '</td>';
        }).join('') + '<td class="fin"><b>' + (K.final(s.q) == null ? '' : K.final(s.q)) + '</b></td></tr>';
      }).join('') + '</tbody></table></div><p class="hint">Grades from 60 to 100. Final grade appears when every quarter has a grade. Below 75 is flagged.</p>';
    u.$('#grS', el).onchange = function () { V._gr.code = this.value; V.grades(el); };
    u.$$('.gin', el).forEach(function (i) {
      i.oninput = function () { i.classList.toggle('invalid', i.value !== '' && (+i.value < 60 || +i.value > 100 || Math.round(+i.value) !== +i.value)); u.$('#grState', el).textContent = 'Unsaved changes'; };
    });
    u.$('#grSave', el).onclick = function () {
      var bad = u.$$('.gin', el).filter(function (i) { return i.classList.contains('invalid'); });
      if (bad.length) { u.toast('Fix the grades marked in red (60 to 100, whole numbers).', 'bad'); bad[0].focus(); return; }
      var n = 0;
      u.$$('tr[data-lrn]', el).forEach(function (tr) {
        var b = S.currentBlock(tr.getAttribute('data-lrn')), s = b.subjects.filter(function (x) { return x.code === code; })[0], v = u.$('.gin', tr).value;
        var nv = v === '' ? null : +v;
        if (s.q[open] !== nv) { s.q[open] = nv; n++; }
      });
      var subj = subs.filter(function (s) { return s.code === code; })[0].name;
      S.audit('Records', 'Saved Q' + C.currentQuarter + ' grades: ' + subj, sec.name);
      S.save();
      V._gr.code = code;
      u.toast('Saved ' + u.plural(n, 'grade') + ' for ' + subj + '.', 'ok');
      V.grades(el);
    };
  };
})(window.App);
