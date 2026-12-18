const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  require("node:child_process").execFileSync(process.execPath, ["desktop.cjs"]);
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 360, height: 775 },
      isMobile: true,
      hasTouch: true,
      colorScheme: "dark",
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.Diary = {
        read: () => localStorage.getItem("mock") || "",
        write: (text) => {
          localStorage.setItem("mock", text);
          return true;
        },
        dayglowInstalled: () => true,
        samsungInstalled: () => true,
        canReadExercise: () => !!window.granted,
        requestSleep: (id, date) => {
          window.args = [id, date];
        },
        requestExercise: (id, date, roll) => {
          window.args = [id, date, roll];
        },
      };
    });
    await p.goto(pathToFileURL("outputs/DBT-Diary.html").href);
    const tap = (a) => p.click('[data-act="' + a + '"]'),
      val = (s) => p.evaluate(s);
    const reply = (status, x) =>
      p.evaluate(
        ([status, x]) => careResult(window.args[0], status, x),
        [status, x],
      );
    await val("create('2026-12-10');render()");
    await p.click('[data-section="5"] summary');
    await tap("getSleep");
    assert.equal(await val("args[1]"), "2026-12-10");
    await reply("cancel", 0);
    assert.equal(await val("card().data[sleepField()]"), undefined);
    await tap("getSleep");
    await reply("ok", 455);
    const sleep = p.getByLabel("Hours of sleep", { exact: true });
    assert.equal(await sleep.inputValue(), "7.58");
    await sleep.fill("6.25");
    await tap("getSleep");
    await reply("ok", 420);
    await tap("cancelCare");
    assert.equal(await sleep.inputValue(), "6.25");
    await tap("getSleep");
    await reply("ok", 435);
    await p.click("#useSleep");
    assert.equal(await sleep.inputValue(), "7.25");
    assert.equal(await val("card().history[0].data[sleepField()]"), "6.25");
    await tap("getSleep");
    await val("card().date='2026-12-11'");
    await reply("ok", 300);
    assert.equal(await sleep.inputValue(), "7.25");
    const notes = p.getByLabel("Movement / exercise", { exact: true });
    await notes.fill("Walked to the park.");
    await tap("getExercise");
    await tap("allowExercise");
    assert.deepEqual(await val("args.slice(1)"), ["2026-12-11", "04:00"]);
    await reply("denied", null);
    await tap("cancelCare");
    await val("window.granted=true");
    await tap("getExercise");
    await reply("ok", []);
    await tap("cancelCare");
    await tap("getExercise");
    await p.click("#close");
    const sample = [
      { type: 53, when: "Dec 11, 8:00 AM", minutes: 22 },
      { type: 57, when: "Dec 12, 1:30 AM", minutes: 15 },
    ];
    await reply("ok", sample);
    assert.equal(await p.locator("dialog").isVisible(), false);
    await tap("getExercise");
    await reply("ok", sample);
    assert(await p.locator("#addWorkouts").isDisabled());
    await p.locator("[data-workout]").first().check();
    await p.screenshot({ path: "outputs/workout-choices.png" });
    await p.click("#addWorkouts");
    const expected = "Walked to the park.\nWalking · 22 min · Dec 11, 8:00 AM";
    assert.equal(await notes.inputValue(), expected);
    await tap("getExercise");
    await reply("ok", sample);
    assert(await p.locator("[data-workout]").first().isDisabled());
    await tap("cancelCare");
    await p.reload();
    assert.equal(await val("card().data[moveField()]"), expected);
    assert.equal(await val("card().data[sleepField()]"), "7.25");
    await val(
      "card().done=true;go(4);$('#weekEnd').value='2026-12-11';weekly()",
    );
    assert((await val("report()")).includes("7.25"));
    assert(!(await val("selectedReport().html")).includes("Walking · 22"));
    assert.deepEqual(errors, []);
    console.log("Daily care import and disclosure checks passed");
  } finally {
    await b.close();
  }
})();
