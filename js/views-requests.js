/* eServices 2: document requests, timed against RA 11032, with certificates pre-filled from the records. */
(function (App) {
  'use strict';
  var u = App.u, C = App.config, S = App.store, K = App.calc, esc = u.esc;
  var V = App.views = App.views || {};

  var KINDS = ['Learner (currently enrolled)', 'Graduate / alumni', 'Parent or guardian', 'Receiving school'];
  var PURPOSES = ['College admission', 'Scholarship application', 'Employment', 'Transfer to another school', '4Ps / government assistance', 'Other'];

  /* ---------- public form ---------- */
  V.requestForm = function (el) {
    var found = null;
    el.innerHTML = u.head('Request a document', 'Find your record first, then choose the document. Fields marked * are required.') +
      '<form class="card form" id="rf" novalidate>' +
      '<fieldset><legend>1 · Who is requesting?</legend><div class="choices">' +
      KINDS.map(function (k, i) { return '<label class="choice"><input type="radio" name="kind" value="' + esc(k) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(k) + '</label>'; }).join('') + '</div></fieldset>' +
      '<fieldset><legend>2 · Find the learner\'s record</legend><div class="grid3">' +
      '<div class="field"><label for="r-lrn">Learner\'s LRN *</label><input id="r-lrn" name="lrn" class="mono" maxlength="12" inputmode="numeric"></div>' +
      '<div class="field"><label for="r-birth">Learner\'s birthdate *</label><input id="r-birth" name="birth" type="date"></div>' +
      '<div class="field end"><button type="button" class="btn" id="rFind">Find record</button></div></div>' +
      '<div id="rFound" aria-live="polite"></div><p class="hint">The LRN and birthdate must match the school\'s records. Sample LRNs in this prototype start with 999999.</p></fieldset>' +
      '<fieldset id="whoBox"><legend>3 · Your details</legend><div class="grid3">' +
      '<div class="field"><label for="r-name" id="l-rname">Your full name *</label><input id="r-name" name="requester"></div>' +
      '<div class="field"><label for="r-rel" id="l-rrel">Relationship to the learner</label><input id="r-rel" name="relation" placeholder="Mother, father, guardian…"></div>' +
      '<div class="field"><label for="r-contact">Mobile number or email *</label><input id="r-contact" name="contact" class="mono"></div></div></fieldset>' +
      '<fieldset><legend>4 · Document</legend><div class="grid3">' +
      '<div class="field span2"><label for="r-doc">Document *</label><select id="r-doc" name="doc">' +
      u.options(Object.keys(C.docs).map(function (k) { return [k, C.docs[k].name + ' · ' + C.docs[k].days + ' working days']; })) + '</select></div>' +
      '<div class="field"><label for="r-copies">Copies</label><select id="r-copies" name="copies">' + u.options(['1', '2', '3']) + '</select></div>' +
      '<div class="field span2"><label for="r-purpose">Purpose *</label><select id="r-purpose" name="purpose">' + u.options(PURPOSES) + '</select></div>' +
      '<div class="field"><label for="r-other">If other, what for?</label><input id="r-other" name="other"></div></div>' +
      '<div class="note" id="sf10Note" hidden><b>Form 137 (SF10) goes from school to school</b> (DepEd Order No. 54, s. 2016). Attach the receiving school\'s request letter, or ask the receiving school to send this request.' +
      '<div class="field"><label for="r-letter">Request letter from the receiving school *</label><input id="r-letter" type="file" name="letter" accept="image/*,.pdf"></div></div>' +
      '<p class="hint" id="dueHint"></p></fieldset>' +
      '<label class="consent"><input type="checkbox" name="consent"> I confirm I am the learner or am allowed to request for them, and I agree to the use of this information for this request (Data Privacy Act of 2012). *</label>' +
      '<div class="form-error" id="rerr" role="alert"></div><div class="btn-row"><button class="btn primary big">Send request</button></div></form>';

    var form = u.$('#rf', el);
    function sync() {
      var d = u.formData(form), self = d.kind === KINDS[0] || d.kind === KINDS[1], school = d.kind === KINDS[3];
      u.$('#l-rname', el).textContent = school ? 'Receiving school *' : self ? 'Your full name (if different from the record)' : 'Your full name *';
      u.$('#l-rrel', el).textContent = school ? 'Contact person / office' : 'Relationship to the learner';
      u.$('#sf10Note', el).hidden = d.doc !== 'SF10';
      u.$('#dueHint', el).innerHTML = 'If you send it today, expect it on or before <b>' + u.fmtDay(u.addWorkingDays(u.today(), C.docs[d.doc].days)) + '</b>: ' +
        C.docs[d.doc].cls.toLowerCase() + ' transaction, ' + C.docs[d.doc].days + ' working days under RA 11032 (sample classification).';
    }
    form.addEventListener('change', sync);
    sync();

    u.$('#rFind', el).onclick = function () {
      var d = u.formData(form), box = u.$('#rFound', el);
      found = null;
      var l = S.learner(d.lrn);
      if (l && l.birth === d.birth && l.status !== 'Pre-registered') {
        found = l;
        box.innerHTML = '<div class="note ok">Record found: <b>' + esc(u.fullName(l)) + '</b> · ' +
          (l.status === 'Graduated' ? 'Graduate, ' + esc(C.syLabel(l.sy)) : 'Grade ' + l.grade + ', ' + esc((S.section(l.sectionId) || {}).name || '')) + '</div>';
      } else {
        box.innerHTML = '<div class="note bad">No record matches that LRN and birthdate. Check both against the report card. You can still send the request; the registrar will look it up.</div>';
      }
    };

    form.onsubmit = function (e) {
      e.preventDefault();
      var d = u.formData(form), msg = [];
      var l = found && found.lrn === d.lrn ? found : S.learner(d.lrn);
      if (l && (l.birth !== d.birth || l.status === 'Pre-registered')) l = null;
      var self = d.kind === KINDS[0] || d.kind === KINDS[1];
      if (!d.lrn && !l) msg.push('Enter the learner\'s LRN and birthdate, then press "Find record".');
      if (!self && !d.requester) msg.push(d.kind === KINDS[3] ? 'Enter the receiving school.' : 'Enter your full name.');
      if (!d.contact) msg.push('Enter a mobile number or email so the registrar can tell you when it is ready.');
      if (d.doc === 'SF10' && !d.letter) msg.push('Attach the receiving school\'s request letter for Form 137 (SF10).');
      if (d.purpose === 'Other' && !d.other) msg.push('Say what the document is for.');
      if (l && d.doc === 'COE' && l.status === 'Graduated') msg.push('A Certificate of Enrollment is only for learners enrolled this school year. Graduates can request a Certificate of Completion.');
      if (l && d.doc === 'COC' && l.status !== 'Graduated') msg.push('A Certificate of Completion is for graduates. Enrolled learners can request a Certificate of Enrollment.');
      if (!d.consent) msg.push('Please tick the confirmation box.');
      if (msg.length) { u.$('#rerr', el).innerHTML = msg.map(esc).join('<br>'); return; }
      var x = {
        id: S.newId('R'), code: S.newCode('DOC'), doc: d.doc, lrn: l ? l.lrn : null, enteredLrn: d.lrn, enteredBirth: d.birth,
        requesterType: d.kind.replace(' (currently enrolled)', '').replace('Graduate / alumni', 'Alumni'),
        requester: d.requester || (l ? u.plainName(l) : 'Learner (LRN ' + d.lrn + ')'), relation: d.relation || (self ? 'Self' : ''),
        contact: d.contact, copies: +d.copies, purpose: d.purpose === 'Other' ? d.other : d.purpose, letterFile: d.letter || '',
        submittedAt: u.nowStamp(), status: 'Received', history: []
      };
      x.history.push({ at: x.submittedAt, by: x.requesterType + ' (online)', action: 'Request received' });
      S.db.requests.unshift(x);
      S.audit('Document requests', 'Request received', x.code);
      S.save();
      V.sentSlip(el, x.code, 'Request sent', C.docs[x.doc].name + ': expected on or before ' + u.fmtDay(K.due(x)) + '. You will get a text when it is ready for release.');
    };
  };

  /* ---------- registrar: queue ---------- */
  var TABS = [['open', 'Open'], ['overdue', 'Overdue'], ['ready', 'Ready for release'], ['Released', 'Released'], ['Denied', 'Denied'], ['all', 'All']];
  V._reqTab = 'open';
  function inTab(r, t) {
    if (t === 'all') return true;
    if (t === 'open') return K.isOpen(r);
    if (t === 'overdue') return K.isOverdue(r);
    if (t === 'ready') return r.status === 'Ready for release';
    return r.status === t;
  }
  V.requests = function (el) {
    var t = V._reqTab, list = S.db.requests.filter(function (r) { return inTab(r, t); });
    if (t === 'open' || t === 'overdue') list.sort(function (a, b) { return K.due(a) < K.due(b) ? -1 : 1; });
    el.innerHTML = u.head('Document requests', 'Every request is timed against the RA 11032 limit for its document. The clock stops when the document is ready for release.', '<a class="btn" href="#/releaselog">Release log</a>') +
      '<div class="tabs">' + TABS.map(function (x) {
        var n = S.db.requests.filter(function (r) { return inTab(r, x[0]); }).length;
        return '<button type="button" class="tab' + (x[0] === t ? ' on' : '') + (x[0] === 'overdue' && n ? ' alarm' : '') + '" data-t="' + x[0] + '">' + x[1] + ' <span class="count">' + n + '</span></button>';
      }).join('') + '</div>' +
      '<div class="card flush"><table class="table click"><thead><tr><th>Code</th><th>Received</th><th>Requested by</th><th>Document</th><th>Due</th><th>Time</th><th>Status</th></tr></thead><tbody>' +
      (list.map(function (r) {
        return '<tr data-href="/requests/' + esc(r.id) + '"' + (K.isOverdue(r) ? ' class="row-bad"' : '') + '><td class="mono">' + esc(r.code) + '</td><td>' + u.fmtStamp(r.submittedAt) + '</td>' +
          '<td>' + esc(r.requester) + '<br><span class="muted">' + esc(r.requesterType) + '</span></td><td>' + esc(C.docs[r.doc].name) + (r.copies > 1 ? ' ×' + r.copies : '') + '</td>' +
          '<td>' + u.fmtDate(K.due(r)) + '</td><td>' + K.timeBadge(r) + '</td><td>' + u.stamp(r.status) + '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="empty">Nothing here.</td></tr>') + '</tbody></table></div>';
    u.$$('.tab', el).forEach(function (b) { b.onclick = function () { V._reqTab = b.getAttribute('data-t'); V.requests(el); }; });
    V.bindRows(el);
  };

  /* ---------- registrar: one request ---------- */
  V.requestDetail = function (el, p) {
    var r = S.db.requests.filter(function (x) { return x.id === p.id; })[0];
    if (!r) { el.innerHTML = '<div class="card">Not found.</div>'; return; }
    var l = r.lrn ? S.learner(r.lrn) : null, docInfo = C.docs[r.doc];
    function act(status, action, note) {
      if (status) r.status = status;
      r.history.push({ at: u.nowStamp(), by: S.actor(), action: action, note: note || '' });
      S.audit('Document requests', action, r.code);
      S.save();
      App.refreshNav();
      V.requestDetail(el, p);
    }
    var h = u.head(docInfo.name + (r.copies > 1 ? ' ×' + r.copies : ''), '<span class="mono">' + esc(r.code) + '</span> · received ' + u.fmtStamp(r.submittedAt) + ' · ' + u.stamp(r.status),
      '<a class="btn" href="#/requests">&larr; All requests</a>') + '<div class="cols"><div class="col-main">';
    h += '<div class="card"><h3>Request</h3><dl class="kv">' + [['Requested by', r.requester + ' · ' + r.requesterType], ['Relationship', r.relation || '—'], ['Contact', r.contact],
      ['Purpose', r.purpose], ['Copies', r.copies]].concat(r.letterFile ? [['Request letter', r.letterFile]] : [])
      .map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl></div>';
    h += '<div class="card"><h3>Learner record</h3>';
    if (l) {
      h += '<p><a href="#/learner/' + esc(l.lrn) + '"><b>' + esc(u.fullName(l)) + '</b></a> · LRN <span class="mono">' + esc(l.lrn) + '</span> · ' +
        (l.status === 'Graduated' ? 'Graduate, ' + esc(C.syLabel(l.sy)) : 'Grade ' + l.grade + ', ' + esc((S.section(l.sectionId) || {}).name || '')) + ' · ' + esc(l.program) + '</p>' +
        '<p class="hint">The document is filled in from this record: nothing is typed twice.</p>';
    } else {
      h += '<div class="note warn">No record matched the LRN and birthdate the requester typed (LRN <span class="mono">' + esc(r.enteredLrn || '—') + '</span>, born ' + esc(u.fmtDate(r.enteredBirth) || '—') + '). Find the learner and link the record.</div>' +
        '<div class="row"><input id="lkQ" placeholder="Search by name or LRN"><button class="btn" id="lkGo" type="button">Search</button></div><div id="lkRes"></div>';
    }
    h += '</div><div class="card"><h3>History</h3>' + V.timeline(r.history.map(function (x) { return { at: x.at, title: x.action, by: x.by, note: x.note }; })) + '</div></div>';

    // side: clock + actions
    var taken = K.taken(r);
    h += '<div class="col-side"><div class="card clock' + (K.isOverdue(r) ? ' bad' : '') + '"><h3>RA 11032 clock</h3><dl class="kv tight">' +
      '<div><dt>Classification</dt><dd>' + docInfo.cls + ' · ' + docInfo.days + ' working days</dd></div><div><dt>Due</dt><dd>' + u.fmtDay(K.due(r)) + '</dd></div>' +
      (taken != null ? '<div><dt>Done in</dt><dd>' + u.plural(taken, 'working day') + (taken <= docInfo.days ? ' ✓' : ' (late)') + '</dd></div>' : '') + '</dl>' + K.timeBadge(r) + '</div>' +
      '<div class="card actions-card"><h3>Next step</h3>';
    if (r.status === 'Received') h += '<button class="btn primary block" id="aStart">Start processing</button>';
    if (r.status === 'Processing') {
      h += (l ? '<a class="btn block" href="#/print/doc/' + esc(r.id) + '">Prepare the document (pre-filled)</a>' : '<p class="hint">Link the learner record to prepare the document.</p>') +
        '<button class="btn primary block" id="aReady">Mark ready for release</button>';
    }
    if (r.status === 'Ready for release') h += (l ? '<a class="btn block" href="#/print/doc/' + esc(r.id) + '">View the document</a>' : '') + '<button class="btn primary block" id="aRelease">Release…</button>';
    if (r.status === 'Received' || r.status === 'Processing') h += '<button class="btn block" id="aDeny">Deny…</button>';
    if (r.status === 'Released') h += '<div class="note ok">Released to <b>' + esc(r.releasedTo) + '</b> on ' + u.fmtStamp(r.releasedAt) + '.</div>';
    if (r.status === 'Denied') h += '<div class="note bad"><b>Denied:</b> ' + esc(r.denyReason) + '</div>';
    h += '</div></div></div>';
    el.innerHTML = h;

    var b;
    if ((b = u.$('#aStart', el))) b.onclick = function () { act('Processing', 'Started processing'); };
    if ((b = u.$('#aReady', el))) b.onclick = function () {
      r.readyAt = u.nowStamp();
      act('Ready for release', 'Marked ready for release (SMS sent)');
      u.toast('Text message sent to ' + r.contact + ' (simulated): "Your ' + docInfo.name + ' is ready for release."', 'ok');
    };
    if ((b = u.$('#aRelease', el))) b.onclick = function () {
      u.modal('Release the document', '<div class="field"><label for="rlTo">Released to *</label><input id="rlTo" value="' + esc(r.requester) + '"></div>' +
        '<div class="field"><label for="rlId">ID presented</label><select id="rlId">' + u.options(['School ID', 'Valid government ID', 'Authorization letter + valid ID', 'Sent to the receiving school (school-to-school)']) + '</select></div>', [
        { label: 'Cancel' },
        { label: 'Release', kind: 'primary', onClick: function (m) {
          var to = u.$('#rlTo', m).value.trim();
          if (!to) { u.toast('Who received it?', 'bad'); return false; }
          r.releasedAt = u.nowStamp(); r.releasedTo = to;
          act('Released', 'Released to ' + to + ' (' + u.$('#rlId', m).value + ')');
        } }]);
    };
    if ((b = u.$('#aDeny', el))) b.onclick = function () {
      u.modal('Deny the request', '<div class="field"><label for="dnR">Reason (the requester sees this) *</label><textarea id="dnR" rows="3"></textarea></div>', [
        { label: 'Cancel' },
        { label: 'Deny', kind: 'danger', onClick: function (m) {
          var why = u.$('#dnR', m).value.trim();
          if (!why) { u.toast('Give a reason.', 'bad'); return false; }
          r.denyReason = why; act('Denied', 'Denied', why);
        } }]);
    };
    if ((b = u.$('#lkGo', el))) {
      var search = function () {
        var q = u.$('#lkQ', el).value.trim().toLowerCase();
        var hits = q.length < 2 ? [] : S.db.learners.filter(function (x) { return (x.lrn + ' ' + x.first + ' ' + x.last).toLowerCase().indexOf(q) >= 0; }).slice(0, 8);
        u.$('#lkRes', el).innerHTML = hits.map(function (x) {
          return '<div class="hit"><span>' + esc(u.fullName(x)) + ' · <span class="mono">' + esc(x.lrn) + '</span> · born ' + u.fmtDate(x.birth) + '</span><button type="button" class="btn small" data-lrn="' + esc(x.lrn) + '">Link</button></div>';
        }).join('') || '<p class="hint">No matches.</p>';
        u.$$('[data-lrn]', el).forEach(function (bt) { bt.onclick = function () { r.lrn = bt.getAttribute('data-lrn'); act(null, 'Linked to learner record ' + r.lrn); }; });
      };
      b.onclick = search;
      u.$('#lkQ', el).onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); search(); } };
    }
  };

  V.printDoc = function (el, p) {
    var r = S.db.requests.filter(function (x) { return x.id === p.id; })[0];
    if (!r) { el.innerHTML = '<div class="card">Not found.</div>'; return; }
    App.print.certificate(el, r);
  };

  /* ---------- registrar: release log ---------- */
  V.releaseLog = function (el) {
    var rel = S.db.requests.filter(function (r) { return r.status === 'Released'; }).sort(function (a, b) { return a.releasedAt < b.releasedAt ? 1 : -1; });
    var within = rel.filter(function (r) { return K.taken(r) <= C.docs[r.doc].days; }).length;
    var avg = rel.length ? (rel.reduce(function (a, r) { return a + K.taken(r); }, 0) / rel.length) : 0;
    var cols = ['Code', 'Document', 'Requested by', 'Received', 'Ready', 'Released', 'Released to', 'Working days', 'Limit', 'Within limit'];
    function row(r) {
      var t = K.taken(r), lim = C.docs[r.doc].days;
      return [r.code, C.docs[r.doc].name, r.requester, u.fmtDate(u.dateOf(r.submittedAt)), r.readyAt ? u.fmtDate(u.dateOf(r.readyAt)) : '', u.fmtDate(u.dateOf(r.releasedAt)), r.releasedTo, t, lim, t <= lim ? 'Yes' : 'No'];
    }
    el.innerHTML = u.head('Release log', 'Documents released, and how long each one took against its RA 11032 limit.', '<button class="btn" id="rlDl">Download CSV</button>') +
      '<div class="tiles"><div class="tile"><span class="n">' + rel.length + '</span><span class="l">Released</span></div>' +
      '<div class="tile"><span class="n">' + (rel.length ? Math.round(within * 100 / rel.length) : 0) + '%</span><span class="l">Within the limit</span></div>' +
      '<div class="tile"><span class="n">' + avg.toFixed(1) + '</span><span class="l">Average working days</span></div></div>' +
      '<div class="card flush scroll-x"><table class="table"><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rel.map(function (r) {
        var v = row(r);
        return '<tr><td class="mono">' + esc(v[0]) + '</td>' + v.slice(1, 9).map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') +
          '<td>' + (v[9] === 'Yes' ? '<span class="tag ok">Yes</span>' : '<span class="tag bad">No</span>') + '</td></tr>';
      }).join('') || '<tr><td colspan="10" class="empty">Nothing released yet.</td></tr>') + '</tbody></table></div>';
    u.$('#rlDl', el).onclick = function () { u.download('release-log.csv', u.csv([cols].concat(rel.map(row)))); };
  };
})(window.App);
