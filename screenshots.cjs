// Recreate the public screenshots in a fresh offline browser using invented answers.
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1.5,
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    await p.clock.setFixedTime(new Date(2026, 3, 12, 16));
    await p.goto(pathToFileURL("app/src/main/assets/index.html").href);
    await p.evaluate(() => {
      db = fresh();
      db.introDone = true;
      for (let i = 0; i < 7; i++) {
        create(day(i - 6));
        const c = card();
        const put = (s, l, v) => {
          const f = fields.find((f) => f.s === s && f.label === l);
          if (!f) throw Error(l);
          c.data[f.id] = String(v);
        };
        put(0, "Mood", [5, 6, 4, 6, 7, 6, 8][i]);
        put(1, "Calm", [4, 5, 3, 6, 7, 6, 8][i]);
        if (i === 6) put(1, "Hopeful", 7);
        if (i % 2 === 0) put(1, "Anxious", [6, 0, 7, 0, 3, 0, 2][i]);
        if (i !== 1) put(2, "Avoid or withdraw", [4, 2, 7, 2, 3, 4, 1][i]);
        put(4, "Observe", i === 2 ? "Used" : "4");
        if (i !== 2) put(4, "STOP", 3);
        if (i === 3) put(3, "Ruminating", "Yes");
        put(5, "Hours of sleep", [6.5, 7, 6, 7, 8, 7, 8][i]);
        if (i === 6)
          put(
            6,
            "Journal entry",
            "I almost skipped the walk this morning. I told myself I could turn around at the corner.\n\nBy the time I got there, I wanted to keep going. I noticed the first daffodils by the library.",
          );
        c.done = true;
        c.time = Date.now() - 86400000 * (6 - i);
      }
      go(0);
    });
    await p.evaluate(() => document.fonts.ready);
    const snap = async (name) => {
      await p.waitForTimeout(150);
      await p.screenshot({ path: "docs/" + name + ".png" });
    };
    await snap("card");
    const open = async (s) =>
      p.evaluate((s) => {
        const t = document.querySelector('[data-section="' + s + '"]');
        t.open = true;
        t.scrollIntoView({ block: "start" });
        scrollBy(0, -72);
      }, s);
    await open(1);
    await p.evaluate(() => {
      chosen[1] = "Joy";
      document.querySelector("#body1").innerHTML = groupBody(1);
    });
    await snap("emotions");
    await p.evaluate(() => {
      db.theme = "dark";
      theme();
      render();
    });
    await open(6);
    await snap("journal");
    await p.evaluate(() => {
      db.theme = "light";
      theme();
      days = 7;
      go(2);
    });
    await snap("progress");
    await p.evaluate(() => {
      go(4);
      weekly();
      showReview();
    });
    await snap("report");
    await p.evaluate(() => {
      go(3);
      document.querySelector("[data-guide]").open = true;
    });
    await snap("skills");
  } finally {
    await b.close();
  }
})();
