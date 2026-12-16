/* School settings, subject loads and the sample-data generator.
   Everything here is SAMPLE data: invented people, fake LRNs (they start with 999999),
   fake phone numbers (0900-555-xxxx). Never load real learner records into this prototype. */
(function (App) {
  'use strict';
  var u = App.u;

  var C = App.config = {
    /* The school and its town are made up. To demo with a real school's details on your own
       computer, copy js/school-local.example.js to js/school-local.js and fill it in (see the README). */
    school: 'Sample Senior High School',
    address: '1 Sample Road, Brgy. Poblacion, Sample City, Sample Province',
    town: 'Sample City',                    // barangay picker, "Outside …", learner addresses
    place: 'Sample City, Sample Province',  // header, home page, certificates
    division: 'Schools Division of Sample City',
    region: 'Region (sample)',
    sy: '2026-2027', nextSy: '2027-2028', prevSy: '2025-2026',
    syStart: '2026-06-08',          // sample calendar
    currentQuarter: 3,              // Q1 and Q2 are done; Q3 is being encoded
    lrnPrefix: '999999',
    homeBrgy: 'Poblacion',          // the school's own barangay: most sample learners live here
    brgys: ['Poblacion', 'Bagong Silang', 'Bonifacio', 'Mabini', 'Maligaya', 'Malaya', 'Masagana', 'Rizal',
      'San Isidro', 'San Jose', 'San Roque', 'Santa Cruz'],
    otherSchools: ['Mabini National High School (sample)', 'Rizal Integrated School (sample)', 'San Roque National High School (sample)',
      'St. Joseph Academy (sample)', 'Bonifacio Integrated School (sample)', 'Bayside High School (sample)'],
    /* Processing limits follow RA 11032: simple 3, complex 7 working days.
       Which document is "simple" or "complex" is a sample: the school's Citizen's Charter decides. */
    docs: {
      COE: { name: 'Certificate of Enrollment', days: 3, cls: 'Simple' },
      SF9: { name: 'Copy of report card (SF9)', days: 3, cls: 'Simple' },
      GMC: { name: 'Certificate of Good Moral Character', days: 3, cls: 'Simple' },
      COC: { name: 'Certificate of Completion', days: 3, cls: 'Simple' },
      SF10: { name: 'Permanent record (SF10 / Form 137)', days: 7, cls: 'Complex' }
    },
    caseCats: ['Bullying', 'Cyberbullying', 'Harassment (Safe Spaces Act)', 'Physical violence', 'Child abuse or neglect', 'Discrimination', 'Other concern'],
    places: ['Classroom', 'Hallway or stairs', 'Canteen', 'Comfort room', 'School grounds', 'Online / social media', 'Outside school', 'Other'],
    staff: {
      registrar: 'Registrar (sample)',
      guidance: 'Guidance Counselor (sample)',
      cpc: 'CPC Member (sample)',
      admin: 'ICT Coordinator (sample)',
      head: 'School Head (sample)'
    },
    /* Grade 11 is on the Strengthened SHS Curriculum from SY 2026-2027 (tracks, no strands);
       Grade 12 finishes the old curriculum (strands). Section list is a sample: confirm with the school. */
    programs: { 11: ['Academic', 'TechPro'], 12: ['HUMSS', 'ABM', 'TVL-HE Cookery'] },
    sections: [
      { id: '11-ACA', grade: 11, program: 'Academic', name: '11 – Academic A' },
      { id: '11-ACB', grade: 11, program: 'Academic', name: '11 – Academic B' },
      { id: '11-TP', grade: 11, program: 'TechPro', name: '11 – TechPro' },
      { id: '12-HUMSS', grade: 12, program: 'HUMSS', name: '12 – HUMSS' },
      { id: '12-ABM', grade: 12, program: 'ABM', name: '12 – ABM' },
      { id: '12-TVL', grade: 12, program: 'TVL-HE Cookery', name: '12 – TVL-HE Cookery' }
    ]
  };
  C.sections.forEach(function (s) { s.adviser = 'Adviser, ' + s.name.replace(' – ', ' ') + ' (sample)'; });
  C.syLabel = function (sy) { return 'S.Y. ' + sy.replace('-', '–'); };
  C.programLabel = function (grade, program) { return grade === 11 || grade === '11' ? program + ' track' : program + ' strand'; };

  /* ---------- subject loads (sample: replace with the school's actual load) ---------- */
  var SSHS_CORE = [['EC', 'Effective Communication / Mabisang Komunikasyon'], ['LCS', 'Life and Career Skills'],
    ['GM', 'General Mathematics'], ['GS', 'General Science'], ['PKLP', 'Pag-aaral ng Kasaysayan at Lipunang Pilipino']];
  var SSHS_ELECTIVE = {
    Academic: [['AE1', 'Academic Elective 1 (sample)'], ['AE2', 'Academic Elective 2 (sample)']],
    TechPro: [['TP1', 'TechPro Elective: Cookery (sample)'], ['TP2', 'TechPro Elective: Food and Beverage Services (sample)']]
  };
  var OLD_CORE = {
    '11-1': [['OC', 'Oral Communication'], ['KPWKP', 'Komunikasyon at Pananaliksik sa Wika at Kulturang Pilipino'], ['GENMATH', 'General Mathematics'],
      ['ELS', 'Earth and Life Science'], ['PEH1', 'Physical Education and Health 1'], ['PERDEV', 'Personal Development']],
    '11-2': [['RW', 'Reading and Writing'], ['PPITTP', "Pagbasa at Pagsusuri ng Iba't Ibang Teksto Tungo sa Pananaliksik"], ['STATPROB', 'Statistics and Probability'],
      ['PHYSCI', 'Physical Science'], ['PEH2', 'Physical Education and Health 2'], ['EMPTECH', 'Empowerment Technologies']],
    '12-1': [['IPHP', 'Introduction to the Philosophy of the Human Person'], ['UCSP', 'Understanding Culture, Society and Politics'],
      ['PEH3', 'Physical Education and Health 3'], ['PR2', 'Practical Research 2'], ['EAPP', 'English for Academic and Professional Purposes']],
    '12-2': [['CPAR', 'Contemporary Philippine Arts from the Regions'], ['MIL', 'Media and Information Literacy'], ['PEH4', 'Physical Education and Health 4'],
      ['III', 'Inquiries, Investigations and Immersion'], ['ENTREP', 'Entrepreneurship']]
  };
  var OLD_STRAND = {
    'HUMSS': { '11-1': [['IWRBS', 'Introduction to World Religions and Belief Systems']], '11-2': [['CW', 'Creative Writing']],
      '12-1': [['PPG', 'Philippine Politics and Governance']], '12-2': [['DISS', 'Disciplines and Ideas in the Social Sciences'], ['WI', 'Work Immersion']] },
    'ABM': { '11-1': [['OM', 'Organization and Management']], '11-2': [['BMATH', 'Business Mathematics']],
      '12-1': [['BF', 'Business Finance']], '12-2': [['AECON', 'Applied Economics'], ['WI', 'Work Immersion']] },
    'TVL-HE Cookery': { '11-1': [['COOK1', 'Cookery NC II (1)']], '11-2': [['COOK2', 'Cookery NC II (2)']],
      '12-1': [['COOK3', 'Cookery NC II (3)']], '12-2': [['COOK4', 'Cookery NC II (4)'], ['WI', 'Work Immersion']] }
  };
  App.curriculum = {
    /* sem: 'Y' = year-long (Strengthened SHS, 4 quarters); '1' / '2' = old-curriculum semester (2 quarters each) */
    subjects: function (curriculum, grade, sem, program) {
      var list;
      if (curriculum === 'sshs') list = SSHS_CORE.concat(SSHS_ELECTIVE[program] || []);
      else list = (OLD_CORE[grade + '-' + sem] || []).concat((OLD_STRAND[program] || {})[grade + '-' + sem] || []);
      return list.map(function (s) { return { code: s[0], name: s[1] }; });
    },
    quarterLabels: function (sem) { return sem === 'Y' ? ['Q1', 'Q2', 'Q3', 'Q4'] : sem === '1' ? ['Q1', 'Q2'] : ['Q3', 'Q4']; },
    semLabel: function (sem) { return sem === 'Y' ? 'Whole year' : sem === '1' ? 'First semester' : 'Second semester'; },
    curriculumLabel: function (c) { return c === 'sshs' ? 'Strengthened SHS Curriculum' : 'K to 12 SHS Curriculum (2013)'; },
    /* index of the quarter being encoded now in a block, or -1 */
    openIndex: function (block) {
      if (block.sy !== C.sy) return -1;
      if (block.sem === 'Y') return C.currentQuarter - 1;
      if (block.sem === '2') return C.currentQuarter - 3;
      return -1;
    },
    emptyBlock: function (sy, grade, sem, program, curriculum) {
      var n = sem === 'Y' ? 4 : 2;
      return {
        sy: sy, grade: grade, sem: sem, program: program, curriculum: curriculum,
        subjects: App.curriculum.subjects(curriculum, grade, sem, program).map(function (s) {
          return { code: s.code, name: s.name, q: new Array(n).fill(null) };
        })
      };
    }
  };

  /* ---------- invented names ---------- */
  var MALE = ['Juan Miguel', 'Jose Rafael', 'Mark Anthony', 'John Paul', 'Carlo', 'Miguel', 'Paolo', 'Kenneth', 'Rafael', 'Gabriel', 'Joshua',
    'Christian', 'Angelo', 'Jerome', 'Ivan', 'Nathaniel', 'Adrian', 'Bryan', 'Ralph', 'Vincent', 'Lance', 'Daniel', 'Emmanuel', 'Kurt',
    'Jericho', 'Renz', 'Aldrin', 'Jhon Lloyd', 'Ezekiel', 'Francis', 'Marco', 'Justin', 'Clarence', 'Elijah', 'Rey'];
  var FEMALE = ['Angel', 'Princess', 'Kimberly', 'Andrea', 'Jasmine', 'Nicole', 'Patricia', 'Bea', 'Trisha', 'Camille', 'Mikaela', 'Althea',
    'Janine', 'Erika', 'Kristine', 'Rhea', 'Shaira', 'Joanna', 'Sofia', 'Alyssa', 'Bianca', 'Hazel', 'Lovely', 'Mae', 'Czarina', 'Danica',
    'Frances', 'Ysabel', 'Margarette', 'Ella', 'Jhoanna', 'Kyla', 'Leah', 'Rochelle', 'Aira'];
  var SUR = ['Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Mendoza', 'Torres', 'Castillo', 'Flores', 'Villanueva', 'Ramos', 'Aquino', 'Bautista',
    'Navarro', 'Salazar', 'Domingo', 'Mercado', 'Gonzales', 'Pascual', 'Manalo', 'Del Rosario', 'Soriano', 'Lopez', 'Dizon', 'Valdez',
    'Cabrera', 'Fernandez', 'Hernandez', 'Perez', 'Rivera', 'Morales', 'Aguilar', 'Lim', 'Tan', 'Panganiban', 'Malabanan', 'Carandang',
    'Dimaculangan', 'Macalintal', 'Ilagan', 'Javier', 'Lacsamana', 'Alcantara', 'Bernardo', 'Evangelista', 'Sison', 'Umali'];
  var STREETS = ['Purok 1', 'Purok 2', 'Purok 3', 'Purok 4', 'Purok 5', 'Sitio Ilaya', 'Sitio Ibaba', 'Phase 1', 'Phase 2', 'Riverside St.', 'Mabini St.', 'Rizal St.'];

  App.seed = function (today) {
    var OTHER_SCHOOLS = C.otherSchools; // read at seed time, so js/school-local.js can replace it
    var r = u.rng(20261217);
    function pick(a) { return a[Math.floor(r() * a.length)]; }
    function int(a, b) { return a + Math.floor(r() * (b - a + 1)); }
    function normal() { var x = 1 - r(), y = r(); return Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * y); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function grade(ability) { return clamp(Math.round(ability + normal() * 3.5), 70, 99); }
    function phone() { return '0900-555-' + String(int(0, 9999)).padStart(4, '0'); }

    var db = { v: 1, seededOn: today, learners: [], grades: {}, att: {}, attMonthly: {}, enrollments: [], requests: [], cases: [], audit: [] };
    var used = {}, lrnSeq = 104000 + int(0, 900), usedCodes = {};
    function lrn() { lrnSeq += int(3, 41); return C.lrnPrefix + String(lrnSeq).padStart(6, '0'); }
    function code(p) { var c; do { c = u.randomCode(p, r); } while (usedCodes[c]); usedCodes[c] = 1; return c; }
    function person(sex) {
      var p;
      do {
        p = { first: pick(sex === 'M' ? MALE : FEMALE), last: pick(SUR), middle: pick(SUR), ext: sex === 'M' && r() < 0.04 ? 'Jr.' : '' };
      } while (p.middle === p.last || used[p.first + p.last]);
      used[p.first + p.last] = 1;
      p.sex = sex;
      return p;
    }
    function birth(gradeLevel, bornYearShift) {
      var y = (gradeLevel === 11 ? 2010 : 2009) - (r() < 0.25 ? 1 : 0) - (bornYearShift || 0);
      var d = new Date(y, int(0, 11), int(1, 28));
      return u.iso(d);
    }
    function guardian(last) {
      var mom = r() < 0.62, rel = mom ? pick(['Mother', 'Mother', 'Mother', 'Grandmother', 'Aunt']) : pick(['Father', 'Father', 'Uncle', 'Grandfather']);
      var first = pick(mom ? ['Maria', 'Rosario', 'Lorna', 'Teresita', 'Marites', 'Gemma', 'Jocelyn', 'Elena', 'Cristina', 'Analyn'] :
        ['Roberto', 'Ernesto', 'Ramon', 'Danilo', 'Rodel', 'Arnel', 'Eduardo', 'Rolando', 'Nestor', 'Alfredo']);
      return { name: first + ' ' + (rel === 'Mother' || rel === 'Father' ? last : pick(SUR)), rel: rel, phone: phone() };
    }
    function address() { return { street: pick(STREETS), brgy: r() < 0.45 ? C.homeBrgy : pick(C.brgys) }; }
    function block(sy, g, sem, program, curriculum, ability, filled) {
      var b = App.curriculum.emptyBlock(sy, g, sem, program, curriculum);
      b.subjects.forEach(function (s) { for (var i = 0; i < filled; i++) s.q[i] = grade(ability); });
      return b;
    }

    /* ---- current learners: 6 sections x 20 ---- */
    C.sections.forEach(function (sec) {
      var girls = sec.program === 'TVL-HE Cookery' ? 12 : sec.program === 'HUMSS' ? 11 : int(9, 11);
      for (var i = 0; i < 20; i++) {
        var sex = i < girls ? 'F' : 'M', p = person(sex), a = address();
        var ability = clamp(85 + normal() * 4.5, 76, 95);
        if (i === 3 || i === 15) ability = 77; // a couple of learners who need support
        var L = {
          lrn: lrn(), last: p.last, first: p.first, middle: p.middle, ext: p.ext, sex: sex, birth: birth(sec.grade),
          street: a.street, brgy: a.brgy, guardian: guardian(p.last), sy: C.sy, grade: sec.grade, program: sec.program,
          curriculum: sec.grade === 11 ? 'sshs' : 'old', sectionId: sec.id, status: 'Enrolled', via: 'records',
          enrolledOn: '2026-06-08', lastSchool: sec.grade === 11 ? pick(OTHER_SCHOOLS).replace('(sample)', 'JHS (sample)') : C.school,
          absentRate: i === 7 || i === 13 ? 0.16 : 0.025 + r() * 0.03, lateRate: 0.03 + r() * 0.05
        };
        db.learners.push(L);
        var blocks = [];
        if (sec.grade === 11) {
          blocks.push(block(C.sy, 11, 'Y', sec.program, 'sshs', ability, 2));
        } else {
          blocks.push(block(C.prevSy, 11, '1', sec.program, 'old', ability, 2));
          blocks.push(block(C.prevSy, 11, '2', sec.program, 'old', ability, 2));
          blocks.push(block(C.sy, 12, '1', sec.program, 'old', ability, 2));
          blocks.push(block(C.sy, 12, '2', sec.program, 'old', ability, 0));
        }
        db.grades[L.lrn] = blocks;
      }
    });

    /* ---- graduates (Class of 2026) for document requests ---- */
    for (var k = 0; k < 12; k++) {
      var sx = k % 2 ? 'M' : 'F', gp = person(sx), ga = address(), prog = C.programs[12][k % 3], ab = clamp(86 + normal() * 4, 78, 95);
      var G = {
        lrn: lrn(), last: gp.last, first: gp.first, middle: gp.middle, ext: gp.ext, sex: sx, birth: birth(12, 1),
        street: ga.street, brgy: ga.brgy, guardian: guardian(gp.last), sy: C.prevSy, grade: 12, program: prog, curriculum: 'old',
        sectionId: null, status: 'Graduated', gradYear: 2026, via: 'records', enrolledOn: '2025-06-16', lastSchool: C.school
      };
      db.learners.push(G);
      db.grades[G.lrn] = [block('2024-2025', 11, '1', prog, 'old', ab, 2), block('2024-2025', 11, '2', prog, 'old', ab, 2),
        block(C.prevSy, 12, '1', prog, 'old', ab, 2), block(C.prevSy, 12, '2', prog, 'old', ab, 2)];
    }

    /* ---- attendance ---- */
    var lastDay = u.isSchoolDay(today) ? u.addDays(today, -1) : today; // today's sheet is left for the demo
    var current = db.learners.filter(function (l) { return l.status === 'Enrolled'; });
    for (var d = '2026-11-03'; d <= lastDay; d = u.addDays(d, 1)) {
      if (!u.isSchoolDay(d)) continue;
      db.att[d] = {};
      C.sections.forEach(function (s) { db.att[d][s.id] = {}; });
      current.forEach(function (l) {
        if (l.enrolledOn > d) return;
        var x = r();
        db.att[d][l.sectionId][l.lrn] = x < l.absentRate ? 'A' : x < l.absentRate + l.lateRate ? 'L' : 'P';
      });
    }
    // June to October: monthly totals only (the daily sheets start in November)
    var months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'], schoolDays = {};
    months.forEach(function (m) {
      var n = 0;
      for (var dd = m + '-01'; dd.slice(0, 7) === m; dd = u.addDays(dd, 1)) if (dd >= C.syStart && u.isSchoolDay(dd)) n++;
      schoolDays[m] = n;
    });
    current.forEach(function (l) {
      db.attMonthly[l.lrn] = {};
      months.forEach(function (m) {
        var absent = Math.min(schoolDays[m], Math.round(schoolDays[m] * l.absentRate + normal() * 0.8));
        db.attMonthly[l.lrn][m] = { days: schoolDays[m], absent: Math.max(0, absent) };
      });
      delete l.absentRate; delete l.lateRate;
    });

    /* ---- enrollment pre-registrations ---- */
    function enr(type, g, program, status, submittedBack, opts) {
      opts = opts || {};
      var sx = opts.sex || (r() < 0.5 ? 'F' : 'M'), p = person(sx), a = address(), sub = u.workingDaysBack(today, submittedBack);
      var e = {
        id: code('E'), code: code('ENR'), type: type, sy: type === 'incoming' ? C.nextSy : C.sy, grade: g, program: program,
        lrn: opts.noLrn ? '' : lrn(), last: p.last, first: p.first, middle: p.middle, ext: p.ext, sex: sx,
        birth: birth(g, type === 'returning' ? 2 : 0), street: a.street, brgy: a.brgy, guardian: guardian(p.last),
        lastSchool: type === 'returning' ? C.school : type === 'incoming' ? pick(OTHER_SCHOOLS).replace('(sample)', 'JHS (sample)') : pick(OTHER_SCHOOLS),
        lastSchoolSy: type === 'returning' ? '2023-2024' : type === 'incoming' ? C.sy : C.sy,
        reqs: [
          { key: 'psa', name: 'PSA birth certificate', file: opts.noPsa ? '' : 'birth-certificate-' + p.last.toLowerCase().replace(/\s/g, '') + '.jpg', ok: false },
          { key: 'sf9', name: type === 'incoming' ? 'Grade 10 report card (SF9)' : 'Latest report card (SF9)', file: opts.noSf9 ? '' : 'report-card.pdf', ok: false }
        ],
        consent: true, status: 'Submitted', note: '', submittedAt: u.stampAt(sub, int(7, 20), int(0, 59)), history: []
      };
      e.history.push({ at: e.submittedAt, by: 'Parent/guardian (online)', action: 'Submitted pre-registration' });
      var t = sub;
      if (['For verification', 'Verified', 'Enrolled', 'Pre-registered', 'Returned'].indexOf(status) >= 0) {
        t = u.addWorkingDays(t, 1);
        e.history.push({ at: u.stampAt(t, 9, int(0, 59)), by: C.staff.registrar, action: 'Started verification' });
      }
      if (status === 'Returned') {
        e.note = opts.note;
        e.history.push({ at: u.stampAt(t, 10, int(0, 59)), by: C.staff.registrar, action: 'Returned to applicant', note: opts.note });
      }
      if (['Verified', 'Enrolled', 'Pre-registered'].indexOf(status) >= 0) {
        e.reqs.forEach(function (q) { q.ok = true; });
        e.history.push({ at: u.stampAt(t, 11, int(0, 59)), by: C.staff.registrar, action: 'Marked verified (all requirements checked)' });
      }
      e.status = status;
      db.enrollments.push(e);
      return e;
    }
    enr('transferee', 12, 'ABM', 'Submitted', 0);
    enr('incoming', 11, 'TechPro', 'Submitted', 1);
    enr('transferee', 11, 'Academic', 'For verification', 2, { noSf9: true });
    enr('returning', 12, 'TVL-HE Cookery', 'Verified', 3);
    enr('incoming', 11, 'Academic', 'Pre-registered', 6);
    enr('incoming', 11, 'Academic', 'Returned', 4, { note: 'The birth certificate scan is too blurry to read. Please upload a clearer photo.' });
    enr('incoming', 11, 'Academic', 'Submitted', 1, { noLrn: true });
    var done = enr('transferee', 11, 'TechPro', 'Enrolled', 7, { sex: 'F' });
    // the enrolled transferee is already in the master list
    var enrolledOn = u.addWorkingDays(u.dateOf(done.submittedAt), 2);
    done.sectionId = '11-TP';
    done.history.push({ at: u.stampAt(enrolledOn, 14, 5), by: C.staff.registrar, action: 'Enrolled in 11 – TechPro (added to master list)' });
    var T = {
      lrn: done.lrn, last: done.last, first: done.first, middle: done.middle, ext: done.ext, sex: done.sex, birth: done.birth,
      street: done.street, brgy: done.brgy, guardian: done.guardian, sy: C.sy, grade: 11, program: 'TechPro', curriculum: 'sshs',
      sectionId: '11-TP', status: 'Enrolled', via: 'eservices', enrollCode: done.code, enrolledOn: enrolledOn, lastSchool: done.lastSchool
    };
    db.learners.push(T);
    db.grades[T.lrn] = [block(C.sy, 11, 'Y', 'TechPro', 'sshs', 84, 2)];
    db.attMonthly[T.lrn] = {};
    for (var dz = enrolledOn; dz <= lastDay; dz = u.addDays(dz, 1)) if (db.att[dz]) db.att[dz]['11-TP'][T.lrn] = r() < 0.06 ? 'L' : 'P';
    // the pre-registered incoming learner sits in the SY 2027-2028 list
    var pre = db.enrollments.filter(function (e) { return e.status === 'Pre-registered'; })[0];
    db.learners.push({
      lrn: pre.lrn, last: pre.last, first: pre.first, middle: pre.middle, ext: pre.ext, sex: pre.sex, birth: pre.birth, street: pre.street,
      brgy: pre.brgy, guardian: pre.guardian, sy: C.nextSy, grade: 11, program: pre.program, curriculum: 'sshs', sectionId: null,
      status: 'Pre-registered', via: 'eservices', enrollCode: pre.code, enrolledOn: u.dateOf(pre.history[pre.history.length - 1].at), lastSchool: pre.lastSchool
    });
    pre.history.push({ at: u.stampAt(u.dateOf(pre.history[pre.history.length - 1].at), 15, 20), by: C.staff.registrar, action: 'Added to the SY 2027–2028 incoming Grade 11 list' });
    db.enrollments.sort(function (a, b) { return a.submittedAt < b.submittedAt ? 1 : -1; });

    /* ---- document requests ---- */
    var cur = db.learners.filter(function (l) { return l.status === 'Enrolled' && l.via === 'records'; });
    var grads = db.learners.filter(function (l) { return l.status === 'Graduated'; });
    var g12 = cur.filter(function (l) { return l.grade === 12; });
    function req(doc, who, kind, status, back, opts) {
      opts = opts || {};
      var sub = u.workingDaysBack(today, back), at = u.stampAt(sub, int(7, 17), int(0, 59));
      var x = {
        id: code('R'), code: code('DOC'), doc: doc, lrn: who.lrn, requesterType: kind,
        requester: kind === 'Parent or guardian' ? who.guardian.name : kind === 'Receiving school' ? opts.school : u.plainName(who),
        relation: kind === 'Parent or guardian' ? who.guardian.rel : kind === 'Receiving school' ? 'Receiving school' : 'Self',
        contact: kind === 'Receiving school' ? 'registrar@receiving-school.example' : who.guardian.phone,
        copies: opts.copies || 1, purpose: opts.purpose, letterFile: doc === 'SF10' ? 'request-letter.pdf' : '',
        submittedAt: at, status: 'Received', history: [{ at: at, by: kind + ' (online)', action: 'Request received' }]
      };
      var t = sub;
      function step(st, action, wd, h) {
        t = u.addWorkingDays(t, wd);
        if (t > today) t = today;
        x.history.push({ at: u.stampAt(t, h || 10, int(0, 59)), by: C.staff.registrar, action: action });
        x.status = st;
        return t;
      }
      if (status !== 'Received') step('Processing', 'Started processing', opts.startAfter == null ? 1 : opts.startAfter);
      if (status === 'Ready for release' || status === 'Released') {
        x.readyAt = u.stampAt(step('Ready for release', 'Marked ready for release (SMS sent)', opts.readyAfter || 1, 15), 15, 0);
      }
      if (status === 'Released') {
        var rel = step('Released', 'Released to ' + (opts.releasedTo || x.requester) + ' (ID checked)', opts.releaseAfter || 1, 9);
        x.releasedAt = u.stampAt(rel, 9, int(0, 40));
        x.releasedTo = opts.releasedTo || x.requester;
      }
      if (status === 'Denied') {
        x.status = 'Denied'; x.denyReason = opts.reason;
        x.history.push({ at: u.stampAt(u.addWorkingDays(sub, 1), 11, 0), by: C.staff.registrar, action: 'Denied', note: opts.reason });
      }
      db.requests.push(x);
    }
    req('COE', g12[2], 'Learner', 'Received', 0, { purpose: 'Scholarship application' });
    req('SF10', grads[0], 'Receiving school', 'Processing', 9, { school: 'A state university (sample)', purpose: 'College admission', startAfter: 1 });
    req('GMC', grads[3], 'Alumni', 'Received', 5, { purpose: 'College admission' });
    req('SF9', cur[5], 'Parent or guardian', 'Processing', 2, { purpose: 'Scholarship application' });
    req('COE', cur[30], 'Learner', 'Ready for release', 3, { purpose: '4Ps / government assistance' });
    req('COC', grads[5], 'Alumni', 'Received', 1, { purpose: 'Employment' });
    req('SF10', grads[7], 'Receiving school', 'Processing', 3, { school: 'A private college (sample)', purpose: 'College admission' });
    req('GMC', grads[1], 'Alumni', 'Released', 12, { purpose: 'College admission', readyAfter: 2 });
    req('COE', g12[9], 'Parent or guardian', 'Released', 8, { purpose: 'Scholarship application' });
    req('SF10', grads[2], 'Receiving school', 'Released', 15, { school: 'A state university (sample)', purpose: 'College admission', readyAfter: 8 });
    req('COC', grads[4], 'Alumni', 'Released', 10, { purpose: 'Employment', readyAfter: 2 });
    req('SF9', grads[6], 'Alumni', 'Denied', 4, { purpose: 'Personal copy', reason: 'Report cards (SF9) are given to learners at the end of each school year. Graduates can request a Certificate of Completion or their SF10 through the receiving school instead.' });
    db.requests.sort(function (a, b) { return a.submittedAt < b.submittedAt ? 1 : -1; });

    /* ---- cases (kept mild on purpose: this is a demo) ---- */
    function kase(cat, status, back, o) {
      var day = u.workingDaysBack(today, back), at = u.stampAt(day, o.h || 16, int(0, 59));
      var c = {
        id: code('C'), code: code('RPT'), category: cat, anonymous: !!o.anonymous, reporterRole: o.role,
        reporter: o.anonymous ? null : o.reporter, what: o.what, when: u.addDays(day, -(o.daysBefore || 0)), where: o.where,
        involvedText: o.involved || '', links: o.links || [], status: 'New', assignedTo: '', createdAt: at,
        actions: [{ at: at, by: o.anonymous ? 'Anonymous (online)' : o.role + ' (online)', type: 'Report received', note: '' }]
      };
      var t = day;
      (o.steps || []).forEach(function (s) {
        t = u.addWorkingDays(t, s[3] || 1);
        if (t > today) t = today;
        c.actions.push({ at: u.stampAt(t, s[4] || 10, int(0, 59)), by: s[1], type: s[0], note: s[2] });
        if (s[0] === 'Intake recorded') { c.status = 'Intake'; c.assignedTo = s[1]; }
        if (s[0] === 'Assessment recorded') c.status = 'Assessment';
        if (s[0].indexOf('Intervention') === 0) c.status = 'Intervention';
        if (s[0].indexOf('Referred') === 0) c.status = 'Referred';
        if (s[0] === 'Case closed') { c.status = 'Closed'; c.closedAt = u.stampAt(t, 15, 0); c.outcome = s[2]; }
      });
      db.cases.push(c);
    }
    var g11 = cur.filter(function (l) { return l.grade === 11; });
    var GC = C.staff.guidance, CPC = C.staff.cpc;
    kase('Bullying', 'New', 0, {
      anonymous: true, role: 'Learner (saw it happen)', where: 'Canteen', daysBefore: 1,
      what: 'A Grade 11 student keeps getting teased about her weight during lunch. Some classmates take her food and laugh. It has happened almost every day this week.',
      involved: 'Some students from Grade 11 (I do not know all their names)'
    });
    kase('Cyberbullying', 'Assessment', 4, {
      role: 'Parent or guardian', reporter: { name: g11[4].guardian.name, contact: g11[4].guardian.phone }, where: 'Online / social media', daysBefore: 2,
      what: 'My child was added to a group chat where edited photos of her are being shared with mean captions. She does not want to go to school.',
      involved: 'Classmates in a group chat', links: [{ lrn: g11[4].lrn, role: 'Affected learner' }],
      steps: [['Intake recorded', GC, 'Called the parent the same day. Learner seen in the guidance office; screenshots kept on file.', 1, 9],
        ['Assessment recorded', GC, 'Bullying under RA 10627 (cyberbullying). Learners who made the group chat identified by the adviser.', 1]]
    });
    kase('Physical violence', 'Intervention', 9, {
      role: 'Teacher or staff', reporter: { name: C.sections[3].adviser, contact: 'Faculty room' }, where: 'School grounds', h: 13,
      what: 'Two Grade 12 learners got into a fistfight after a basketball game during PE. Both had minor scratches; no one needed a hospital.',
      links: [{ lrn: g12[1].lrn, role: 'Involved learner' }, { lrn: g12[6].lrn, role: 'Involved learner' }],
      steps: [['Intake recorded', CPC, 'Both learners brought to the guidance office; first aid given by the school nurse.', 0, 14],
        ['Assessment recorded', GC, 'One-time conflict, not bullying. Both learners admit their part.', 1],
        ['Intervention: Parent/guardian conference', GC, 'Parents of both learners met with the adviser and counselor. Agreement signed.', 2],
        ['Intervention: Counseling', GC, 'Two counseling sessions each on handling anger.', 2]]
    });
    kase('Harassment (Safe Spaces Act)', 'Referred', 13, {
      role: 'Learner (affected)', reporter: { name: u.plainName(g12[11]), contact: g12[11].guardian.phone }, where: 'Outside school', daysBefore: 1,
      what: 'An adult outside the school gate keeps making comments about my body when I go home. I am scared to walk alone.',
      links: [{ lrn: g12[11].lrn, role: 'Affected learner' }],
      steps: [['Intake recorded', GC, 'Learner and mother met. Safety plan: walk home with a classmate, exit at the main gate.', 1],
        ['Assessment recorded', CPC, 'The person is not from the school. Needs barangay and police action.', 1],
        ['Referred to Barangay VAW Desk', CPC, 'Referral letter sent to the barangay; the parent will file the report with the school\'s help.', 1],
        ['Referred to PNP Women and Children Protection Desk', CPC, 'Copy of referral given to the parent.', 1]]
    });
    kase('Bullying', 'Closed', 28, {
      role: 'Teacher or staff', reporter: { name: C.sections[0].adviser, contact: 'Faculty room' }, where: 'Classroom',
      what: 'A learner was being called names and excluded by a group in class. Noticed during group work.',
      links: [{ lrn: g11[11].lrn, role: 'Affected learner' }],
      steps: [['Intake recorded', GC, 'Learner interviewed with the adviser present.', 1],
        ['Assessment recorded', GC, 'Bullying (verbal and social). Three learners involved.', 1],
        ['Intervention: Counseling', GC, 'Counseling for the affected learner and, separately, for the three learners.', 2],
        ['Intervention: Parent/guardian conference', GC, 'Parents informed and met separately.', 3],
        ['Case closed', GC, 'No repeat reported after four weeks of follow-up with the adviser.', 15]]
    });
    db.cases.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });

    /* ---- a little audit history ---- */
    function log(at, role, actor, module, action, target) { db.audit.push({ at: at, role: role, actor: actor, module: module, action: action, target: target }); }
    db.enrollments.forEach(function (e) { e.history.forEach(function (h) { log(h.at, h.by.indexOf('Registrar') === 0 ? 'registrar' : 'public', h.by, 'Enrollment', h.action, e.code); }); });
    db.requests.forEach(function (x) { x.history.forEach(function (h) { log(h.at, h.by.indexOf('Registrar') === 0 ? 'registrar' : 'public', h.by, 'Document requests', h.action, x.code); }); });
    db.cases.forEach(function (c) { c.actions.forEach(function (h) { log(h.at, h.by.indexOf('(online)') > 0 ? 'public' : 'guidance', h.by, 'Cases', h.type, c.code); }); });
    db.audit.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return db;
  };
})(window.App);
