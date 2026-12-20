const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const fallback of [false, true]) {
      const p = await b.newPage({
        isMobile: true,
        hasTouch: true,
        viewport: { width: 360, height: 780 },
      });
      p.setDefaultTimeout(4000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      if (fallback)
        await p.addInitScript(() => {
          const supports = CSS.supports.bind(CSS);
          CSS.supports = (...args) =>
            args[0] !== "field-sizing" && supports(...args);
        });
      await p.goto(pathToFileURL("app/src/main/assets/index.html").href);
      if (fallback) {
        await p.addStyleTag({
          content: "textarea {field-sizing:fixed!important}",
        });
      }
      await p.click('[data-section="6"] summary');
      const j = p.locator(".journalSpace textarea");
      await j.fill("Line of text\n".repeat(70));
      const frames = () =>
        p.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              ),
            ),
        );
      const visible = async (line) => {
        await frames();
        const [y, bar, height, inner] = await j.evaluate((e, line) => {
          const style = getComputedStyle(e),
            lh = parseFloat(style.lineHeight);
          const y =
            line == null
              ? e.getBoundingClientRect().bottom - lh - 11
              : e.getBoundingClientRect().top + 11 + line * lh;
          return [
            y,
            document.querySelector("nav").getBoundingClientRect().top,
            lh,
            e.scrollTop,
          ];
        }, line);
        assert.equal(inner, 0);
        assert(
          y >= 0 && y + height <= bar + 1,
          JSON.stringify({ fallback, line, y, bar, height }),
        );
      };
      await visible(70);
      await p.setViewportSize({ width: 360, height: 360 });
      await visible(70);
      const start = await p.evaluate(() => scrollY);
      await p.keyboard.type("still here");
      await visible(70);
      assert(Math.abs((await p.evaluate(() => scrollY)) - start) < 3);
      await p.keyboard.press("Enter");
      await visible(71);
      await j.evaluate((e) => e.setSelectionRange(13 * 30, 13 * 30));
      await p.keyboard.type("Edit");
      await visible(30);
      await j.evaluate((e) =>
        e.setSelectionRange(e.value.length, e.value.length),
      );
      await p.keyboard.insertText(
        "A longer note for a narrow screen. ".repeat(60),
      );
      await visible(null);
      await p.keyboard.press("Enter");
      await visible(null);
      const text = await j.inputValue();
      await p.reload();
      assert.equal(await j.inputValue(), text);
      assert.deepEqual(errors, []);
      await p.close();
    }
    console.log(
      "Long journal, keyboard resize, mid-entry edits, wrapping and reload passed",
    );
  } finally {
    await b.close();
  }
})();
