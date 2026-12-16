/* eServices 3: confidential case reporting and the Guidance / CPC case files.
   Only the guidance role can open a case (see the route guard in app.js). */
(function (App) {
  'use strict';
  var u = App.u, C = App.config, S = App.store, K = App.calc, esc = u.esc;
  var V = App.views = App.views || {};

  var ROLES = ['I was the one affected', 'I saw it happen', 'Parent or guardian', 'Teacher or staff'];
  var ROLE_SHORT = { 'I was the one affected': 'Learner (affected)', 'I saw it happen': 'Learner (saw it happen)', 'Parent or guardian': 'Parent or guardian', 'Teacher or staff': 'Teacher or staff' };
  var INTERVENTIONS = ['Counseling', 'Parent/guardian conference', 'Advisory class session', 'Safety plan', 'Follow-up with the adviser'];
  var REFERRALS = ['SDO Child Protection focal person', 'CSWDO / DSWD social worker', 'PNP Women and Children Protection Desk', 'Barangay VAW Desk', 'Health or mental health professional'];
  var FLOW = ['New', 'Intake', 'Assessment', 'Intervention', 'Referred', 'Closed'];

  /* ---------- public form ---------- */
  V.reportForm = function (el) {
    var staff = S.session.role !== 'public';
    el.innerHTML = u.head('Report a concern', 'Only the guidance office and the school\'s Child Protection Committee can read this. You can leave your name out.') +
      '<div class="note danger-note"><b>Is someone in danger right now?</b> Tell the nearest teacher or guard, or call 911. This form is not for emergencies.</div>' +
      '<form class="card form" id="cf" novalidate>' +
      '<fieldset><legend>1 · Who are you?</legend><div class="choices">' +
      ROLES.map(function (k) { return '<label class="choice"><input type="radio" name="role" value="' + esc(k) + '"' + ((staff ? k === ROLES[3] : k === ROLES[0]) ? ' checked' : '') + '> ' + esc(k) + '</label>'; }).join('') + '</div></fieldset>' +
      '<fieldset><legend>2 · What happened?</legend><div class="grid3">' +
      '<div class="field"><label for="c-cat">Kind of concern *</label><select id="c-cat" name="category">' + u.options(C.caseCats) + '</select></div>' +
      '<div class="field"><label for="c-when">When? *</label><input id="c-when" name="when" type="date" max="' + u.today() + '" value="' + u.today() + '"></div>' +
      '<div class="field"><label for="c-where">Where?</label><select id="c-where" name="where">' + u.options(C.places) + '</select></div>' +
      '<div class="field span3"><label for="c-what">Tell us what happened *</label><textarea id="c-what" name="what" rows="5" placeholder="What happened, how often, and how it affects you or the person involved."></textarea></div>' +
      '<div class="field span3"><label for="c-who">People involved (if you know)</label><input id="c-who" name="involved" placeholder="Names, section, or a description"></div></div></fieldset>' +
      '<fieldset><legend>3 · Your name</legend><label class="check big"><input type="checkbox" name="anonymous" id="c-anon"' + (staff ? '' : ' checked') + '> Report anonymously</label>' +
      '<div class="grid2" id="nameBox"><div class="field"><label for="c-name">Your name *</label><input id="c-name" name="name" value="' + (staff ? esc(S.actor()) : '') + '"></div>' +
      '<div class="field"><label for="c-contact">How can the counselor reach you? *</label><input id="c-contact" name="contact" placeholder="Mobile number, section, or email"></div></div>' +
      '<p class="hint" id="anonHint"></p></fieldset>' +
      '<div class="form-error" id="cerr" role="alert"></div><div class="btn-row"><button class="btn primary big">Send report</button></div></form>';
    var form = u.$('#cf', el);
    function sync() {
      var anon = u.$('#c-anon', el).checked;
      u.$('#nameBox', el).hidden = anon;
      u.$('#anonHint', el).textContent = anon ? 'Nobody will know who sent this, including the counselor. You get a code to check that it was acted on.' :
        'Adding your name lets the counselor follow up with you. It is still seen only by the guidance office and the CPC.';
    }
    u.$('#c-anon', el).onchange = sync;
    sync();
    form.onsubmit = function (e) {
      e.preventDefault();
      var d = u.formData(form), msg = [];
      if (!d.what || d.what.length < 15) msg.push('Please describe what happened (at least a sentence).');
      if (!d.when) msg.push('When did it happen?');
      if (!d.anonymous && (!d.name || !d.contact)) msg.push('Add your name and how to reach you, or tick "Report anonymously".');
      if (msg.length) { u.$('#cerr', el).innerHTML = msg.map(esc).join('<br>'); return; }
      var c = {
        id: S.newId('C'), code: S.newCode('RPT'), category: d.category, anonymous: !!d.anonymous, reporterRole: ROLE_SHORT[d.role],
        reporter: d.anonymous ? null : { name: d.name, contact: d.contact }, what: d.what, when: d.when, where: d.where, involvedText: d.involved,
        links: [], status: 'New', assignedTo: '', createdAt: u.nowStamp(), actions: []
      };
      c.actions.push({ at: c.createdAt, by: d.anonymous ? 'Anonymous (online)' : ROLE_SHORT[d.role] + ' (online)', type: 'Report received', note: '' });
      S.db.cases.unshift(c);
      S.audit('Cases', 'Report received', c.code); // the audit log never holds case content
      S.save();
      V.sentSlip(el, c.code, 'Report sent', 'Thank you for speaking up. The guidance office will look into it. Use this code to see that your report was acted on.');
    };
  };

  /* ---------- guidance: list ---------- */
  var TABS = [['New', 'Needs intake'], ['open', 'Open'], ['Closed', 'Closed'], ['all', 'All']];
  V._caseTab = 'open';
  function inTab(c, t) {
    if (t === 'all') return true;
    if (t === 'open') return c.status !== 'Closed';
    return c.status === t;
  }
  V.cases = function (el) {
    var t = V._caseTab, list = S.db.cases.filter(function (c) { return inTab(c, t); });
    el.innerHTML = u.head('Cases', 'Confidential. Only the guidance office and the Child Protection Committee see this page (DepEd Order No. 40, s. 2012; RA 10173).',
      '<a class="btn" href="#/casereport">Summary report</a>') +
      '<div class="tabs">' + TABS.map(function (x) {
        var n = S.db.cases.filter(function (c) { return inTab(c, x[0]); }).length;
        return '<button type="button" class="tab' + (x[0] === t ? ' on' : '') + (x[0] === 'New' && n ? ' alarm' : '') + '" data-t="' + x[0] + '">' + x[1] + ' <span class="count">' + n + '</span></button>';
      }).join('') + '</div>' +
      '<div class="card flush"><table class="table click"><thead><tr><th>Code</th><th>Received</th><th>Concern</th><th>Reported by</th><th>Assigned to</th><th>Working days open</th><th>Status</th></tr></thead><tbody>' +
      (list.map(function (c) {
        return '<tr data-href="/cases/' + esc(c.id) + '"' + (c.status === 'New' ? ' class="row-bad"' : '') + '><td class="mono">' + esc(c.code) + '</td><td>' + u.fmtStamp(c.createdAt) + '</td>' +
          '<td>' + esc(c.category) + '</td><td>' + (c.anonymous ? u.stamp('Anonymous') : esc(c.reporterRole)) + '</td><td>' + esc(c.assignedTo || '—') + '</td>' +
          '<td>' + K.daysOpen(c) + '</td><td>' + u.stamp(c.status) + '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="empty">Nothing here.</td></tr>') + '</tbody></table></div>';
    u.$$('.tab', el).forEach(function (b) { b.onclick = function () { V._caseTab = b.getAttribute('data-t'); V.cases(el); }; });
    V.bindRows(el);
  };

  /* ---------- guidance: one case file ---------- */
  V.caseDetail = function (el, p) {
    var c = S.db.cases.filter(function (x) { return x.id === p.id; })[0];
    if (!c) { el.innerHTML = '<div class="card">Not found.</div>'; return; }
    function act(type, note, status) {
      c.actions.push({ at: u.nowStamp(), by: S.actor(), type: type, note: note || '' });
      if (status) c.status = status;
      S.audit('Cases', type, c.code);
      S.save();
      App.refreshNav();
      V.caseDetail(el, p);
    }
    var stepAt = { 'New': 0, 'Intake': 1, 'Assessment': 2, 'Intervention': 3, 'Referred': 3, 'Closed': 4 }[c.status];
    var h = '<div class="confidential no-print">Confidential case file · do not print or share outside the CPC</div>' +
      u.head(c.category, '<span class="mono">' + esc(c.code) + '</span> · received ' + u.fmtStamp(c.createdAt) + ' · ' + u.stamp(c.status), '<a class="btn" href="#/cases">&larr; All cases</a>') +
      V.stepper(['Received', 'Intake', 'Assessment', 'Intervention / referral', 'Closed'], stepAt) +
      '<div class="cols"><div class="col-main"><div class="card"><h3>Report</h3><blockquote class="report">' + esc(c.what) + '</blockquote><dl class="kv">' +
      [['When', u.fmtDay(c.when)], ['Where', c.where], ['People involved (as reported)', c.involvedText || '—'],
        ['Reported by', c.anonymous ? 'Anonymous' : (c.reporter.name + ' · ' + c.reporterRole)], ['Contact', c.anonymous ? '— (anonymous)' : c.reporter.contact]]
      .map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
      '<div class="card"><h3>Learners linked to this case</h3>' +
      (c.links.length ? '<ul class="links">' + c.links.map(function (k, i) {
        var l = S.learner(k.lrn);
        return '<li><span class="tag">' + esc(k.role) + '</span> ' + (l ? '<a href="#/learner/' + esc(l.lrn) + '">' + esc(u.fullName(l)) + '</a> · ' + esc((S.section(l.sectionId) || {}).name || l.status) : esc(k.lrn)) +
          (c.status !== 'Closed' ? ' <button type="button" class="link-btn" data-unlink="' + i + '">remove</button>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="hint">No learner linked yet.</p>') +
      (c.status !== 'Closed' ? '<button type="button" class="btn small" id="aLink">Link a learner…</button>' : '') + '</div>' +
      '<div class="card"><h3>Case log</h3>' + V.timeline(c.actions.map(function (x) { return { at: x.at, title: x.type, by: x.by, note: x.note }; })) + '</div></div>';

    h += '<div class="col-side"><div class="card actions-card"><h3>Next step</h3><dl class="kv tight"><div><dt>Assigned to</dt><dd>' + esc(c.assignedTo || '— not yet —') + '</dd></div>' +
      '<div><dt>Working days open</dt><dd>' + K.daysOpen(c) + '</dd></div></dl>';
    if (c.status === 'New') h += '<button class="btn primary block" id="aIntake">Record intake…</button>';
    if (c.status === 'Intake') h += '<button class="btn primary block" id="aAssess">Record assessment…</button>';
    if (c.status === 'Assessment' || c.status === 'Intervention' || c.status === 'Referred') {
      h += '<button class="btn primary block" id="aInter">Add intervention…</button><button class="btn block" id="aRefer">Refer…</button>';
    }
    if (c.status === 'Intervention' || c.status === 'Referred') h += '<button class="btn block" id="aClose">Close the case…</button>';
    if (c.status === 'Closed') h += '<div class="note ok"><b>Closed</b> ' + u.fmtStamp(c.closedAt) + '. ' + esc(c.outcome || '') + '</div><button class="btn block" id="aReopen">Reopen</button>';
    h += '<button class="btn block ghost" id="aNote">Add a note…</button></div>' +
      '<div class="card small-print"><h3>Who can see this</h3><p>Guidance office and CPC members only. Advisers, the registrar and the admin get "restricted" if they open this page. The audit log records the case code, never what is inside.</p></div></div></div>';
    el.innerHTML = h;

    function modalNote(title, extraHtml, label, onSave) {
      u.modal(title, (extraHtml || '') + '<div class="field"><label for="mNote">' + esc(label || 'Notes') + '</label><textarea id="mNote" rows="4"></textarea></div>', [
        { label: 'Cancel' },
        { label: 'Save', kind: 'primary', onClick: function (m) {
          var n = u.$('#mNote', m).value.trim();
          if (!n) { u.toast('Write a short note.', 'bad'); return false; }
          onSave(n, m);
        } }]);
    }
    var b;
    if ((b = u.$('#aIntake', el))) b.onclick = function () {
      modalNote('Record intake', '<div class="field"><label for="mWho">Assign to</label><select id="mWho">' + u.options([C.staff.guidance, C.staff.cpc]) + '</select></div>', 'Intake notes (who was talked to, immediate safety)', function (n, m) {
        c.assignedTo = u.$('#mWho', m).value; act('Intake recorded', n, 'Intake');
      });
    };
    if ((b = u.$('#aAssess', el))) b.onclick = function () { modalNote('Record assessment', '', 'Assessment (what kind of case, how serious)', function (n) { act('Assessment recorded', n, 'Assessment'); }); };
    if ((b = u.$('#aInter', el))) b.onclick = function () {
      modalNote('Add intervention', '<div class="field"><label for="mType">Intervention</label><select id="mType">' + u.options(INTERVENTIONS) + '</select></div>', 'What was done', function (n, m) {
        act('Intervention: ' + u.$('#mType', m).value, n, c.status === 'Referred' ? 'Referred' : 'Intervention');
      });
    };
    if ((b = u.$('#aRefer', el))) b.onclick = function () {
      modalNote('Refer the case', '<div class="field"><label for="mTo">Refer to</label><select id="mTo">' + u.options(REFERRALS) + '</select></div>', 'Referral details', function (n, m) {
        act('Referred to ' + u.$('#mTo', m).value, n, 'Referred');
      });
    };
    if ((b = u.$('#aClose', el))) b.onclick = function () {
      modalNote('Close the case', '', 'Outcome (what changed, follow-up done)', function (n) { c.closedAt = u.nowStamp(); c.outcome = n; act('Case closed', n, 'Closed'); });
    };
    if ((b = u.$('#aReopen', el))) b.onclick = function () { modalNote('Reopen the case', '', 'Why is it reopened?', function (n) { c.closedAt = null; c.outcome = ''; act('Case reopened', n, 'Assessment'); }); };
    if ((b = u.$('#aNote', el))) b.onclick = function () { modalNote('Add a note', '', 'Note', function (n) { act('Note', n); }); };
    u.$$('[data-unlink]', el).forEach(function (bt) {
      bt.onclick = function () { var k = c.links.splice(+bt.getAttribute('data-unlink'), 1)[0]; act('Unlinked learner', k.role); };
    });
    if ((b = u.$('#aLink', el))) b.onclick = function () {
      var mm = u.modal('Link a learner', '<div class="field"><label for="lkq">Search the master list</label><input id="lkq" placeholder="Name or LRN"></div>' +
        '<div class="field"><label for="lkr">Role in the case</label><select id="lkr">' + u.options(['Affected learner', 'Learner who did it (alleged)', 'Involved learner', 'Witness']) + '</select></div><div id="lkres" class="hits"></div>', [{ label: 'Close' }]);
      var q = u.$('#lkq', mm.root);
      q.oninput = function () {
        var s = q.value.trim().toLowerCase();
        var hits = s.length < 2 ? [] : S.db.learners.filter(function (x) { return x.status === 'Enrolled' && (x.lrn + ' ' + x.first + ' ' + x.last).toLowerCase().indexOf(s) >= 0; }).slice(0, 8);
        u.$('#lkres', mm.root).innerHTML = hits.map(function (x) {
          return '<div class="hit"><span>' + esc(u.fullName(x)) + ' · ' + esc((S.section(x.sectionId) || {}).name || '') + '</span><button type="button" class="btn small" data-l="' + esc(x.lrn) + '">Link</button></div>';
        }).join('');
        u.$$('[data-l]', mm.root).forEach(function (bt) {
          bt.onclick = function () { var role = u.$('#lkr', mm.root).value; c.links.push({ lrn: bt.getAttribute('data-l'), role: role }); mm.close(); act('Linked learner', role); };
        });
      };
    };
  };

  /* ---------- guidance: summary without names ---------- */
  function summary() {
    var all = S.db.cases, cats = C.caseCats;
    var byCat = cats.map(function (k) {
      var list = all.filter(function (c) { return c.category === k; });
      return { k: k, open: list.filter(function (c) { return c.status !== 'Closed'; }).length, closed: list.filter(function (c) { return c.status === 'Closed'; }).length, n: list.length };
    });
    var months = {};
    all.forEach(function (c) { var m = u.dateOf(c.createdAt).slice(0, 7); months[m] = (months[m] || 0) + 1; });
    var intake = all.map(function (c) {
      var i = c.actions.filter(function (a) { return a.type === 'Intake recorded'; })[0];
      return i ? u.workingDaysBetween(u.dateOf(c.createdAt), u.dateOf(i.at)) : null;
    }).filter(function (x) { return x != null; });
    var refs = {};
    all.forEach(function (c) { c.actions.forEach(function (a) { if (a.type.indexOf('Referred to ') === 0) { var t = a.type.slice(12); refs[t] = (refs[t] || 0) + 1; } }); });
    return {
      total: all.length, anon: all.filter(function (c) { return c.anonymous; }).length, byCat: byCat, months: months, refs: refs,
      avgIntake: intake.length ? intake.reduce(function (a, b) { return a + b; }, 0) / intake.length : null
    };
  }
  function summaryHtml(s) {
    var h = '<h3>Cases by kind</h3><table class="table compact"><thead><tr><th>Kind of concern</th><th>Open</th><th>Closed</th><th>Total</th></tr></thead><tbody>' +
      s.byCat.map(function (r) { return '<tr><td>' + esc(r.k) + '</td><td>' + r.open + '</td><td>' + r.closed + '</td><td><b>' + r.n + '</b></td></tr>'; }).join('') +
      '<tr class="total"><td>Total</td><td>' + s.byCat.reduce(function (a, r) { return a + r.open; }, 0) + '</td><td>' + s.byCat.reduce(function (a, r) { return a + r.closed; }, 0) + '</td><td><b>' + s.total + '</b></td></tr></tbody></table>' +
      '<h3>Reports received by month</h3><table class="table compact"><thead><tr><th>Month</th><th>Reports</th></tr></thead><tbody>' +
      Object.keys(s.months).sort().map(function (m) { return '<tr><td>' + u.monthLabel(m) + '</td><td>' + s.months[m] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h3>Referrals made</h3>' + (Object.keys(s.refs).length ? '<table class="table compact"><tbody>' + Object.keys(s.refs).map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + s.refs[k] + '</td></tr>'; }).join('') + '</tbody></table>' : '<p>None.</p>') +
      '<p>Anonymous reports: <b>' + s.anon + '</b> of ' + s.total + '. Average time to intake: <b>' + (s.avgIntake == null ? '—' : s.avgIntake.toFixed(1) + ' working days') + '</b>.</p>';
    return h;
  }
  V.caseReport = function (el) {
    el.innerHTML = u.head('Case summary', 'For school and division reporting. No names, no LRNs and no case details leave this page.', '<a class="btn primary" href="#/print/casereport">Print summary</a>') +
      '<div class="card">' + summaryHtml(summary()) + '</div>';
  };
  V.printCaseReport = function (el) {
    App.print.page(el, App.print.letterhead('Learner Case Summary', C.syLabel(C.sy) + ' · as of ' + u.fmtLong(u.today()) + ' · no personal information') + '<div class="doc-plain">' + summaryHtml(summary()) + '</div>' +
      '<div class="signs"><div><span>' + esc(C.staff.guidance) + '</span>Prepared by</div><div><span>' + esc(C.staff.head) + '</span>CPC Chair / School Head</div></div>');
  };
})(window.App);
