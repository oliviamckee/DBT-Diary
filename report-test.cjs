const { chromium } = require("playwright-core"),
  fs = require("fs"),
  { pathToFileURL } = require("url"),
  assert = require("assert/strict");
(async () => {
  fs.mkdirSync("output/pdf", { recursive: true });
  fs.mkdirSync("tmp/pdfs", { recursive: true });
  require("child_process").execFileSync(process.execPath, ["desktop.cjs"]);
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      colorScheme: "dark",
      viewport: { width: 412, height: 780 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    await p.goto(pathToFileURL("outputs/DBT-Diary.html").href);
    await p.evaluate(() => {
      const samples = [
        [6, "Hopeful", 6, 1, "Observe", 4, 7],
        [4, "Anxious", 8, 4, "STOP", 3, 5.5],
        [5, "Frustrated", 6, 3, "Describe", "Used", 6],
        [7, "Proud", 7, 1, "Wise Mind", 5, 8],
        [5, "Overwhelmed", 7, 3, "Paced breathing", 3, 6.5],
        [6, "Relieved", 6, 2, "Check the facts", 4, 7],
        [7, "Calm", 8, 0, "Opposite action", 4, 7.5],
      ];
      for (let i = 0; i < samples.length; i++) {
        const [m, e, r, u, s, h, z] = samples[i];
        create(offsetDate("2026-12-07", i));
        const c = card();
        function put(section, label, value) {
          const f = fields.find((a) => a.s === section && a.label === label);
          if (!f) throw Error(label);
          c.data[f.id] = String(value);
        }
        put(0, "Mood", m);
        put(1, e, r);
        put(2, "Avoid or withdraw", u);
        if (i === 5) put(3, "Ruminating", "Yes");
        put(4, s, h);
        if (i === 1 || i === 3 || i === 6) put(4, "Observe", i === 1 ? 3 : 4);
        if (i === 0 || i === 4) put(4, "STOP", 4);
        if (i === 0 || i === 2 || i === 4) put(1, "Anxious", i === 0 ? 3 : 5);
        if (i === 1 || i === 2) put(1, "Calm", i === 1 ? 2 : 4);
        if (i === 1)
          put(
            6,
            "What stood out today?",
            "I had a hard time asking for help in the meeting. I took a break and wrote down what I wanted to say.",
          );
        if (i === 4)
          put(
            6,
            "What stood out today?",
            "I noticed the urge to put off answering a friend. I used STOP and sent a short reply.",
          );
        if (i === 6) put(4, "Check the facts", 5);
        if (i === 4 || i === 2) put(3, "Ruminating", i === 2 ? "Yes" : "No");
        if (i === 3 || i === 5) put(1, "Hopeful", i === 3 ? 8 : 7);
        put(5, "Hours of sleep", z);
        if (i === 6)
          put(
            6,
            "For my next session",
            "I went to brunch even though I wanted to cancel. Can we talk about what helped me go?",
          );
        put(
          6,
          "What helped?",
          [
            "I watched the snow for a minute before I opened my inbox.",
            "I asked a coworker to read my draft with me.",
            "Naming the feeling helped me notice how tense my shoulders were.",
            "I put my phone away and finished lunch outside.",
            "A few slow breaths gave me time to think.",
            "I checked what my friend actually said before assuming she was upset.",
            "I laid out my clothes the night before.",
          ][i],
        );
        put(5, "Movement / exercise", "Private sample note");
        c.done = true;
        c.time = new Date(c.date + "T20:00").getTime();
      }
      go(4);
    });
    await p.fill("#weekEnd", "2026-12-13");
    await p.click("[data-act=weekly]");
    const journal = p.locator("#allJournal");
    const plain = () => p.evaluate(() => report());
    const formatted = () => p.evaluate(() => selectedReport()?.html || "");
    const group = (key) =>
      p.locator('#reportRows > .batch [data-batch="' + key + '"]');
    const firstCard = p.locator("#reportRows [data-card]").first();
    assert(!(await journal.isChecked()));
    await group("all").check();
    assert((await formatted()).includes("Private sample"));
    assert((await formatted()).includes("brunch"));
    await group("notes").uncheck();
    assert(!(await formatted()).includes("Private sample"));
    assert(await group("all").evaluate((el) => el.indeterminate));
    await p.click("[data-act=uncheckWeek]");
    assert.equal(await plain(), "");
    await group("2").check();
    assert((await plain()).includes("Avoid or withdraw"));
    assert(!(await plain()).includes("Mood"));
    assert(!(await formatted()).includes("brunch"));
    await firstCard.locator("summary").click();
    await firstCard.locator('[data-batch="all"]').check();
    assert((await plain()).includes("brunch"));
    assert(!(await plain()).includes("snow"));
    await firstCard.locator('[data-batch="6"]').uncheck();
    assert(!(await plain()).includes("brunch"));
    await p.click("[data-act=weekly]");
    const ratingsOnly = await plain();
    assert(!ratingsOnly.includes("Journal"));
    await journal.check();
    assert((await plain()).includes("brunch"));
    assert((await formatted()).includes("snow"));
    assert(!(await formatted()).includes("Private sample"));
    assert.match(await p.locator("#journalCount").textContent(), /^10 of 10 /);
    await p.screenshot({ path: "tmp/pdfs/weekly-journal.png" });
    await p.locator("#reportRows summary").first().click();
    await p
      .getByText(/For my next session/)
      .first()
      .click();
    assert(await journal.evaluate((el) => el.indeterminate));
    assert(!(await formatted()).includes("brunch"));
    assert((await formatted()).includes("snow"));
    await p.click("#clearJournal");
    assert.equal(await plain(), ratingsOnly);
    await journal.check();
    await journal.uncheck();
    assert.equal(await plain(), ratingsOnly);
    await journal.check();
    await p.fill("#weekEnd", "2026-12-12");
    assert.equal(await plain(), "");
    assert(!(await journal.isVisible()));
    await p.click("[data-act=weekly]");
    assert(!(await journal.isChecked()));
    await journal.check();
    assert(!(await plain()).includes("brunch"));
    await p.fill("#weekEnd", "2026-12-13");
    await p.click("[data-act=weekly]");
    await journal.check();
    await p.click("[data-act=preview]");
    await p.locator("#printReview").waitFor();
    await p.click("#close");
    await p.clock.setFixedTime(new Date(2026, 11, 14, 23, 59));
    const preview = () => p.click("[data-act=preview]");
    await preview();
    const name = p.locator("#reportName");
    assert.equal(await name.inputValue(), "");
    assert.match(
      await p.locator("#reviewPaper .identity").first().innerText(),
      /Exported Dec 14, 2026/,
    );
    await name.fill("A <img> & Lee");
    assert.equal(
      await p.locator("#reviewPaper .reportName").first().textContent(),
      "A <img> & Lee",
    );
    assert.equal(await p.locator("#reviewPaper img").count(), 0);
    assert.equal(await p.evaluate(() => readReportName()), "");
    await name.fill("Avery Chen");
    await p.click("#rememberName");
    await p.click("#close");
    await preview();
    assert.equal(await name.inputValue(), "Avery Chen");
    assert(
      !(await p.evaluate(() => JSON.stringify(db).includes("Avery Chen"))),
    );
    await p.clock.setFixedTime(new Date(2026, 11, 15, 1, 5));
    await p.screenshot({ path: "tmp/pdfs/mobile.png" });
    assert.equal(await p.locator("#reviewPaper article").count(), 3);
    const [d] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#webReview"),
    ]);
    const sample = "output/pdf/DBT-Diary-sample";
    await d.saveAs(sample + ".html");
    const html = fs.readFileSync(await d.path(), "utf8");
    assert(html.includes("brunch") && !html.includes("Private sample"));
    assert.equal(
      html,
      await p.evaluate(() => selectedReport("Avery Chen").html),
    );
    assert.equal((html.match(/Exported Dec 15, 2026/g) || []).length, 3);
    assert.equal(
      (html.match(/<bdi class=reportName>Avery Chen/g) || []).length,
      3,
    );
    assert(!html.includes("Next steps") && !html.includes("<hr>"));
    const expectedStem = "DBT Diary - Avery Chen - 2026-12-15";
    assert.equal(d.suggestedFilename(), expectedStem + ".html");
    const [unicode, unsafe, long] = await p.evaluate(() =>
      ["  Zoë O’Neil / Díaz  ", "../<>:?*|", "界".repeat(100)].map((s) =>
        reportFileStem(s, "2026-12-15"),
      ),
    );
    assert.equal(unicode, "DBT Diary - Zoë O’Neil Díaz - 2026-12-15");
    assert.equal(unsafe, "DBT Diary - 2026-12-15");
    assert(
      Buffer.byteLength(long + ".html") < 256 && long.endsWith("2026-12-15"),
    );
    assert(!(await plain()).includes("Avery"));
    const desktop = await b.newPage();
    await desktop.goto(pathToFileURL(sample + ".html").href);
    assert.equal(await desktop.locator("script,iframe,form,img,a").count(), 0);
    assert.equal(
      await desktop.locator("main").textContent(),
      await p.locator("#reviewPaper main").textContent(),
    );
    const [popup] = await Promise.all([
      p.waitForEvent("popup"),
      p.click("#printReview"),
    ]);
    await popup.waitForLoadState();
    assert.equal(await popup.title(), expectedStem);
    assert.equal(
      await popup.locator("main").textContent(),
      await desktop.locator("main").textContent(),
    );
    assert(!(await popup.content()).includes("Private sample"));
    assert.equal(
      await popup.locator("main").evaluate((el) => getComputedStyle(el).color),
      "rgb(23, 60, 66)",
    );
    for (const width of [360, 412, 768]) {
      await p.setViewportSize({ width, height: 780 });
      assert(
        await p
          .locator("#reviewPaper .grid")
          .evaluateAll((nodes) =>
            nodes.every((n) => n.clientWidth >= n.scrollWidth - 1),
          ),
      );
    }
    await popup.close();
    await desktop.pdf({
      path: sample + ".pdf",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
    });
    await name.fill("W".repeat(100));
    assert(
      await p
        .locator("#reviewPaper .identity")
        .first()
        .evaluate((n) => n.scrollWidth <= n.clientWidth + 1),
    );
    await name.fill("");
    const [anonymous] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#webReview"),
    ]);
    assert.equal(anonymous.suggestedFilename(), "DBT Diary - 2026-12-15.html");
    assert(!fs.readFileSync(await anonymous.path(), "utf8").includes("Avery"));
    await p.click("#close");
    await preview();
    assert.equal(await name.inputValue(), "Avery Chen");
    await p.click("#forgetName");
    await p.click("#close");
    await preview();
    assert.equal(await name.inputValue(), "");
    assert.equal(await p.evaluate(() => readReportName()), "");
    await p.click("#close");
    await p.evaluate(() => {
      const c = sorted()[5];
      selected.delete(c.id + "|f0");
      c.data.f0 = "10";
      const noteId = fields.find((f) => f.label === "What helped?").id;
      selected.delete(c.id + "|" + noteId);
      c.data[noteId] = '<img src="bad">unselected';
      refreshSelection();
    });
    let redacted = await p.evaluate(() => selectedReport().html);
    assert(!redacted.includes("unselected"));
    await desktop.setContent(redacted);
    assert.equal(
      await desktop.locator(".stats strong").first().textContent(),
      "6.0",
    );
    assert.equal(await desktop.locator("circle").count(), 6);
    const stress = await p.evaluate(() => {
      go(4);
      if (selectedReport()) throw Error("selection persisted");
      const id = fields.find((f) => f.label === "What helped?").id;
      create("2026-12-07");
      card().data[id] =
        "<script>bad</script>\n" + "LONG".repeat(2300) + " NOTE_END";
      card().time = Date.now();
      card().data.f0 = "0";
      weeklyWindow = { from: "2026-12-07", end: "2026-12-13" };
      selected.add(card().id + "|" + id);
      const notesOnly = selectedReport().html;
      for (const c of db.cards) selected.add(c.id + "|f0");
      const multiple = selectedReport().html;
      selected.clear();
      for (const f of fields.filter(
        (f) => f.s === 1 || (f.s === 4 && f.type === "1"),
      )) {
        card().data[f.id] = "3";
        selected.add(card().id + "|" + f.id);
      }
      return { notesOnly, multiple, many: selectedReport().html };
    });
    assert(
      !stress.notesOnly.includes("Diary card") &&
        stress.notesOnly.includes("&lt;script&gt;"),
    );
    assert(stress.multiple.includes("Draft") && stress.multiple.includes("#2"));
    for (const [key, content] of Object.entries(stress)) {
      await desktop.setContent(content);
      assert.equal(await desktop.locator("script").count(), 0);
      await desktop.pdf({
        path: "tmp/pdfs/" + key + ".pdf",
        preferCSSPageSize: true,
        printBackground: true,
      });
    }
    await p.evaluate(() => {
      db.custom.push({
        s: 6,
        label: "Custom reflection",
        id: "creflection",
        type: "t",
      });
      create("2026-12-13");
      card().time = Date.now();
      card().data.creflection = "draft secret";
      create("2026-12-12");
      card().time = Date.now();
      card().done = true;
      card().data.creflection = "completed custom reflection";
      go(4);
    });
    await p.fill("#weekEnd", "2026-12-13");
    await p.click("[data-act=weekly]");
    await journal.check();
    assert((await formatted()).includes("completed custom reflection"));
    assert(!(await formatted()).includes("draft secret"));
    await p.click("[data-act=clear]");
    assert.equal(await formatted(), "");
    await group("all").check();
    assert(!(await formatted()).includes("draft secret"));
    assert((await formatted()).includes("completed custom reflection"));
    await p.click("[data-act=moreShare]");
    assert(await group("all").evaluate((el) => el.indeterminate));
    await p.click("[data-act=clear]");
    await p.fill("#weekEnd", "2026-12-28");
    await p.click("[data-act=weekly]");
    assert(await journal.isDisabled());
    // Exercise the Android print and preference interface with fictional data.
    const phone = await b.newPage();
    await phone.addInitScript(() => {
      window.Diary = {
        read: () => localStorage.diary || "",
        write: (raw) => {
          localStorage.diary = raw;
          return true;
        },
        reportName: () => localStorage.nameForPrint || "",
        saveReportName: (name) => {
          localStorage.nameForPrint = name;
          return true;
        },
        printReport: (html, filename) => {
          window.pdfName = filename;
          window.printed = html;
        },
      };
    });
    await phone.clock.setFixedTime(new Date(2026, 11, 15, 1, 5));
    await phone.goto(p.url());
    const openPhoneReport = () =>
      phone.evaluate(() => {
        card().data.f0 = "5";
        selected.add(card().id + "|f0");
        showReview();
      });
    await openPhoneReport();
    await phone.fill("#reportName", "  Sam <Lee>  ");
    await phone.click("#rememberName");
    await phone.reload();
    await openPhoneReport();
    assert.equal(await phone.inputValue("#reportName"), "Sam <Lee>");
    await phone.click("#printReview");
    assert.equal(
      await phone.evaluate(() => window.pdfName),
      "DBT Diary - Sam Lee - 2026-12-15.pdf",
    );
    const printed = await phone.evaluate(() => window.printed);
    assert(
      printed.includes("Sam &lt;Lee&gt;") && !printed.includes("Sam <Lee>"),
    );
    assert(!(await phone.evaluate(() => JSON.stringify(db).includes("Sam"))));
    await phone.fill("#reportName", "S.L.");
    await phone.click("#printReview");
    assert.equal(
      await phone.evaluate(() => window.pdfName),
      "DBT Diary - S.L. - 2026-12-15.pdf",
    );
    await phone.fill("#reportName", "");
    await phone.click("#printReview");
    assert.equal(
      await phone.evaluate(() => window.pdfName),
      "DBT Diary - 2026-12-15.pdf",
    );
    assert.equal(await phone.evaluate(() => readReportName()), "Sam <Lee>");
    await phone.click("#forgetName");
    await phone.click("#printReview");
    assert(
      !(await phone.evaluate(
        () => window.printed.includes("Sam") || readReportName(),
      )),
    );
    await phone.close();
    console.log(
      "Report preview, export, privacy, duplicate dates and long content checked.",
    );
  } finally {
    await b.close();
  }
})();
