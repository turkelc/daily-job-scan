# Sheet schema

Tab names are set in `apps-script/Config.gs` (`CONFIG.SHEETS`) and in the agent
prompt. Columns are matched by header text, so keep the headers as below.

## `companies` (edited by hand; `Atlas.gs` appends new rows)

| Header | Notes |
|---|---|
| company | Required |
| careers_page | Optional. An ATS URL here is used if job_source has no fetchable source |
| note | Free text. A note saying "duplicate" makes the agent skip the row |
| job_source | Optional. `type: url`, several separated by ` | `. Text after the URL is ignored |
| detected_source | Written by `Discover.gs` (weekly), never by hand. Same format as job_source, or `none (checked <date>)` |

`Atlas.gs` (weekly) appends companies from the Israel Startup Atlas export (`CONFIG.ATLAS_URL`) and never changes or deletes existing rows:

| Column | Filled with |
|---|---|
| company | `name` |
| careers_page | `careers_url`, may be empty |
| note | `Atlas: <last_round_type>, <last_round_date>` |
| job_source | `job_source`; when empty, Discover.gs looks for it on the careers page |

A company is skipped when its name matches an existing row (ignoring case, spaces, punctuation and a trailing Ltd / Inc / LLC), or when the domain of its `careers_url` or `website` matches the domain of a row's `careers_page` or `job_source`. Subdomains count as the same domain. Hosts shared by many companies (Greenhouse, Comeet, LinkedIn, ...; `SHARED_DOMAINS` in `Atlas.gs`) are not compared.

Fetchable `type`s and the URL they expect:

| type | Example |
|---|---|
| greenhouse | `https://boards-api.greenhouse.io/v1/boards/<slug>/jobs` (also for boards shown on `job-boards.eu.greenhouse.io`) |
| lever | `https://api.lever.co/v0/postings/<slug>` or `api.eu.lever.co` |
| ashby | `https://api.ashbyhq.com/posting-api/job-board/<slug>` |
| workable | `https://apply.workable.com/<slug>/` |
| breezy | `https://<slug>.breezy.hr/` |
| smartrecruiters | `https://careers.smartrecruiters.com/<Company>` |
| workday | `https://<tenant>.wd<N>.myworkdayjobs.com/<site>` (searched for "Israel") |
| amazon | `https://www.amazon.jobs/en/search.json?loc_query=Israel` |
| comeet-api | `https://www.comeet.co/careers-api/2.0/company/<uid>/positions?token=<token>` (found by Discover.gs; the token is embedded in the company's careers page) |

Any other label (e.g. a plain `comeet: <board link>`) is left to the agent, unless Discover.gs finds the Comeet API token for that company.

## `people` (edited by hand)

| Header | Used by | Notes |
|---|---|---|
| name | all | Must match `person` in `postings` |
| email | Mail.gs | Where that person's mail goes |
| active | all | `yes` / `no` |
| admin | Mail.gs | `yes` for the owner: gets the unreadable-company list and the sheet link |
| cv_source | agent | `drive folder: <id>`, `drive file: <id>`, a Drive link, or `-` |
| profile | agent | Background in plain text |
| target_roles | agent | Roles and level that fit |
| exclusions | agent | Roles to leave out |
| special_rules | agent | Any extra rule, e.g. how to fill `cv` or a tag to add to `reason` |
| notes | — | Free text |

## `postings` (append-only, written by the agent)

`date | company | title | link | person | location | cv | reason | link_status`

`date` is `YYYY-MM-DD` text. Mail.gs sends the rows whose `date` is today.
`link_status` is `open` when written; older rows may say `closed (…)` or `unverified (…)` after a manual link check.

## `scan_log` (append-only, written by the agent)

`date | unreadable_companies` — one row per run.

`unreadable_companies` is `<list>; not checked today: N companies`, e.g. `Wix, Artlist (Comeet); not checked today: 98 companies` or `-; not checked today: 98 companies`:

- `<list>`: companies the agent tried in that run and could not read, or `-` if there were none.
- `N`: companies not covered by `fetch_coverage` that were not tried in that run. The agent browses one fifth of them per day (row number in `companies` mod 5 = days since 2026-01-01 mod 5), so each comes up every five days.

Mail.gs emails only `<list>` to the admin. Older rows have just the list, without the `not checked today` part.

## `raw_postings` (rewritten daily by Fetch.gs)

`date | company | title | location | link | source`

## `fetch_coverage` (rewritten daily by Fetch.gs)

`date | company | source | url | status | total_postings | israel_postings | error`

`status` is `ok`, `empty` (the board answered but listed nothing, which usually means a wrong or retired board) or `error`. Only `ok` counts as covered for the agent.
