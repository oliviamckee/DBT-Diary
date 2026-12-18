const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 360, height: 740 },
      hasTouch: true,
      isMobile: true,
      offline: true,
    });
    const errors = [],
      network = [];
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.url().startsWith("http")) network.push(r.url());
    });
    const url = pathToFileURL("app/src/main/assets/index.html").href;
    const action = (a) =>
      p
        .locator('[data-act="' + a + '"]')
        .first()
        .click();
    const status = () => p.locator("#updateSummary").textContent();
    const set = (changes) =>
      p.evaluate((changes) => {
        Object.assign(window.state, changes);
        updateStatusChanged();
      }, changes);
    await p.goto(url);
    await p.click("#settings");
    assert.equal(await p.locator("#updateSettings").count(), 0);
    await p.addInitScript(() => {
      window.calls = [];
      window.state = {
        installed: "0.12.0",
        automatic: false,
        available: "",
        checked: 0,
      };
      window.Diary = {
        read: () => localStorage.getItem("fixture") || "",
        write: (text) => {
          localStorage.setItem("fixture", text);
          return true;
        },
        updateStatus: () => JSON.stringify(window.state),
        checkUpdates: (...args) => calls.push(["check", ...args]),
        installUpdate: (...args) => calls.push(["install", ...args]),
        setAutoUpdates: (v) => {
          window.state.automatic = v;
        },
        dismissUpdate: (v) => {
          window.state.dismissed = v;
        },
        acknowledgeUpdate: () => {
          window.state.justUpdated = false;
        },
        openRelease: (...args) => calls.push(["release", ...args]),
      };
    });
    await p.reload();
    await p.click('[data-section="6"] summary');
    const journal = p.locator(".journalSpace textarea");
    await journal.fill("My fictional, unsent draft");
    const saved = await p.evaluate(() => localStorage.getItem("fixture"));
    await p.click("#settings");
    await p.click("#updateSettings");
    assert(!(await p.isChecked("#autoUpdates")));
    assert.deepEqual(await p.evaluate(() => calls), []);
    await action("checkUpdate");
    await set({ checking: true });
    assert.match(await status(), /Checking/);
    await set({ checking: false, failed: true });
    assert.match(await status(), /offline/);
    await set({ failed: false, checked: Date.now() });
    assert.match(await status(), /up to date/);
    await p.check("#autoUpdates");
    assert(await p.evaluate(() => window.state.automatic));
    await p.uncheck("#autoUpdates");
    await set({ available: "0.13.0", downloadable: false });
    assert(!(await p.isVisible("[data-act=installUpdate]")));
    await set({ downloadable: true });
    assert(await p.isVisible("[data-act=installUpdate]"));
    await p.evaluate(() => {
      dirty = true;
      updateStatusChanged();
    });
    assert(!(await p.isVisible("[data-act=installUpdate]")));
    await p.evaluate(() => {
      dirty = false;
      broken = true;
      updateStatusChanged();
    });
    assert(!(await p.isVisible("[data-act=installUpdate]")));
    await p.evaluate(() => {
      broken = false;
      updateStatusChanged();
    });
    await p.screenshot({ path: "outputs/update-example.png" });
    await action("installUpdate");
    await set({ phase: "downloading", progress: 55 });
    assert.match(await status(), /55%/);
    assert(!(await p.isVisible("[data-act=installUpdate]")));
    await p.click("#close");
    assert(!(await p.evaluate(() => canInstallUpdate())));
    await set({ phase: "ready" });
    await action("laterUpdate");
    assert(!(await p.isVisible("#updateHint")));
    await p.click("#settings");
    await p.click("#updateSettings");
    assert(await p.evaluate(() => canInstallUpdate()));
    assert.match(
      await p.locator("#updateActions").textContent(),
      /Install update/,
    );
    for (const phase of [
      "verifying",
      "settings",
      "preparing",
      "confirm",
      "invalid",
    ]) {
      await set({ phase });
      assert(!(await p.isVisible("[data-act=installUpdate]")));
    }
    for (const phase of [
      "blocked",
      "permission",
      "installFailed",
      "storage",
      "failed",
      "ready",
    ]) {
      await set({ phase });
      assert(await p.isVisible("[data-act=installUpdate]"));
    }
    await action("releasePage");
    await p.click("#close");
    await set({
      available: "",
      phase: "",
      installed: "0.13.0",
      justUpdated: true,
    });
    await action("ackUpdate");
    assert(!(await p.isVisible("#updateHint")));
    assert.deepEqual(await p.evaluate(() => calls), [
      ["check"],
      ["install", "0.13.0"],
      ["release"],
    ]);
    assert.equal(
      await p.evaluate(() => localStorage.getItem("fixture")),
      saved,
    );
    await p.reload();
    assert.equal(await journal.inputValue(), "My fictional, unsent draft");
    assert.deepEqual(errors, []);
    assert.deepEqual(network, []);
    console.log(
      "Update UI, opt-in, failure recovery, privacy and draft checks passed",
    );
  } finally {
    await b.close();
  }
})();
