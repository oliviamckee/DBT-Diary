# Help improve DBT Diary

A good suggestion can be as small as a confusing label or an extra tap. Tell us what you wanted to do and what would make it easier. Ideas, bug reports, accessibility feedback, documentation and pull requests are welcome.

## Keep personal data out of GitHub

Issues, pull requests and attachments are public. Reproduce the issue with a new fictional card. Please leave out patient details, account identifiers, clinic information, device IDs, private notes, real screenshots, backups, passwords and signing files. If you find a security problem, avoid publishing steps that expose anyone’s data. Use GitHub private vulnerability reporting if available.

## Before a pull request

- Describe the change and how you tested it. For visible changes, include a screenshot using invented data.
- Keep the app usable offline. Avoid external services, tracking, embedded secrets and automatic sharing.
- Preserve field IDs, existing answers, version history and explicit zeros. Add a migration test if you change what is stored.
- Check light and dark themes, touch and keyboard interaction, narrow screens, and the report preview. Verify that unselected answers never reach exports.

## Build and test

Run npm ci with Node 24. Run npm run desktop to make outputs/DBT-Diary.html and the bundled font notice. Run npm test with Chrome installed. Run npm run writing to check long journal entries during keyboard resizing and mid-entry edits. Run npm run walkthrough to test touch interaction, a synthetic year of cards, restored versions and narrow to wide layouts in both themes. Run npm run care to check Daily care imports with simulated Android replies. Run npm run report to test selection privacy, exported content and print layout and create a fictional sample in output/pdf/. The tests use synthetic data in temporary profiles. Set SOURCE=1 to test the separate WebView assets in Chrome. The tests cover date changes, same-day drafts, zero mood, reload, rollover, version recovery, customization, progress, selective export, encrypted restore, password failure, conflicting writes and narrow screens.

On Windows, run ./build.ps1 in PowerShell with Android SDK platform 35, build-tools 35.0.0 and JDK 17. Set ANDROID_HOME and JAVA_HOME if needed. Keep signing/ private and securely backed up to sign future updates. Never include it in a release. Test on Android before distributing. Preserve existing field IDs and the ordering of built-in field definitions when evolving the data format. New built-ins should be appended or introduced with a tested migration.

## Testing and publishing Android updates

Run `npm run updates` for the simulated update flow and `./verify-updates.ps1` for the signed Android build and Java tests. The first Java test run downloads a hash-checked JSON test dependency. Add `-Live` to verify the latest public APK download without installing it.

An update needs a higher integer version code and a higher three-part version name. Use the same application ID and signing key. Publish a stable release with a matching tag such as `v0.12.0` and the uploaded asset named `DBT-Diary.apk`. The native updater requires GitHub’s SHA-256 asset digest. Keep network loads blocked in both WebViews. Forks must choose their own package ID, release repository and signing key.

Run `node screenshots.cjs` to regenerate the README images with a synthetic week. No personal data is needed.

By submitting a contribution, you agree to license it under the [Apache License 2.0 with the Commons Clause v1.0](LICENSE). Retain the credit in [NOTICE](NOTICE) and identify any third-party material and its license.
