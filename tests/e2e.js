/* End-to-end check of every demo flow, in a real (headless) Chrome.
   Run:  npm install   (once), then   npm test   or   node tests/e2e.js [screenshot-folder]
   Uses the Google Chrome already installed on the computer (no browser download).
   PLAYWRIGHT_PATH can point at another copy of the Playwright package. */
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.resolve(process.argv[2] || path.join(ROOT, 'tests', 'shots'));
const PORT = Number(process.env.PORT) || 8091;
fs.mkdirSync(SHOTS, { recursive: true });

let pass = 0, fail = 0;
function check(cond, msg) { if (cond) { pass++; console.log('PASS ' + msg); } else { fail++; console.log('FAIL ' + msg); } }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.md': 'text/plain' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:' + PORT + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // js/school-local.js is optional (see the README): a missing one is not an error
  page.on('console', m => { if (m.type() === 'error' && !/school-local\.js$/.test(m.location().url || '')) errors.push(m.text()); });

  const go = async (hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(120); };
  const role = async (r) => { await page.selectOption('#roleSel', r); await page.waitForTimeout(120); };
  const shot = async (name) => page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true });
  const text = async () => page.innerText('#main');
  const db = async () => page.evaluate(() => window.App.store.db);
  const modalSave = async () => { await page.click('.modal-actions .btn.primary, .modal-actions .btn.danger'); await page.waitForTimeout(120); };

  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/');
  await page.waitForSelector('.service-grid');
  let d = await db();
  check(d.learners.filter(l => l.status === 'Enrolled').length === 121, 'seed: 121 enrolled learners (120 + 1 transferee via eServices)');
  check(d.enrollments.length === 8 && d.requests.length === 12 && d.cases.length === 5, 'seed: 8 pre-registrations, 12 requests, 5 cases');
  check(d.learners.every(l => l.lrn.startsWith('999999')), 'seed: every LRN is a visibly fake 999999… number');
  const school = await page.evaluate(() => window.App.config.school);
  const eyebrow = (await page.innerText('.hero .eyebrow')).toLowerCase(); // innerText follows the CSS uppercase
  check((await page.innerText('#brandName')) === school && eyebrow.includes(school.toLowerCase()), 'header + home page: show the school from the settings (' + school + ')');
  await shot('01-home');

  /* ---- A. public enrollment ---- */
  await go('#/enroll');
  await page.check('input[name=type][value=transferee]');
  await page.selectOption('#f-grade', '12');
  await page.selectOption('#f-prog', 'ABM');
  await page.click('.btn.primary.big'); // empty submit must be refused
  check((await page.innerText('#ferr')).includes('required'), 'enroll: empty form is refused with a message');
  await page.fill('#f-lrn', '999999700001');
  await page.selectOption('#f-sex', 'F');
  await page.fill('#f-last', 'Testcase');
  await page.fill('#f-first', 'Maria Demo');
  await page.fill('#f-mid', 'Sample');
  await page.fill('#f-birth', '2009-03-14');
  await page.selectOption('#f-brgy', await page.evaluate(() => window.App.config.homeBrgy));
  await page.fill('#f-street', 'Purok 3');
  await page.fill('#f-gname', 'Rosa Testcase');
  await page.selectOption('#f-grel', 'Mother');
  await page.fill('#f-gphone', '0900-555-0101');
  await page.fill('#f-ls', 'Sample Private School');
  await page.check('input[name=consent]');
  await shot('02-enroll-form');
  await page.click('.btn.primary.big');
  await page.waitForSelector('#sentCode');
  const enrCode = (await page.innerText('#sentCode')).trim();
  check(/^ENR-[A-Z2-9]{6}$/.test(enrCode), 'enroll: got tracking code ' + enrCode);
  await go('#/track/' + enrCode);
  check((await text()).includes('Being checked') && (await text()).includes('TESTCASE'), 'track: family sees the pre-registration status');

  /* ---- B. registrar verifies and enrolls ---- */
  await role('registrar');
  await go('#/enrollments');
  await page.click('tr:has-text("' + enrCode + '")');
  await page.click('#aStart');
  await page.check('[data-req="0"]');
  await page.check('[data-req="1"]');
  await page.click('#aVerify');
  check((await text()).includes('Choose a section'), 'registrar: verified, now asks for a section');
  await page.selectOption('#aSec', '12-ABM');
  await shot('03-enrollment-detail');
  await page.click('#aEnroll');
  await page.waitForSelector('.toast.ok');
  d = await db();
  const newL = d.learners.find(l => l.lrn === '999999700001');
  check(newL && newL.sectionId === '12-ABM' && newL.via === 'eservices', 'enter once: learner record created in 12 – ABM from the pre-registration');
  check(d.grades['999999700001'] && d.grades['999999700001'].length === 1, 'enter once: an empty grading sheet was added for the new learner');
  await go('#/masterlist');
  await page.selectOption('#mlSec', '12-ABM');
  await page.fill('#mlQ', 'testcase');
  await page.waitForTimeout(100);
  // innerText follows CSS text-transform, so stamps and headings come back in capitals: compare case-insensitively
  check((await text()).includes('TESTCASE, Maria Demo S.') && /via eservices/i.test(await text()), 'master list: new learner shows with the "via eServices" stamp');
  await shot('04-masterlist');
  await go('#/lis');
  check((await text()).includes('999999700001'), 'LIS export: new learner listed');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#lisDl')]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  check(csv.includes('999999700001') && csv.includes('TESTCASE'), 'LIS export: CSV download holds the learner');
  await role('public');
  await go('#/track/' + enrCode);
  check((await text()).includes('You are enrolled') && (await text()).includes('12 – ABM'), 'track: family sees "enrolled" and the section');

  /* ---- C. document request ---- */
  d = await db();
  const grad = d.learners.find(l => l.status === 'Graduated');
  await go('#/request');
  await page.check('input[name=kind][value="Graduate / alumni"]');
  await page.fill('#r-lrn', grad.lrn);
  await page.fill('#r-birth', grad.birth);
  await page.click('#rFind');
  check((await page.innerText('#rFound')).includes('Record found'), 'request: LRN + birthdate finds the graduate\'s record');
  await page.selectOption('#r-doc', 'COE');
  await page.fill('#r-contact', '0900-555-0202');
  await page.check('input[name=consent]');
  await page.click('.btn.primary.big');
  check((await page.innerText('#rerr')).includes('Certificate of Enrollment is only for'), 'request: a graduate asking for a Certificate of Enrollment is stopped');
  await page.selectOption('#r-doc', 'COC');
  await page.selectOption('#r-purpose', 'Employment');
  await page.click('.btn.primary.big');
  await page.waitForSelector('#sentCode');
  const docCode = (await page.innerText('#sentCode')).trim();
  check(/^DOC-/.test(docCode), 'request: got tracking code ' + docCode);
  await role('registrar');
  await go('#/requests');
  const overdueTab = await page.innerText('.tab[data-t=overdue] .count');
  check(+overdueTab >= 2, 'requests: overdue tab shows ' + overdueTab + ' overdue (RA 11032 clock)');
  await shot('05-requests');
  await page.click('tr:has-text("' + docCode + '")');
  await page.click('#aStart');
  await page.click('a:has-text("Prepare the document")');
  await page.waitForSelector('.doc');
  const cert = await page.innerText('.doc');
  const gradUpper = (grad.first + ' ' + grad.middle.charAt(0) + '. ' + grad.last).toUpperCase();
  check(cert.includes(gradUpper) && cert.includes('Senior High School program'), 'certificate: pre-filled from the record (' + gradUpper + ')');
  await shot('06-certificate');
  await page.click('#pBack');
  await page.waitForSelector('#aReady');
  await page.click('#aReady');
  await page.click('#aRelease');
  await modalSave();
  d = await db();
  const rq = d.requests.find(x => x.code === docCode);
  check(rq.status === 'Released' && rq.readyAt && rq.releasedAt, 'request: processed, ready, released');
  await go('#/releaselog');
  check((await text()).includes(docCode), 'release log: lists the released request');

  /* ---- D. anonymous case report ---- */
  await role('public');
  await go('#/report');
  await page.fill('#c-what', 'Demo report: a classmate is being teased every day at the canteen.');
  await page.click('.btn.primary.big');
  await page.waitForSelector('#sentCode');
  const rptCode = (await page.innerText('#sentCode')).trim();
  d = await db();
  const kase = d.cases.find(c => c.code === rptCode);
  check(kase && kase.anonymous && kase.reporter === null, 'report: stored as anonymous with no reporter');
  for (const r of ['adviser', 'registrar', 'admin', 'public']) {
    await role(r);
    await go('#/cases/' + kase.id);
    check((await text()).includes('Restricted') && !(await text()).includes('teased every day'), 'privacy: ' + r + ' cannot open the case file');
  }
  await role('adviser');
  await go('#/cases/' + kase.id);
  await shot('07-restricted-for-adviser');
  await role('guidance');
  await go('#/cases/' + kase.id);
  check((await text()).includes('teased every day'), 'guidance: can open the case file');
  await page.click('#aIntake'); await page.fill('#mNote', 'Talked to the adviser; learner identified.'); await modalSave();
  await page.click('#aAssess'); await page.fill('#mNote', 'Verbal bullying.'); await modalSave();
  await page.click('#aInter'); await page.fill('#mNote', 'Counseling session held.'); await modalSave();
  await shot('08-case-file');
  await page.click('#aClose'); await page.fill('#mNote', 'No repeat after follow-up.'); await modalSave();
  d = await db();
  check(d.cases.find(c => c.code === rptCode).status === 'Closed', 'guidance: intake → assessment → intervention → closed');
  await go('#/casereport');
  const rep = await text();
  check(!/999999\d{6}/.test(rep) && !/[A-Z]{3,}, [A-Z][a-z]/.test(rep) && !rep.includes('teased'), 'case summary: no LRNs, no names, no report text');
  await role('admin');
  await go('#/audit');
  await page.selectOption('#auM', 'Cases');
  const au = await text();
  check(au.includes(rptCode) && !au.includes('teased'), 'audit log: records the case code only');
  await role('public');
  await go('#/track/' + rptCode);
  const tr = await text();
  check(tr.includes('Closed') && !tr.includes('teased') && !tr.includes('Counseling'), 'track: reporter sees the stage only, no details');

  /* ---- E. adviser: attendance and grades ---- */
  await role('adviser');
  await page.selectOption('#secSel', '11-ACA');
  await page.waitForTimeout(100);
  await go('#/attendance');
  const today = await page.evaluate(() => window.App.u.today());
  const schoolDay = await page.evaluate(() => window.App.u.isSchoolDay(window.App.u.today()));
  await page.click('#atAll');
  await page.click('.seg >> nth=1 >> button[data-s=A]');
  await page.click('#atSave');
  await page.waitForSelector('.toast.ok');
  d = await db();
  const sheetDate = await page.inputValue('#atD');
  const sheet = d.att[sheetDate] && d.att[sheetDate]['11-ACA'];
  check(sheet && Object.values(sheet).filter(v => v === 'A').length >= 1 && Object.values(sheet).every(v => v), 'attendance: sheet for ' + sheetDate + (schoolDay ? ' (today)' : '') + ' saved with marks for everyone');
  await shot('09-attendance');
  await go('#/grades');
  await page.fill('.gin >> nth=0', '88');
  await page.fill('.gin >> nth=1', '91');
  await page.click('#grSave');
  await page.waitForSelector('.toast.ok');
  d = await db();
  const first2 = d.learners.filter(l => l.sectionId === '11-ACA' && l.status === 'Enrolled').sort((a, b) => a.sex !== b.sex ? (a.sex === 'M' ? -1 : 1) : (a.last + a.first).localeCompare(b.last + b.first)).slice(0, 2);
  const g = first2.map(l => d.grades[l.lrn].find(b => b.sem === 'Y').subjects[0].q[2]);
  check(g[0] === 88 && g[1] === 91, 'grades: Q3 saved (88, 91) into the learners\' records');
  await page.fill('.gin >> nth=2', '120');
  await page.click('#grSave');
  await page.waitForSelector('.toast.bad');
  check(true, 'grades: 120 is refused');
  await shot('10-grades');
  const other = d.learners.find(l => l.sectionId === '12-HUMSS');
  await go('#/learner/' + other.lrn);
  check((await text()).includes('not in your advisory class'), 'adviser: cannot open a learner from another section');
  await go('#/print/sf9/' + first2[0].lrn);
  const sf9 = await page.innerText('.doc');
  check(/report card/i.test(sf9) && /attendance/i.test(sf9) && sf9.includes('88'), 'SF9: report card prints with the new Q3 grade and attendance');
  await shot('11-sf9');
  await role('registrar');
  const g12 = d.learners.find(l => l.sectionId === '12-TVL');
  await go('#/print/sf10/' + g12.lrn);
  const sf10 = await page.innerText('.doc');
  check((sf10.match(/Grade 1[12] · S\.Y\./gi) || []).length === 4, 'SF10: permanent record shows all four semesters of a Grade 12 learner');

  /* ---- F. reset ---- */
  await role('admin');
  await go('#/settings');
  await page.click('#stReset');
  await modalSave();
  d = await db();
  check(d.enrollments.length === 8 && !d.learners.some(l => l.lrn === '999999700001'), 'reset: back to the starting sample');

  /* ---- G. phone layout ---- */
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pp = await phone.newPage();
  pp.on('pageerror', e => errors.push('phone: ' + e.message));
  await pp.goto(BASE + '#/');
  await pp.waitForSelector('.service-grid');
  await pp.screenshot({ path: path.join(SHOTS, '12-phone-home.png'), fullPage: true });
  for (const h of ['#/', '#/enroll', '#/request', '#/report', '#/track']) {
    await pp.evaluate(x => { location.hash = x; }, h);
    await pp.waitForTimeout(120);
    const over = await pp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(over <= 0, 'phone: ' + h + ' fits the screen (no sideways scroll)');
  }
  await pp.evaluate(() => { location.hash = '#/enroll'; });
  await pp.waitForTimeout(150);
  await pp.screenshot({ path: path.join(SHOTS, '13-phone-enroll.png'), fullPage: true });
  await phone.close();

  /* ---- H. opens from file:// too (double-click index.html) ---- */
  const fpage = await ctx.newPage();
  fpage.on('pageerror', e => errors.push('file: ' + e.message));
  await fpage.goto('file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/'));
  await fpage.waitForSelector('.service-grid');
  check(await fpage.evaluate(() => !!(window.App.store.db && window.App.store.db.learners.length)), 'file://: opens by double-click and has its sample data');

  check(errors.length === 0, 'no JavaScript errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  server.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(2); });
