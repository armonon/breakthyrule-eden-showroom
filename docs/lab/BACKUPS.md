# The shop's nightly backup

- `netlify/functions/nightly-backup.mjs` wakes every hour at 23 past and copies the shop's records once a day (UTC) into the Netlify Blobs store
  `garment-lab-backups`; `server/lab/nightly.mjs` has the rules. 30 days are kept. Sign-in records and counters are not copied.
- It protects against a bug or a mistake that damages orders. It lives in the same Netlify account, so it does **not** protect
  against losing that account: the owner's download (studio, Launch settings) kept somewhere else does that.
- Whether it ran: Netlify, Functions, `nightly-backup`, the log line `Nightly backup: {"state":"done",…}`.
- A day is only written down once every copy is seen in the store. (The first two runs, 24 and 25 December 2026, kept nothing: `#` in a record name was dropped by the storage client. Their lists are under `day/` and mean nothing.)
- Putting records back: `restore({ live, kept, day: '2026-12-24', prefix: 'orders/' })` with the two stores opened as in the function. By
  default it writes only records that are missing; `onlyMissing: false` also overwrites live ones. Download a backup first.
