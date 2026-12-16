/* Printable documents. Every one carries a PROTOTYPE / NOT VALID watermark (see app.css). */
(function (App) {
  'use strict';
  var u = App.u, C = App.config, S = App.store, K = App.calc, Cur = App.curriculum, esc = u.esc;
  var V = App.views = App.views || {};
  var P = App.print = {};

  P.page = function (el, bodyHtml, note) {
    el.innerHTML = '<div class="print-bar no-print"><button type="button" class="btn" id="pBack">&larr; Back</button>' +
      '<button type="button" class="btn primary" id="pPrint">Print</button><span class="hint">' + esc(note || 'Prints with a "PROTOTYPE · NOT VALID" watermark.') + '</span></div>' +
      '<article class="doc">' + bodyHtml + '</article>';
    u.$('#pBack', el).onclick = function () { if (history.length > 1) history.back(); else u.go('/'); };
    u.$('#pPrint', el).onclick = function () { window.print(); };
  };
  P.letterhead = function (title, subtitle) {
    return '<header class="doc-head"><p>Republic of the Philippines</p><p><b>Department of Education</b></p><p>' + esc(C.region) + '</p>' +
      '<p>' + esc(C.division) + '</p><p class="school">' + esc(C.school.toUpperCase()) + '</p><p class="small">' + esc(C.address) + '</p></header>' +
      '<h2 class="doc-title">' + esc(title) + '</h2>' + (subtitle ? '<p class="doc-sub">' + esc(subtitle) + '</p>' : '');
  };

  function sectionName(l) { var s = S.section(l.sectionId); return s ? s.name : (l.status === 'Graduated' ? 'Graduated ' + l.gradYear : 'For sectioning'); }
  function infoGrid(l, extra) {
    var rows = [['Name', u.fullName(l)], ['LRN', '<span class="mono">' + esc(l.lrn) + '</span>'], ['Sex', l.sex === 'M' ? 'Male' : 'Female'],
      ['Age', u.age(l.birth)], ['Grade level', 'Grade ' + l.grade], ['Section', esc(sectionName(l))],
      [l.grade === 11 && l.curriculum === 'sshs' ? 'Track' : 'Track / strand', esc(l.program)], ['School year', C.syLabel(l.sy)]].concat(extra || []);
    return '<dl class="doc-info">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + (r[0] === 'Name' ? esc(r[1]) : r[1]) + '</dd></div>'; }).join('') + '</dl>';
  }
  function blockTable(b, withRemarks) {
    var ql = Cur.quarterLabels(b.sem), ga = K.genAve(b);
    var h = '<table class="doc-table"><thead><tr><th class="left">Subject</th>' + ql.map(function (q) { return '<th>' + q + '</th>'; }).join('') +
      '<th>Final</th>' + (withRemarks ? '<th>Remarks</th>' : '') + '</tr></thead><tbody>';
    b.subjects.forEach(function (s) {
      var f = K.final(s.q);
      h += '<tr><td class="left">' + esc(s.name) + '</td>' + s.q.map(function (x) { return '<td>' + (x == null ? '' : x) + '</td>'; }).join('') +
        '<td><b>' + (f == null ? '' : f) + '</b></td>' + (withRemarks ? '<td>' + (f == null ? '' : f >= 75 ? 'Passed' : 'Failed') + '</td>' : '') + '</tr>';
    });
    h += '<tr class="total"><td class="left" colspan="' + (ql.length + 1) + '">General average</td><td><b>' + (ga == null ? '—' : ga) + '</b></td>' +
      (withRemarks ? '<td>' + (ga == null ? 'In progress' : ga >= 75 ? 'Passed' : 'Failed') + '</td>' : '') + '</tr></tbody></table>';
    return h;
  }

  /* SF9-like report card */
  P.sf9 = function (el, lrn) {
    var l = S.learner(lrn);
    if (!l) { el.innerHTML = '<div class="card">No learner with LRN ' + esc(lrn) + '.</div>'; return; }
    var blocks = S.blocks(lrn).filter(function (b) { return b.sy === l.sy; });
    var body = P.letterhead('Report Card', 'SF9-like layout for the prototype · not the official DepEd form') + infoGrid(l);
    blocks.forEach(function (b) {
      body += '<h3 class="doc-h3">' + esc(Cur.semLabel(b.sem)) + ' · ' + esc(Cur.curriculumLabel(b.curriculum)) + '</h3>' + blockTable(b, true);
    });
    // attendance by month
    var months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03'];
    var rows = months.map(function (m) { var a = K.attMonth(l, m); return { m: m, a: a }; });
    body += '<h3 class="doc-h3">Attendance</h3><table class="doc-table att"><thead><tr><th class="left"></th>' +
      rows.map(function (r) { return '<th>' + u.monthLabel(r.m).slice(0, 3) + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>';
    var tot = { d: 0, p: 0, a: 0 };
    rows.forEach(function (r) { tot.d += r.a.days; tot.p += r.a.P + r.a.L; tot.a += r.a.A; });
    body += '<tr><td class="left">School days</td>' + rows.map(function (r) { return '<td>' + (r.a.days || '') + '</td>'; }).join('') + '<td>' + tot.d + '</td></tr>';
    body += '<tr><td class="left">Days present</td>' + rows.map(function (r) { return '<td>' + (r.a.days ? r.a.P + r.a.L : '') + '</td>'; }).join('') + '<td>' + tot.p + '</td></tr>';
    body += '<tr><td class="left">Days absent</td>' + rows.map(function (r) { return '<td>' + (r.a.days ? r.a.A : '') + '</td>'; }).join('') + '<td>' + tot.a + '</td></tr></tbody></table>';
    var sec = S.section(l.sectionId);
    body += '<div class="signs"><div><span>' + esc(sec ? sec.adviser : 'Class Adviser') + '</span>Class Adviser</div><div><span>' + esc(C.staff.head) + '</span>School Head</div></div>';
    P.page(el, body);
  };

  /* SF10-like permanent record */
  P.sf10 = function (el, lrn) {
    var l = S.learner(lrn);
    if (!l) { el.innerHTML = '<div class="card">No learner with LRN ' + esc(lrn) + '.</div>'; return; }
    var body = P.letterhead("Learner's Permanent Academic Record", 'SF10-like layout (Form 137) for the prototype · not the official DepEd form') +
      infoGrid(l, [['Birthdate', u.fmtDate(l.birth)], ['Address', esc(l.street + ', Brgy. ' + l.brgy + ', ' + C.town)]]);
    var blocks = S.blocks(lrn).slice().sort(function (a, b) { return (a.sy + a.sem) < (b.sy + b.sem) ? -1 : 1; });
    blocks.forEach(function (b) {
      body += '<h3 class="doc-h3">Grade ' + b.grade + ' · ' + C.syLabel(b.sy) + ' · ' + esc(Cur.semLabel(b.sem)) + '</h3>' +
        '<p class="doc-meta">School: ' + esc(C.school) + ' · ' + esc(C.programLabel(b.grade, b.program)) + ' · ' + esc(Cur.curriculumLabel(b.curriculum)) + '</p>' + blockTable(b, true);
    });
    if (l.status === 'Graduated') body += '<p class="doc-meta"><b>Completed the Senior High School program, ' + esc(C.syLabel(l.sy)) + '.</b></p>';
    body += '<div class="signs"><div><span>' + esc(C.staff.registrar) + '</span>Prepared by</div><div><span>' + esc(C.staff.head) + '</span>School Head</div></div>';
    P.page(el, body);
  };

  /* Certificates, pre-filled from the records */
  P.certificate = function (el, r) {
    var l = S.learner(r.lrn);
    if (!l) { el.innerHTML = '<div class="card">This request is not linked to a learner record yet. Link it on the request page first.</div>'; return; }
    var who = '<b>' + esc(u.upperName(l)) + '</b> (LRN <span class="mono">' + esc(l.lrn) + '</span>)';
    var text, title = C.docs[r.doc].name;
    if (r.doc === 'COE') {
      text = 'This is to certify that ' + who + ' is officially enrolled in this school as a <b>Grade ' + l.grade + '</b> learner under the <b>' +
        esc(C.programLabel(l.grade, l.program)) + '</b>, section ' + esc(sectionName(l)) + ', for ' + esc(C.syLabel(C.sy)) + '.';
    } else if (r.doc === 'GMC') {
      text = 'This is to certify that ' + who + ', ' + (l.status === 'Graduated' ? 'a graduate of this school (' + esc(C.syLabel(l.sy)) + ')' :
        'a Grade ' + l.grade + ' learner of this school') + ', is of good moral character based on the records of this school.';
    } else if (r.doc === 'COC') {
      text = 'This is to certify that ' + who + ' has satisfactorily completed the Senior High School program under the <b>' +
        esc(C.programLabel(12, l.program)) + '</b> in this school for ' + esc(C.syLabel(l.sy)) + '.';
    } else if (r.doc === 'SF9') { P.sf9(el, l.lrn); return; }
    else { P.sf10(el, l.lrn); return; }
    var body = P.letterhead(title.toUpperCase()) +
      '<p class="cert-text">' + text + '</p><p class="cert-text">This certification is issued upon the request of ' + esc(r.requester) +
      ' for <b>' + esc(r.purpose || 'whatever legal purpose it may serve') + '</b>.</p>' +
      '<p class="cert-text">Issued on ' + u.fmtLong(u.today()) + ' at ' + esc(C.school) + ', ' + esc(C.place) + '.</p>' +
      '<div class="signs one"><div><span>' + esc(C.staff.head) + '</span>School Head</div></div>' +
      '<p class="doc-meta">Request ' + esc(r.code) + ' · Not valid without the school seal.</p>';
    P.page(el, body);
  };

  /* Tracking slip for anything sent through eServices */
  V.printSlip = function (el, p) {
    var f = S.findCode(p.code);
    if (!f) { el.innerHTML = '<div class="card">No record with code ' + esc(p.code) + '.</div>'; return; }
    var x = f.item, rows;
    if (f.kind === 'enr') rows = [['For', 'Enrollment pre-registration'], ['Learner', u.fullName(x)], ['Grade / program', 'Grade ' + x.grade + ' · ' + x.program], ['School year', C.syLabel(x.sy)], ['Sent', u.fmtStamp(x.submittedAt)]];
    else if (f.kind === 'doc') rows = [['For', C.docs[x.doc].name], ['Requested by', x.requester], ['Sent', u.fmtStamp(x.submittedAt)], ['Expected on or before', u.fmtDay(K.due(x))]];
    else rows = [['For', 'Report of a concern'], ['Sent', u.fmtStamp(x.createdAt)], ['Who can read it', 'Guidance office and Child Protection Committee only']];
    var body = '<div class="slip print-slip"><p class="slip-school">' + esc(C.school) + ' · eServices</p><p class="slip-label">Tracking code</p>' +
      '<p class="slip-code">' + esc(x.code) + '</p><dl>' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') +
      '</dl><p class="slip-foot">Check the status any time under "Track a code". Keep this slip.</p></div>';
    P.page(el, body, 'Prints a small slip with the tracking code.');
  };
})(window.App);
