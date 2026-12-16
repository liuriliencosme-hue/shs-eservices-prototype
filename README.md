# SHS eServices prototype

**Live demo:** [liuriliencosme-hue.github.io/shs-eservices-prototype](https://liuriliencosme-hue.github.io/shs-eservices-prototype/)

A clickable prototype of online services for a public senior high school in the Philippines:

- **Enrollment.** Families pre-register online and the registrar verifies. Once enrolled, the learner
  is added to the master list automatically, so nobody types the same data twice.
- **Document requests.** Form 137 (SF10), report card copies and certificates. Each request gets a
  tracking code and runs on the RA 11032 processing clock, so overdue ones show up in red.
- **Case reporting.** Learners, parents or staff report bullying, harassment or abuse, anonymously if
  they want. Only Guidance / the Child Protection Committee can open a case file.

All three sit on top of a light stand-in for the school's own records system (master list, attendance,
grades), to show where they plug in.

> **Everything here is sample data.** The school, its town and every person in it are made up. LRNs
> start with `999999` and phone numbers with `0900-555`. It isn't connected to any real school or DepEd
> system, so don't type in real learner data.

## Try it
1. Open the live demo, or download the repo and double-click `index.html` (Chrome or Edge).
   No install, no server, no internet needed.
2. Pick a role under **Viewing as** (top right): Learner / Parent, Class Adviser, Registrar,
   Guidance / CPC or Admin. There are no passwords; the switcher is just for the demo.
3. Data stays in your browser. **Reset sample data** (in the footer) puts everything back.

## Walkthrough (about 10 minutes)
Reset first. Start as **Registrar** on the **Master list**: that's the stand-in for the school's records system.

1. **Enrollment, entered once**
   - As **Learner / Parent**: open Enroll, pick *Transferee*, Grade 12, ABM. Fill it in and press Send.
     Note the ENR code.
   - Switch to **Registrar**, open Enrollment and click the new row. Click *Start verification*, tick
     both requirements, then *Mark verified*. Choose 12 – ABM and click *Enroll learner*.
   - Open the Master list → 12 – ABM. The learner is there, stamped **via eServices**.
   - Open *Export for LIS* and click *Download CSV*: everything needed for LIS encoding, in one file.
2. **Document request, on the clock**
   - Open **Document requests**: two are already **overdue** under RA 11032, and the dashboard shows it too.
   - Open one, click *Start processing*, then *Prepare the document*. The certificate is filled in
     from the record. Then *Mark ready* (the text message is simulated) and *Release*.
3. **A concern reported in confidence**
   - As **Learner / Parent**: Report a concern, anonymous, then Send.
   - Switch to **Class Adviser** and open Cases: **Restricted**. Same for the Registrar and the Admin.
   - Switch to **Guidance / CPC**. The new report waits for intake. Record intake, then assessment,
     then an intervention.
   - Open the *Case summary*: counts only, no names.

## What's real, what's sample
| Works in the prototype | Sample, or not built yet |
|---|---|
| Every screen, button and status flow | All names, places and records are invented |
| Role restrictions (cases only for Guidance / CPC) | No real logins or passwords |
| RA 11032 working-day clock (holidays skipped) | Which documents count as "simple" or "complex" (a school's Citizen's Charter decides) |
| Grade 11 = Strengthened SHS Curriculum, Grade 12 = old strands | Sections, subject loads and the school calendar |
| Printable report card, Form 137 and certificates (watermarked) | Not the official DepEd forms; no real SMS; uploaded files aren't stored |

## Demo it with a real school's details
Copy `js/school-local.example.js` to `js/school-local.js` and fill it in, then click **Reset sample
data**. That file is git-ignored, and the page only loads it when it runs on your own computer, so
the public site keeps the made-up school.

## Run the tests
Needs Node.js and Google Chrome.

```
npm install
npm test
```

45 checks drive every flow above in headless Chrome: enrollment, document requests, case privacy for
each role, attendance and grades, printouts, phone layout, and opening by double-click (`file://`).
Screenshots go to `tests/shots/`.

## Files
- `index.html`: the page
- `css/app.css`: the look (the reasons for each choice are at the top of the file)
- `js/data.js`: school settings, subject loads and the sample-data generator
- `js/store.js`: saving in the browser, lookups, calculations
- `js/views-*.js`: the screens; `js/print.js`: the printable documents; `js/app.js`: roles and navigation
- `js/school-local.example.js`: template for a real school's details (local demos only)
- `tests/e2e.js`: the end-to-end checks

Plain HTML, CSS and JavaScript: no framework and no build step, so it also runs straight from a folder.

## Made by
Liuri Lien Cosme, for a capstone project.
