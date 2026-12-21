const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  { pathToFileURL } = require("url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    let p = await browser.newPage({ viewport: { width: 375, height: 812 } });
    p.setDefaultTimeout(3000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    const click = (s) => p.locator(s).first().click(),
      act = (s) => click('[data-act="' + s + '"]'),
      nav = (i) => click('nav [data-id="' + i + '"]'),
      val = (s) => p.evaluate(s);
    require("./desktop.cjs");
    const url = pathToFileURL(
      process.env.SOURCE
        ? "app/src/main/assets/index.html"
        : "outputs/DBT-Diary.html",
    ).href;
    await p.goto(url);
    await p.clock.setFixedTime(new Date(2026, 11, 17, 2, 0));
    assert.equal(await val("day()"), "2026-12-16");
    await click("#settings");
    await p.fill("#roll", "01:00");
    await click("#close");
    assert.equal(await val("day()"), "2026-12-17");
    await click("#settings");
    await p.fill("#roll", "04:00");
    await click("#close");
    fs.mkdirSync("outputs", { recursive: true });
    await p.screenshot({ path: "outputs/mobile.png" });
    await p.setViewportSize({ width: 1100, height: 900 });
    await p.screenshot({ path: "outputs/desktop.png" });
    await p.setViewportSize({ width: 360, height: 800 });
    await p.locator("[aria-label=Mood]").press("Home");
    await click('[data-section="6"] summary');
    assert.equal(await p.locator("#body6 textarea").count(), 1);
    for (const [section, label, answer] of [
      [2, "Other urge", "6"],
      [3, "Other behavior", "Yes"],
    ]) {
      const result = await p.evaluate(
        ([s, label, answer]) => {
          const { id } = fields.find((f) => f.s === s && f.label === label);
          const fresh = groupBody(s) + optionsFor(s);
          card().data[id] = answer;
          const earlier = groupBody(s);
          delete card().data[id];
          return [
            fresh.includes(label),
            fresh.includes("Add my own"),
            earlier.includes(label),
          ];
        },
        [section, label, answer],
      );
      assert.deepEqual(result, [false, true, true]);
    }
    assert.equal(await p.locator("[data-act=journalPrompt]").count(), 0);
    assert.equal(await val("Object.keys(card().data).length"), 1);
    await p.locator("#body6 textarea").fill("private <img> & note");
    assert.match(await p.locator(".journalIdea").innerText(), /What helped/);
    assert.equal(
      await val("card().data[journalField.id]"),
      "private <img> & note",
    );
    assert.equal(await val("Object.keys(card().data).length"), 2);
    await act("date");
    await p.fill("#date", "2026-01-04");
    await act("apply");
    await p.reload();
    assert.equal(await val("card().date"), "2026-01-04");
    assert.equal(await val("card().data.f0"), "0");
    assert.equal(
      await p.locator("#body6 textarea").first().inputValue(),
      "private <img> & note",
    );
    await act("new");
    await act("date");
    await p.fill("#date", "2026-01-04");
    await act("apply");
    await p.locator("[aria-label=Mood]").press("End");
    await p.reload();
    assert.equal(await val("db.cards.length"), 2);
    assert.equal(await val("card().data.f0"), "10");
    await act("versions");
    await click("article summary");
    await act("restore");
    assert.equal(await val("card().data.f0"), undefined);
    await act("versions");
    await click("article summary");
    await act("restore");
    assert.equal(await val("card().data.f0"), "10");
    for (let i = 1; i < 7; i++) {
      await click('[data-section="' + i + '"] summary');
      assert(await val("document.documentElement.scrollWidth<=innerWidth"));
      if (i === 4) {
        const original = await val("JSON.stringify(card())");
        await click("#body4 .chip");
        assert(await p.locator("article .skillGuide").isVisible());
        assert.equal(await p.locator("article input[type=range]").count(), 0);
        await act("doneItem");
        assert.equal(await val("JSON.stringify(card())"), original);
        await click("#body4 .chip");
        await act("practice");
        await act("doneItem");
        assert(await val('Object.values(card().data).includes("Used")'));
      }
      if (i < 5)
        assert.equal(
          await p.locator("#body" + i + " input[type=range]").count(),
          0,
        );
      if (i === 5) {
        assert.equal(await p.locator("#body5 input[type=range]").count(), 4);
        assert.equal(await p.locator("#body5 select").count(), 0);
        let rating = p.locator('#body5 [aria-label="Sleep quality"]');
        await rating.press("End");
        assert.equal(
          await val(
            'card().data[fields.find(f=>f.label==="Sleep quality").id]',
          ),
          "5",
        );
        await click("#body5 .resetScore:visible");
        assert.equal(
          await val(
            'card().data[fields.find(f=>f.label==="Sleep quality").id]',
          ),
          undefined,
        );
      }
    }
    await act("finish");
    await nav(2);
    await click('[data-act=days][data-id="0"]');
    assert.equal(await p.locator(".bars i").count(), 1);
    await nav(4);
    await click("main details:last-of-type summary");
    await click("main details:last-of-type [data-share]");
    let [report] = await Promise.all([
      p.waitForEvent("download"),
      act("report"),
    ]);
    let txt = fs.readFileSync(await report.path(), "utf8");
    assert(
      txt.includes("0/10") &&
        !txt.includes("private") &&
        !txt.includes("10/10"),
    );
    await click("#settings");
    await p.fill("#pwd", "synthetic password");
    let [file] = await Promise.all([p.waitForEvent("download"), act("backup")]);
    assert(!fs.readFileSync(await file.path(), "utf8").includes("private"));
    const other = await browser.newPage();
    await other.goto(url);
    await other.click("#settings");
    await other.fill("#pwd", "wrong password");
    await other.setInputFiles("#file", await file.path());
    await other
      .getByText(/Could not process backup/)
      .waitFor({ timeout: 4000 });
    assert.equal(await other.evaluate("db.cards.length"), 1);
    await other.fill("#pwd", "synthetic password");
    await other.setInputFiles("#file", await file.path());
    await other.click("[data-act=merge]", { timeout: 4000 });
    await other.reload();
    assert.equal(await other.evaluate("db.cards.filter(c=>c.time).length"), 2);
    assert(
      await other.evaluate("JSON.stringify(db).includes('private <img>')"),
    );
    await other.close();
    await p.setInputFiles("#file", await file.path());
    await act("merge");
    assert.equal(await val("db.cards.length"), 4);
    await nav(0);
    await act("custom");
    await act("add");
    await p.fill("#label", "Homework");
    await act("insert");
    await click("#close");
    await p.reload();
    assert.equal(await val("db.custom[0].label"), "Homework");
    await nav(3);
    await p.fill("#find", "STOP");
    await click("details:visible summary");
    await nav(0);
    await act("new");
    await click("#settings");
    await p.selectOption("#appearance", "dark");
    await click("#close");
    await click('[data-section="1"] summary');
    await p.fill("#feelSearch", "joyful");
    await click("#feelRows .chip");
    await p.locator("article input[type=range]").press("End");
    await click("article [data-episode] summary");
    await click("[data-act=suggest]");
    await p.fill('article [data-field="f1~1~12"]', "note about a feeling");
    await act("episode");
    await p.locator("article .episode input[type=range]").press("End");
    for (let i = 0; i < 2; i++)
      await p.locator("article .episode input[type=range]").press("ArrowLeft");
    await p.reload();
    assert(await val('document.documentElement.classList.contains("dark")'));
    assert.equal(await val('card().data["f1~1~12"]'), "note about a feeling");
    assert.equal(await val('card().data["f1~2~0"]'), "8");
    assert.equal(await val("card().data.f1"), "10");
    assert.equal(await val('card().data["f1~1~1"]'), "Morning");
    await click('[data-section="3"] summary');
    assert(!(await val('$("#body3").innerText.includes("count")')));
    assert(!(await val('$("#body3").innerText.includes("Suicide attempt")')));
    await click("#body3 .chip");
    await p.fill('[aria-label="Self-harm count"]', "2");
    await click("article .scale button:last-child");
    await act("doneItem");
    assert.equal(await p.locator('[aria-label="Self-harm count"]').count(), 0);
    await p
      .locator("#body3 .chip")
      .filter({ hasText: "Alcohol or drug use" })
      .click();
    assert.equal(await p.locator("article .field textarea").count(), 1);
    assert.equal(
      await p.locator("article input[inputmode=decimal]").count(),
      0,
    );
    await p.fill("article .field textarea", "one glass");
    await click("article details summary");
    await p.getByRole("button", { name: "Home", exact: true }).click();
    await p.getByRole("button", { name: "Friends", exact: true }).click();
    await act("doneItem");
    assert(
      await val(
        'Object.values(card().data).includes("Home")&&Object.values(card().data).includes("Friends")',
      ),
    );
    await click('[data-section="2"] summary');
    await click('[data-section="2"] .edit');
    await p.fill("#targetSearch", "staying up late");
    await click(".option:visible input");
    await click("#close");
    assert(await val('$("#body2").innerText.includes("Staying up late")'));
    await act("finish");
    await act("new");
    await p.locator("[aria-label=Mood]").press("Home");
    for (let i = 0; i < 3; i++)
      await p.locator("[aria-label=Mood]").press("ArrowRight");
    await nav(4);
    await act("weekly");
    let selection = await val("report()");
    assert(
      selection.includes("Joyful") &&
        selection.includes("10/10") &&
        selection.includes("8/10") &&
        !selection.includes("note about a feeling") &&
        !selection.includes("3/10") &&
        !selection.includes("Morning") &&
        !selection.includes("one glass") &&
        !selection.includes("Friends"),
    );
    await act("clear");
    assert.equal(await val("report()"), "");
    await nav(0);
    assert.equal(
      await val(
        '(()=>{let d=fresh();d.format=1;d.cards=[{...card(),data:{f1:"4"},history:[]}];return validate(d).cards[0].data["f1~old"]})()',
      ),
      "4",
    );
    await nav(5);
    assert.equal(await val("appointments().length"), 0);
    await act("schedule");
    await p.selectOption("#apptDay", "3");
    await p.fill("#apptTime", "1230");
    await act("addAppt");
    await p.fill("#apptTime", "1730");
    await act("addAppt");
    await click("#close");
    await p.fill('[data-prep="topics"]', "session only");
    await p.getByText("Goals, urges and confidence", { exact: true }).click();
    await p.locator("input[data-prep][type=range]").first().press("End");
    assert(await val('Object.values(db.prep[prepDate]).includes("10")'));
    await click("main .resetScore:visible");
    assert(!(await val('Object.values(db.prep[prepDate]).includes("10")')));
    await p.reload();
    await nav(5);
    assert.equal(await val("appointments().length"), 2);
    assert.equal(await p.inputValue('[data-prep="topics"]'), "session only");
    await val(
      "db.appointments=[{day:(weekday(localDate())+1)%7,kind:'Group',time:'09:30'}]",
    );
    assert(await val("reminder().includes('Tomorrow')"));
    await nav(4);
    await act("weekly");
    assert(!(await val("report().includes('session only')")));
    await nav(2);
    await click('[data-act=days][data-id="0"]');
    assert.equal(await p.locator(".stat b").first().innerText(), "10.0");
    await nav(0);
    await click('[data-section="2"] summary');
    await click("#body2 .chip");
    const urgeRail = p.locator("article input[type=range]");
    const urgeKey = await urgeRail.getAttribute("data-field");
    assert.equal(await urgeRail.getAttribute("min"), "1");
    assert.equal(await urgeRail.getAttribute("max"), "10");
    assert.equal(await p.locator("article output").innerText(), "Not rated");
    await click("article [data-act=noUrge]");
    assert.equal(await val("card().data['" + urgeKey + "']"), "0");
    await act("doneItem");
    await click("#body2 .chip");
    assert.equal(await p.locator("article output").innerText(), "No urge");
    await urgeRail.press("Home");
    assert.equal(await val("card().data['" + urgeKey + "']"), "1");
    await click("article [data-act=clearScore]");
    assert.equal(await val("card().data['" + urgeKey + "']"), undefined);
    await urgeRail.press("End");
    assert.equal(await val("card().data['" + urgeKey + "']"), "10");
    await click("article details summary");
    await p.locator("article textarea").first().fill("context");
    await act("doneItem");
    await p.reload();
    assert(await val("Object.values(card().data).includes('context')"));
    // Old local and portable data must migrate exactly once, including
    // prep and compressed history. Native ten-point and Coach answers stay put.
    const migrated = await p.evaluate(() => {
      const [u, v] = fields.filter((f) => f.s === 2).map((f) => f.id);
      const prep = fields.find((f) => f.label === "Urge to quit therapy").id;
      const conf = fields.find(
        (f) => f.label === "Confidence managing emotions",
      ).id;
      const custom = "c" + uid(),
        ten = "c" + uid();
      const old = {
        ...fresh(),
        format: 2,
        custom: [
          { id: custom, type: "0", label: "Sample", s: 2, group: "" },
          { id: ten, type: "e", label: "Ten", s: 2, group: "" },
        ],
        prep: { [day()]: { [prep]: "4", [conf]: "3" } },
        cards: [
          {
            ...card(),
            data: {
              [u]: "3",
              [v + "~coach"]: "3",
              [custom]: "5",
              [ten]: "4",
              [u + "~note~0"]: "3",
            },
            history: [
              { ...snap(card()), data: { [u]: "0" } },
              { ...snap(card()), data: { [u]: "1" } },
            ],
          },
        ],
      };
      const packed = {
        ...old,
        format: 3,
        cards: old.cards.map((c) => ({
          ...c,
          history: packHistory(c.history),
        })),
      };
      const after = validate(unpackLocal(structuredClone(packed)));
      const portable = validate(old);
      const prior = db;
      db = after;
      const reloaded = validate(unpackLocal(JSON.parse(localSnapshot())));
      db = prior;
      const c = after.cards[0];
      return [
        after.format,
        c.data[u],
        c.data[v + "~coach"],
        c.data[custom],
        c.data[ten],
        c.data[u + "~note~0"],
        after.prep[day()][prep],
        after.prep[day()][conf],
        after.custom[0].type,
        c.history.map((h) => h.data[u]),
        JSON.stringify(after) === JSON.stringify(reloaded),
        JSON.stringify(portable) === JSON.stringify(after),
      ];
    });
    assert.deepEqual(migrated, [
      4,
      "6",
      "3",
      "10",
      "4",
      "3",
      "8",
      "3",
      "e",
      ["0", "2"],
      true,
      true,
    ]);
    // Alias collisions, earlier answers, and history must survive reloading.
    const merged = await p.evaluate(() => {
      const custom = (s, label, type) => ({
        s,
        label,
        type,
        id: "c" + uid(),
        group: "",
      });
      const a = custom(2, "Avoidance", "e"),
        b = custom(2, "Spending", "e"),
        j = custom(6, "Journal entry", "t");
      const avoid = canonicalField(2, a.label).id,
        spend = canonicalField(2, b.label).id;
      const behavior = canonicalField(3, a.label).id;
      const prev = fields.find((f) => f.label === "What helped?").id;
      const fixture = {
        ...fresh(),
        custom: [a, b, j],
        cards: [
          {
            ...card(),
            data: {
              [avoid]: "3",
              [a.id + "~coach"]: "7",
              [avoid + "~note~0"]: "first",
              [a.id + "~note~0"]: "other",
              [b.id]: "4",
              [j.id]: "fictional entry",
              [prev]: "old reply",
              [behavior]: "No",
            },
            history: [{ ...snap(card()), data: { [b.id + "~coach"]: "5" } }],
          },
        ],
      };
      const clean = validate(fixture),
        current = clean.cards[0],
        d = current.data;
      return [
        clean.custom.length,
        d[avoid + "~coach"],
        Object.hasOwn(d, avoid),
        d[avoid + "~prior"].includes("3"),
        d[avoid + "~prior"].includes("other"),
        d[avoid + "~note~0"],
        d[spend],
        d[journalField.id],
        d[prev],
        d[behavior],
        current.history[0].data[spend + "~coach"],
        JSON.stringify(clean) ===
          JSON.stringify(validate(structuredClone(clean))),
      ];
    });
    assert.deepEqual(merged, [
      0,
      "7",
      false,
      true,
      true,
      "first",
      "4",
      "fictional entry",
      "old reply",
      "No",
      "5",
      true,
    ]);
    // Fictional migration checks. The replacement must be explicit and scoped.
    await p.evaluate(() => {
      db = fresh();
      create();
      update("f0", "7");
      db.appointments = [{ day: 1, kind: "Other", time: "14:00" }];
      const u = fields.find((f) => f.s === 2 && f.label === "Gaming").id;
      const j = "c" + uid();
      window.batch = {
        ...fresh(),
        coachBatch: 1,
        draft: { id: card().id, time: card().time, versions: 0 },
        custom: [{ id: j, type: "t", s: 6, group: "", label: "Free writing" }],
        cards: [
          {
            id: uid(),
            date: day(),
            time: Date.now(),
            done: true,
            history: [],
            coach: "test-source",
            data: {
              "f0~coach": "4",
              [u + "~coach"]: "8",
              [u + "~note~7"]: "private detail",
              [j]: "private journal",
            },
          },
        ],
      };
      restoring = validate(batch);
      previewCoach();
    });
    assert(!(await p.isChecked("#replaceDraft")));
    await p.check("#replaceDraft");
    await act("mergeCoach");
    await p.reload();
    assert.equal(await val("db.cards.filter(c=>c.time).length"), 1);
    assert.equal(await val("appointments().length"), 1);
    assert.equal(await val("card().time"), 0);
    await nav(1);
    await click(".openRecord");
    assert.equal(await p.getAttribute("[aria-label=Mood]", "max"), "5");
    await click('[data-section="2"] summary');
    await click("#body2 .chip[aria-pressed=true]");
    assert.equal(
      await p.getAttribute("article input[type=range]", "max"),
      "10",
    );
    await act("doneItem");
    await nav(4);
    await act("weekly");
    assert(
      await val(
        "report().includes('8/10') && !report().includes('8/10 (rescaled)') && report().includes('7.5/10 (rescaled)') && !report().includes('private')",
      ),
    );
    await p.check("#allJournal");
    assert(
      await val(
        "selectedReport().html.includes('private journal') && !selectedReport().html.includes('private detail')",
      ),
    );
    // A mixed week should use one measure per target in every view.
    assert.deepEqual(
      await val("[1,2,3,4,5].map(v=>diaryScale('f0~coach', String(v))[1])"),
      ["0", "2.5", "5", "7.5", "10"],
    );
    const mixed = await p.evaluate(() => {
      const imported = db.cards.find((c) => c.coach);
      const original = JSON.stringify(imported);
      const u = fields.find((f) => f.s === 2 && f.label === "Gaming").id;
      const sleep = fields.find((f) => f.label === "Hours of sleep").id;
      const skill = fields.find((f) => f.s === 4 && f.type === "1").id;
      const sample = (d, data, done = true) => ({
        id: uid(),
        date: day(d),
        done,
        time: Date.now(),
        data,
        history: [],
      });
      const previous = db.cards;
      db.cards = [
        {
          ...imported,
          data: { ...imported.data, [sleep]: "7", [skill]: "Used" },
        },
        sample(-1, { f0: "5", [u]: "3", [sleep]: "7" }),
        sample(-2, { [u + "~coach"]: "1" }),
        sample(-3, { [u]: "0" }),
        sample(-4, { "f0~coach": "5" }, false),
        sample(-9, { "f0~coach": "2" }),
      ];
      const before = JSON.stringify(db.cards);
      const oldDays = days,
        oldRank = rankSection;
      days = 7;
      rankSection = 2;
      const dom = (html) => new DOMParser().parseFromString(html, "text/html");
      const view = dom(progress());
      const originalPrep = prepDate;
      prepDate = day(1);
      days = 30;
      const lookback = dom(prepLinks()).querySelector(".stats").textContent;
      prepDate = originalPrep;
      weekly();
      const review = dom(selectedReport().html);
      const row = (doc, label) =>
        [...doc.querySelectorAll("tr")].filter((tr) =>
          tr.querySelector("th")?.textContent.includes(label),
        );
      const result = {
        lookback,
        stats: view.querySelector(".stats").textContent,
        bars: view.querySelectorAll(".bars i").length,
        ranks: view.querySelector(".rank").textContent,
        metric: view.querySelectorAll('option[value$="~coach"]').length,
        grid: row(view, "Gaming").map((tr) => tr.textContent),
        sleep: view.body.textContent.includes(
          "6 to under 8" + "6.3  · 2 cards",
        ),
        weekday: [...view.querySelectorAll(".weekdays b")].map(
          (b) => b.textContent,
        ),
        review: review.querySelector(".stats").textContent,
        dots: review.querySelectorAll(".trend circle").length,
        gaming: row(review, "Gaming").map((tr) =>
          [...tr.cells].map((td) => td.textContent),
        ),
        alongside: review.querySelector(".paired tbody")?.textContent,
        marks: review.querySelectorAll("sup").length,
      };
      selected.delete(imported.id + "|f0~coach");
      const redacted = dom(selectedReport().html);
      result.redacted = redacted.body.textContent;
      result.dotCount = redacted.querySelectorAll(".trend circle").length;
      selected.delete(imported.id + "|" + u + "~coach");
      result.noPeak = dom(selectedReport().html).querySelector(
        ".stats",
      ).textContent;
      selected.delete(db.cards[2].id + "|" + u + "~coach");
      result.noGuide = !selectedReport().html.includes(
        "Rescaled for comparison",
      );
      result.unchanged =
        JSON.stringify(db.cards) === before &&
        JSON.stringify(imported) === original;
      db.cards = previous;
      days = oldDays;
      rankSection = oldRank;
      return result;
    });
    assert.equal(mixed.lookback, mixed.stats);
    assert.match(mixed.stats, /Average mood6\.3\+3\.8 vs previous 7 days/);
    assert.match(mixed.stats, /Days with urges3Peak 8\/10/);
    assert.equal(mixed.bars, 2);
    assert.equal(mixed.metric, 0);
    assert.match(mixed.ranks, /Gaming3 × .*avg 4\.0/);
    assert.equal(mixed.grid.length, 1);
    assert(mixed.grid[0].endsWith("0138"));
    assert(mixed.sleep);
    assert(mixed.weekday.includes("7.5"));
    assert.match(mixed.review, /Avg mood6\.3 \/ 10Peak urge8 \/ 10/);
    assert.equal(mixed.dots, 2);
    assert.equal(mixed.gaming.length, 1);
    assert.deepEqual(mixed.gaming[0].slice(-5), ["0", "1", "3", "8", "3.0"]);
    assert.match(mixed.alongside, /Gaming 8\/10/);
    assert.equal(mixed.marks, 1);
    assert.doesNotMatch(mixed.redacted, /Mood maps|7\.5|private/);
    assert.match(mixed.redacted, /Avg mood5\.0/);
    assert.equal(mixed.dotCount, 1);
    assert.match(mixed.noPeak, /Peak urge3 \/ 10/);
    assert(mixed.noGuide && mixed.unchanged);
    await nav(0);
    await val(
      "restoring={...db,coachBatch:1,cards:db.cards.filter(c=>c.time)};previewCoach()",
    );
    assert(await val("article.textContent.includes('already')"));
    await click("#close");
    await click('[data-section="2"] summary');
    await click("#body2 .chip[aria-pressed=true]");
    await click("article [data-act=clearScore]");
    await click("article [data-act=noUrge]");
    await act("doneItem");
    await p.reload();
    assert(
      await val(
        "!broken && card().data[fields.find(f=>f.s===2 && f.label==='Gaming').id]==='0' && Object.values(card().data).includes('private detail')",
      ),
    );
    await val("localStorage.setItem('stillwater.v1','conflict')");
    await p.locator("[aria-label=Mood]").press("Home");
    assert(await p.isVisible("#alert"));
    assert.equal(
      await val("localStorage.getItem('stillwater.v1')"),
      "conflict",
    );
    const legacy = await val(
      '(()=>{const d=fresh();d.cards=[{...card(),data:{[legacyAmount]:"2",[substanceInfo]:"cider"},history:[]}];return validate(d).cards[0].data})()',
    );
    assert.equal(Object.keys(legacy).length, 1);
    assert.equal(
      Object.values(legacy)[0],
      "cider\\nEarlier amount (unit unspecified): 2".replace("\\n", "\n"),
    );
    assert.equal(errors.length, 0);
    console.log("All checks passed");
  } finally {
    await browser.close();
  }
})();
