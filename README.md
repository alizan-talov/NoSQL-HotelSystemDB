# Hotel booking platform | Midterm project, topic 8
Advanced Databases (NoSQL), RBDNoSQL 2217. This laboratory repository builds a working MongoDB database, not a web application. Names, dates, addresses and prices are synthetic. The simulation clock is 31 Dec 2026. Use a current system clock (at least 2026-12-31); the validators reject future registrations and reviews.

**Scope:** use a fresh disposable deployment. All scripts target **hotel_midterm**. Use only your own local instance or an authorized test cluster. Q10 and the rollback test require transactions: a replica set, even a one-member set, or Atlas. A normal standalone mongod cannot run them. The example uses loopback only. Never commit credentials.

## 1. Prerequisites
- Community Server 8.0.x with replica set support; mongosh 2.5.0, MongoDB Database Tools 100.11.0 (mongoimport). Compass alone does not include every CLI. Add the executables to PATH.
- Node.js 24, npm 11 and the MongoDB driver 6.15.0 locked in package-lock.json. Python 3.12, standard library, only for regeneration. Git for cloning. PowerShell (Windows) or Bash. Work in the extracted repository root, where this README is.
- The test used MongoDB 8.0.5 on a single-node replica set, not Atlas. The local test runtime supplied the CPU list because its Linux sandbox did not expose the standard sysfs file. No server binary is part of this project. Use the stock installer on your computer.

### Local option: create a private demonstration replica set

Use an unused port and a **new, empty** directory outside the repo. Keep this terminal running. Do not expose an unauthenticated instance to the network.

Windows PowerShell, terminal A:
```powershell
$path = Join-Path $HOME 'hotel-rs-midterm'
New-Item -ItemType Directory -Force -Path $path | Out-Null
mongod --dbpath "$path" --port 27019 --bind_ip 127.0.0.1 --replSet hotelRS
```
Bash, terminal A:
```bash
mkdir -p "$HOME/hotel-rs-midterm"
mongod --dbpath "$HOME/hotel-rs-midterm" --port 27019 --bind_ip 127.0.0.1 --replSet hotelRS
```
Terminal B, **once** per new data directory, either shell:
```sh
mongosh "mongodb://localhost:27019/?directConnection=true" --quiet --eval 'rs.initiate({_id:"hotelRS",members:[{_id:0,host:"localhost:27019"}]})'
```
Windows PowerShell 5.1 may strip inner quotes. Instead, open `mongosh "mongodb://localhost:27019/?directConnection=true"`, enter `rs.initiate({_id:"hotelRS",members:[{_id:0,host:"localhost:27019"}]})` inside it, then `exit`. Wait for election. Do not initialize again on restarts. Keep using the same folder and --replSet name.

### Atlas alternative
Skip the local server and initiation commands. Use a private test cluster supporting multi-document transactions, with read/write access for hotel_midterm and your client IP allowed. Replace the following environment variable **in the terminal only** with your own Atlas URI (no database name after the slash; keep the Atlas query parameters). Keep .env out of Git. Do not send the URI in screenshots. For all tools use a URI with no default database path; the commands choose the database explicitly.

## 2. Rebuild on an empty database
Copy the block for your shell. Do not run both. If the database exists, the schema script refuses to run. See section 5 for the explicit reset. Insist on a primary before starting. The supplied JSON files already match the generator, so you can skip the Python line for an offline import.

### Windows PowerShell
```powershell
$env:MONGODB_URI='mongodb://localhost:27019/?replicaSet=hotelRS'
function m($file) {
  mongosh --norc --quiet "$env:MONGODB_URI" --file $file
  if ($LASTEXITCODE -ne 0) { throw "Failed: $file" }
}
mongosh --quiet "$env:MONGODB_URI" --eval 'db.hello().isWritablePrimary'
# Check that the command above prints true.
npm ci
m schema/create_collections.js
py -3.12 data/generate.py
mongoimport --uri "$env:MONGODB_URI" --db hotel_midterm --collection bookings --file data/bookings.json --jsonArray --stopOnError
if ($LASTEXITCODE -ne 0) { throw "Import failed" }
m data/import.js
m tests/verify.js
```
If the Python launcher is missing, use `python data/generate.py`. With a blocked npm.ps1 use `npm.cmd ci`.

