const fs = require("node:fs"),
  crypto = require("node:crypto");
const read = (file) => fs.readFileSync("app/src/main/assets/" + file, "utf8");
const uri = (name, mime) =>
  "data:" +
  mime +
  ";base64," +
  fs.readFileSync("app/src/main/assets/" + name).toString("base64");
const css = read("style.css")
  .replace("lake.svg", uri("lake.svg", "image/svg+xml"))
  .replace("jakarta.woff2", uri("jakarta.woff2", "font/woff2"));
let hashes = [];
const html = read("index.html")
  .replace(
    /<link rel=stylesheet href=style.css>/,
    () => "<style>" + css + "</style>",
  )
  .replace(/<script src=([^>]+)><\/script>/g, (_, name) => {
    const js = read(name).replace(/\r\n/g, "\n");
    hashes.push(
      "'sha256-" +
        crypto.createHash("sha256").update(js).digest("base64") +
        "'",
    );
    return "<script>" + js + "</script>";
  })
  .replace("script-src 'self'", () => "script-src " + hashes.join(" "))
  .replace("img-src 'self'; font-src 'self'", "img-src data:; font-src data:");
fs.mkdirSync("outputs", { recursive: true });
const notices =
  fs.readFileSync("NOTICE", "utf8") + "\n" +
  fs.readFileSync("LICENSE", "utf8") + "\n" + read("FONT-LICENSE.txt");
fs.writeFileSync(
  "outputs/DBT-Diary.html",
  html + "\n<!--\n" + notices.replaceAll("--", "- -") + "\n-->\n",
);
fs.copyFileSync(
  "app/src/main/assets/FONT-LICENSE.txt",
  "outputs/FONT-LICENSE.txt",
);
