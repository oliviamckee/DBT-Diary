# DBT Coach recovery and migration

## Preserve what is left

1. Keep DBT Coach installed and signed in on the original device. Avoid clearing its storage or reinstalling while investigating. If any unfinished text is still visible, make a private copy before navigating.
2. Look in Journey or the entry history under both the original and intended dates, including the dates immediately before and after midnight. Check for a separate journal entry too. If a therapist already had access, ask whether they can still see the entry.
3. Look for Export in the diary or reports. Prefer saving a PDF to a private local folder if offered. Check the date range, notes, custom items and skills in the result. An emailed report may leave copies in mailboxes. Keep the original report.
4. If the card is missing or the export is incomplete, contact Resiliens through the [DBT Coach support listing](https://play.google.com/store/apps/details?id=co.swasth.dbtcoach). The listing gives info@resiliens.com. Do not include your password or diary text.

### Suggested message

> I lost an in-progress diary card when changing its date before submission. This happened around [local date, time and time zone] on [device and app version]. The original card date was [date] and I changed it to [date]. Can you check for earlier revisions, local drafts, sync records or recoverable backups before I make any changes on this device? Please tell me how to export my full history, including timestamps, custom fields, ratings, skill use and journal notes, preferably in CSV or JSON, through a secure channel.

## What can be moved

[Resiliens describes PDF reports, email summaries and clinician access](https://www.resiliens.com/en/blog/introducing-diya-ai-powered-dbt-coach-update). Its description covers emotions, urges, behaviors, skills, sleep, medication, nutrition and journal entries. A [published study of DBT Coach](https://www.cambridge.org/core/journals/the-cognitive-behaviour-therapist/article/dbt-coach-app-as-an-adjunct-to-a-comprehensive-dbt-programme-for-adolescents-an-acceptability-and-feasibility-study/48B9BD48945B47EB714501A50FD4532D) shows an earlier interface. Menus can differ by version. I could not verify a machine-readable export or recovery of unsubmitted changes.

DBT Diary 0.8 supports encrypted migration batches prepared from reviewed entries. An export from another app needs conversion before it can be opened. There is no automatic connection to DBT Coach. Versions and availability of its export options vary. When the report is unavailable, review the saved entries and each detail panel in Journey. Keep blank values blank. Use the date and local time shown in the original app even when the new diary uses a later rollover.

### How migrated answers work

- Cards and backups preserve the original Coach mood (1–5) and urge (1–10) ratings. Progress and therapist reports combine these with new ratings automatically. Mood maps 1, 2, 3, 4 and 5 to 0, 2.5, 5, 7.5 and 10. Coach urge scores already use 1–10 and appear unchanged. Reports mark converted mood answers with an asterisk or “(rescaled)” in text. Blank answers stay blank.
- Starting with 0.10.0, opening older diaries and backups doubles previous DBT Diary urge ratings from 0–5. This includes earlier versions of cards, drafts, custom 0–5 urges and the three built-in Session Prep urges. A zero remains an explicit No urge. The intensity slider starts at 1. Other ratings, including confidence, keep their original scales.
- The urge labels Avoidance and Spending now map to Avoid or withdraw and Spending impulsively. An action remains separate from an urge. When a card contains both names for one urge, the higher rating counts once and distinct conflicting details stay in a separate written field. Existing Other urge and Other behavior answers remain on earlier cards. For new cards, use Add my own to name what you want to track. Imported Journal entry text opens in the free-response journal. Earlier answers to individual prompts remain separate so they can be shared individually.
- Equivalent emotion labels use the existing feeling names. Additional items are custom fields. Separate notes can hold the time of day, setting, company, trigger, response and event details. An urge response alone does not add a behavior. Frequency is kept with the behavior.
- A journal entry is a written Journal answer. Written answers are excluded from the weekly rating preset. Including all journal entries adds Journal answers only. Notes on other items require separate selection.
- Settings → Open backup previews an encrypted migration batch before import. Existing settings, appointments and prep notes stay in place. The optional draft replacement only appears for a specifically matched draft and requires a separate selection. Use it only after backing up the old draft. Reimporting the same batch is blocked. Ordinary backups still restore as copies.
- For developers, a migration batch uses the standard encrypted format-4 backup (older format-2 files are still accepted) with a top-level `coachBatch` of 1 and a unique, stable `coach` source identifier per completed card. Original-scale mood and urge answers use the normal field ID followed by `~coach`. Prepare only in private local storage. See the synthetic migration test for an example. Never include a patient’s data in the source tree.

## Design references

The [Providence two-sided diary card](https://www.providence.org/-/media/project/psjh/providence/or/files/behavioral-health/dbt-diary-card-fillable.pdf) and [Linehan training materials](https://www.guilford.com/add/linehan7_old/lin-p-orientation-teaching.pdf) informed the separation of highest urges, actions, distress, medication, skill practice, overall skill use and session goals. Weekly summaries replace hand-entered grid cells. Identifying information and signatures are omitted by default. The daily mood and grouped emotions are additions. Compare the settings with your program's specific paper card.

[Linehan’s emotion regulation teaching notes](https://www.guilford.com/add/linehan7_old/lin-p-3teaching.pdf) informed the optional emotion prompts. The time, location, and company fields are additional context. The emoji families and scales are interface choices. [Mindfulness how skills](https://dbt.tools/mindfulness/how.php) describe how to practice observing, describing and participating.

The four core modules and skill names can also be reviewed at [DBT Tools](https://dbt.tools/resources.php). The built-in guides are short original practice notes and do not cover every specialty adaptation.