### Bash
```bash
export MONGODB_URI='mongodb://localhost:27019/?replicaSet=hotelRS'
m(){ mongosh --norc --quiet "$MONGODB_URI" --file "$1"; }
mongosh --quiet "$MONGODB_URI" --eval 'db.hello().isWritablePrimary'
# Expect true.
npm ci
m schema/create_collections.js
python3 data/generate.py
mongoimport --uri "$MONGODB_URI" --db hotel_midterm --collection bookings --file data/bookings.json --jsonArray --stopOnError
m data/import.js
m tests/verify.js
```

The Python generator uses seed 2508 and the fictional A3 fixtures in data/samples. Hotel H-041 also receives new reviews, so the generator recomputes its initial summary. Bookings use Extended JSON dates and mongoimport. The other four collections use EJSON.parse with relaxed:false and insertMany in data/import.js. The driver preserves Int32 money/score, Date timestamps and Double averages. Stop on any error. Initial totals: 24 hotels, 480 rooms, 1,200 guests, 4,800 bookings and 800 reviews. Expected audit: five missing-parent counts of zero and PASS. For reproducible query screenshots, start at this point.

## 3. Run the ten files, in order, once
The function m above is a shortcut for mongosh. Use the same terminal. The scripts use a fixed, fictional guest identity and dates, not authentication or a production clock.

```sh
m tests/reject.js
m tests/rollback.js
m queries/midterm/q01_register.js
m queries/midterm/q02_rank.js
m queries/midterm/q03_availability.js
m queries/midterm/q04_confirm.js
m tests/overlap.js
m queries/midterm/q03_availability.js
m queries/midterm/q05_history.js
m queries/midterm/q06_price.js
m queries/midterm/q07_cancel.js
m queries/midterm/q03_availability.js
m queries/midterm/q08_reviews.js
m queries/midterm/q09_policy.js
m queries/midterm/q10_republish.js
```

For an automated run use **m tests/demo.js instead of the entire block** on a fresh import. It executes all ten files, checks state transitions and runs the final audit. The fixed IDs, old-price filters and review preconditions make the writes deliberately single-use. After manual execution set AFTER_DEMO to 1 before verify.js to skip the original count assertions (unset it after that). Expect 1,202 guests, 4,801 bookings, 800 reviews, no orphans and a corrected H-041 rating of 720/170. The negative tests catch only their expected failures.

| File | Workload | What to observe |
|---|---|---|
| Q01 | O10 | Two unique emails via insertMany. |
| Q02 | O3 | Astana, embedded average above four, descending with deterministic ties. |
| Q03 | O2 | One, zero, one. Room 305 sleeps two. Checkout is exclusive. |
| Q04 | O1 | Guest and quoted offer checked before insertOne. 64,000 KZT. |
| Q05 | O5 | Two trips at the quoted rate, newest first. |
| Q06 | O11 | 38,000 live versus 32,000 on the receipt. |
| Q07 | O4 | One cancellation. The partial index releases both nights. |
| Q08 | O8 | Three recent positive reviews with selected and excluded terms. |
| Q09 | O6 | One hotel document returns 14:00, 12:00 and 24 hours. |
| Q10 | O7 | Replace an existing verified review, keeping one publication per eligible trip. The delete, insert and rating correction commit or abort together. |

