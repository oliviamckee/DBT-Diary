const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("url");
(async () => {
  require("fs").mkdirSync("outputs", { recursive: true });
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 360, height: 700 },
      hasTouch: true,
      isMobile: true,
    });
    const errs = [];
    p.on("pageerror", (e) => {
      console.error(e);
      errs.push(e);
    });
    const url = pathToFileURL("app/src/main/assets/index.html").href;
    const shot = (n) => p.screenshot({ path: "outputs/" + n + ".png" }),
      run = (s) => p.evaluate(s),
      click = (s) => p.locator(s).first().click();
    await p.goto(url);
    await shot("intro");
    await click('[data-section="5"] summary');
    const low = p.getByRole("slider", { name: "Emotional distress" });
    await low.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await shot("low");
    await low.focus();
    assert.equal(
      await run(
        "card().data[fields.find(f=>f.label==='Emotional distress').id]",
      ),
      undefined,
    );
    let box = await low.boundingBox();
    const swipe = async (x = box.x + 140, y = box.y + 22, step = -20) => {
      const session = await p.context().newCDPSession(p);
      for (let i = 0; i < 8; i++) {
        await session.send("Input.dispatchTouchEvent", {
          type: i === 0 ? "touchStart" : i === 7 ? "touchEnd" : "touchMove",
          touchPoints: i === 7 ? [] : [{ x, y: y + step * i }],
        });
        await p.waitForTimeout(28);
      }
      await session.detach();
      await p.waitForTimeout(500);
    };
    await swipe();
    assert.deepEqual(await run("card().data"), {});
    await low.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await low.locator("..").tap({ position: { x: 10, y: 21 } });
    await p.reload();
    assert.equal(
      await run(
        "card().data[fields.find(f=>f.label==='Emotional distress').id]",
      ),
      "0",
    );
    await click('[data-section="5"] summary');
    await click("#body5 .resetScore:visible");
    await p.reload();
    assert.deepEqual(await run("card().data"), {});
    let mood = p.getByRole("slider", { name: "Mood", exact: true });
    await mood.locator("..").tap();
    assert.equal(await run("card().data.f0"), "5");
    // A short editor and its backdrop must both hold the card in place.
    await click('[data-section="2"] summary');
    const urge = p.locator("#body2 .chip").nth(4);
    await urge.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const cardTop = await run("scrollY");
    assert(cardTop > 0);
    await urge.tap();
    assert(await run("modal.open && modal.scrollHeight <= modal.clientHeight"));
    await swipe(102, 380);
    assert.equal(await run("scrollY"), cardTop);
    await swipe(60, 635);
    assert.equal(await run("scrollY"), cardTop);

    // Expanded details scroll independently, even at both ends of the editor.
    await p.locator("article details summary").tap();
    await swipe(182, 474);
    assert(await run("modal.scrollTop > 0"));
    assert.equal(await run("scrollY"), cardTop);
    await run("modal.scrollTop = modal.scrollHeight");
    await swipe(182, 470);
    assert.equal(await run("scrollY"), cardTop);
    await run("modal.scrollTop = 0");
    await swipe(182, 310, 20);
    assert.equal(await run("scrollY"), cardTop);
    await p.keyboard.press("Escape");
    await p.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(await run("scrollY"), cardTop);
    await swipe(110, 420);
    assert((await run("scrollY")) > cardTop);
    await run("go(5)");
    await shot("newprep");
    await run("go(2)");
    await shot("newprogress");
    await run("go(1)");
    await shot("newhistory");
    await run("go(3)");
    await shot("library");
    await run("go(4)");
    await shot("newshare");
    await run("go(0)");
    await click("#settings");
    await shot("settings");
    await run("modal.close()");
    await run(seed);
    for (let i = 0; i < 6; i++) {
      const ms = await run(
        "(()=>{let t=performance.now();go(" +
          i +
          ');document.body.offsetHeight;return [performance.now()-t,document.body.scrollHeight,document.querySelectorAll("*").length]})()',
      );
      console.log(i, ms);
      await shot("year" + i);
    }
    console.log(
      await run(
        "(()=>{let t=performance.now();let bytes=JSON.stringify(db).length;let ok=save();let packed=baseline.length;let ms=performance.now()-t;let unpacked=unpackLocal(JSON.parse(baseline));let mismatch=JSON.stringify(unpacked)!==JSON.stringify(db);return {bytes,packed,ok,ms,mismatch}})()",
      ),
    );
    await run("go(1)");
    await click("[data-act=historyFilter][data-id=draft]");
    assert.equal(await p.locator(".openRecord").count(), 10);
    await click("[data-act=moreHistory]");
    assert.equal(await p.locator(".openRecord").count(), 13);
    await p.selectOption("#historyMonth", { index: 3 });
    assert(
      await run(
        "Array.from(document.querySelectorAll('.openRecord')).every(n=>db.cards.find(c=>c.id===n.dataset.id).date.startsWith(historyMonth))",
      ),
    );
    await run("go(3)");
    await p.fill("#find", "STOP");
    await click("main details:visible summary");
    await click("main details:visible [data-act=star]");
    await run("go(0)");
    await click('[data-section="4"] summary');
    assert(await run('$("#body4").innerText.includes("Saved")'));
    await run("go(5)");
    await click(".review summary");
    await click("[data-act=prepReport]");
    assert.equal(await run("report()"), "");
    await click("[data-act=weekly]");
    assert(
      await run("selected.size>0&&!report().includes('fictional reflection')"),
    );
    await click("[data-act=clear]");
    assert.equal(await run("report()"), "");
    for (const colorScheme of ["dark", "light"])
      for (const width of [320, 360, 412, 768, 1120]) {
        await p.emulateMedia({ colorScheme });
        await p.setViewportSize({ width, height: 810 });
        for (let tab = 0; tab < 6; tab++) {
          await run("go(" + tab + ")");
          assert(
            await run("document.documentElement.scrollWidth<=innerWidth"),
            "overflow " + tab + " at " + width,
          );
        }
      }
    await run("go(0)");
    assert(
      await run(
        "JSON.stringify(unpackLocal(JSON.parse(localSnapshot())))===JSON.stringify(db)",
      ),
    );
    const before = await run("JSON.stringify(db.cards.map(c=>c.history))");
    await p.reload();
    assert.equal(await run("db.cards.length"), 365);
    assert.ok(
      before === (await run("JSON.stringify(db.cards.map(c=>c.history))")),
    );
    console.log(
      "repeat saves ms",
      await run(
        "(()=>{let t=performance.now();for(let i=0;i<5;i++)save();return (performance.now()-t)/5})()",
      ),
    );
    assert.equal(errs.length, 0);
  } finally {
    await b.close();
  }
  function seed() {
    db = fresh();
    let f = (l) => fields.find((x) => x.label === l).id;
    let note = "A fictional reflection for the test. ".repeat(12);
    for (let n = 364; n >= 0; n--) {
      create(day(-n));
      const c = card();
      const data = {
        f0: String(n % 11),
        f1: String(1 + (n % 10)),
        f2: "5",
        [f("Hours of sleep")]: String(5 + (n % 4)),
        [f("Observe")]: "Used",
        [f("STOP")]: "3",
        [f("Self-harm")]: "0",
        [f("Avoid or withdraw")]: String(n % 6),
        [f("What stood out today?")]: note,
        [f("What helped?")]: note,
        [f("Food and nutrition")]: "A sandwich",
        ["f1~1~12"]: note,
        [f("Physical distress")]: "1",
        [f("Emotional distress")]: "2",
        [f("Sleep quality")]: "4",
      };
      for (const [k, v] of Object.entries(data)) {
        c.history.unshift(snap(c));
        c.time = Date.now() - 86400000 * n;
        c.data[k] = v;
      }
      c.done = n % 30 !== 0;
      if (n % 7 === 0) (db.prep ??= {})[c.date] = { topics: note };
    }
  }
})();