Q10 is a correction to publication, not a second vote. If a write fails, withTransaction rolls back the delete and replacement. tests/rollback.js tries an invalid average and verifies both collections before Q10. Booking.stay is a receipt, not a synchronized copy of the price. The imports are offline; do not expose partially imported collections to readers. Application code must still control immutable IDs, guest authorization and valid status transitions. Q04 protects against overlap but does not serialize concurrent room edits with offer validation. Q07 uses the fixed H-041 policy for this fixture, not a general refund engine.

## 4. Run the driver on another clean import
After a reset, repeat section 2. Run **instead of Q01 and Q02**:
```sh
node app/demo.js
```
It performs the same insertMany and sorted find using process.env.MONGODB_URI. Expect two IDs and three hotel rows. No .env loader unless you explicitly run node --env-file=.env app/demo.js. Continue with Q03 or reset. Do not register the same IDs twice.

## 5. Reset only the disposable classroom database
**Destructive:** the following deletes all data in hotel_midterm on the URI you selected. Check that it is your own isolated test instance. No other database is targeted. Then rerun section 2. Keep the URI and function m in this terminal.
 
PowerShell:
```powershell
$env:RESET_DEMO='hotel_midterm'
m tests/reset.js
Remove-Item Env:RESET_DEMO
```
Bash:
```bash
RESET_DEMO=hotel_midterm m tests/reset.js
```

For a short live run on a new import use Q03, Q04 and repeat Q03. To redo ONLY those steps, `m tests/restore.js` removes the specific demo booking and reverses Q06's price if necessary. It is not a full rebuild. If you want the overlap test, run Q01 before Q04 because the test uses its new account. Error 11000 on the room-night index means another confirmed stay shares a night. Error 11000 on _id instead usually means you replayed Q04. Error 121 on a positive test indicates invalid types or values. Error 20 on Q10 usually means a standalone server.

## 6. Repository map and evidence
- docs/a3: original relationship diagrams and their Graphviz sources. docs/midterm: report, six defense slides in PDF, diagram sources, full-size terminal screenshots.
- schema/create_collections.js: all five collection validators, partial multikey constraint and supporting indexes.
- data/: deterministic Python generator, Extended JSON files, input samples and insertMany loader.
- queries/midterm: one mongosh file per question. app/demo.js: Node.js read and write. tests/: integrity audits, failure tests, walkthrough and guarded reset.
- In the code, operations are numbered O1 to O11 as in Assignment 3. Q01 to Q10 identify the runnable files, not the original workload order.

No service password or live connection string belongs in this repository. Keep .env.example as a placeholder. For the defense use the actual scripts and explain your own changes in the AI usage section.


## 7. Rehearsal and evidence
- Before the live demonstration, import a clean seed and leave it alone. Slides use Q03 and Q04. The four-command live path is in the root file DEFENSE_RU.md. If you need to rehearse the automated route, use a fresh rebuild for the actual demo.
- Tests read from the repository root. Windows: do not use Git Bash line continuations inside PowerShell. The two sets of rebuild commands are independent.
- The report contains clickable sources in the first section. Full-size output screenshots come from individual mongosh files run in order and a separate Node process on a clean import. Opening the terminal screenshots does not run the queries.
- A3 policy and price use KZT, simulated Kazakhstan local nights use UTC+05. ISODate instants use UTC. The demo assumes fixed input dates rather than the current date. The email/name fixtures are fictional and example.com is reserved for illustrations.
- No instructor comments were supplied. Reconcile the schema against any feedback before submission. Replace the PDF cover details, instructor amendments and final AI contribution fields with actual information. Rename the report as required by the LMS brief and update the copy under docs/midterm. Use your own accessible repository. Do not commit .env, local database files or node_modules.

### Fast verification with the supplied JSON (Bash)
After configuring MONGODB_URI and running npm ci on a clean instance:
```bash
bash tests/check.sh
```
This creates the schema and imports data, runs the audit and changes the data via the complete walkthrough. It never calls dropDatabase. Run the guarded reset if you need to start over. Do not follow this path after section 2 without first resetting.
