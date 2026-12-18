"use strict";
// Android ExerciseSessionType values. Never copy user-entered titles, routes or notes.
const workoutNames = [
  "Workout",
  "Badminton",
  "Baseball",
  "Basketball",
  "Cycling",
  "Stationary bike",
  "Boot camp",
  "Boxing",
  "Calisthenics",
  "Cricket",
  "Dancing",
  "Exercise class",
  "Fencing",
  "American football",
  "Australian football",
  "Frisbee",
  "Golf",
  "Guided breathing",
  "Gymnastics",
  "Handball",
  "HIIT",
  "Hiking",
  "Ice hockey",
  "Ice skating",
  "Martial arts",
  "Paddling",
  "Paragliding",
  "Pilates",
  "Racquetball",
  "Rock climbing",
  "Roller hockey",
  "Rowing",
  "Rugby",
  "Running",
  "Treadmill run",
  "Sailing",
  "Scuba diving",
  "Skating",
  "Skiing",
  "Snowboarding",
  "Snowshoeing",
  "Soccer",
  "Softball",
  "Squash",
  "Stair climbing",
  "Strength training",
  "Stretching",
  "Surfing",
  "Open water swim",
  "Pool swim",
  "Table tennis",
  "Tennis",
  "Volleyball",
  "Walking",
  "Water polo",
  "Weightlifting",
  "Wheelchair",
  "Yoga",
  "Workout",
  "Stair machine",
  "Elliptical",
  "Rowing machine",
];
let careRequest,
  careSequence = 0;
const sleepField = () => fields.find((f) => f.label === "Hours of sleep").id;
const moveField = () =>
  fields.find((f) => f.label === "Movement / exercise").id;
function careImport(f) {
  if (f.s !== 5) return "";
  if (f.id === sleepField() && native?.dayglowInstalled?.())
    return `<div class=careImport>${btn("Get sleep from Dayglow", "getSleep", "", "soft")}<small id=sleepResult role=status>Uses the morning you woke up. Review the estimate in Dayglow.</small></div>`;
  if (f.id === moveField() && native?.samsungInstalled?.())
    return `<div class=careImport>${btn("Review Samsung Health workouts", "getExercise", "", "soft")}<small id=moveResult role=status>Choose workouts to add to your notes.</small></div>`;
  return "";
}
const settingsButton = (samsung = true) =>
  btn(
    samsung ? "Samsung Health permissions" : "DBT Diary permissions",
    "healthSettings",
    samsung ? "samsung" : "diary",
    "soft",
  );
function beginCare(sleep) {
  if (!sleep && !native.canReadExercise()) {
    pop(`<h2>Workouts from Samsung Health</h2>
    <p>Allow DBT Diary to read Exercise in Health Connect. This permission stays on until revoked. The app only checks when you ask.</p>
    <p>Review each workout before adding its type, start time and elapsed minutes to Movement / exercise. No routes, heart rate or step count.</p>
    <p>In Samsung Health permissions, expand Allowed to write → Activity and enable Exercise. Open Samsung Health to sync.</p>
    <div class=wrap>${btn("Request access", "allowExercise", "", "primary")}${settingsButton()}</div>`);
    return;
  }
  requestCare(sleep);
}
function requestCare(sleep) {
  const c = card(),
    key = sleep ? sleepField() : moveField();
  const input = main.querySelector('[data-field="' + key + '"]');
  if (!input || tab !== 0) return;
  const id = ++careSequence;
  careRequest = {
    id,
    c,
    date: c.date,
    key,
    input,
    previous: input.value,
    sleep,
  };
  if (sleep) native.requestSleep(id, c.date);
  else {
    pop(
      "<h2>Samsung Health</h2><p role=status>Checking workouts for " +
        pretty(c.date) +
        "…</p><div id=workoutPending></div>",
    );
    native.requestExercise(id, c.date, db.roll);
  }
}
function currentCare(r) {
  return (
    r &&
    r === careRequest &&
    r.c === card() &&
    tab === 0 &&
    r.input.isConnected &&
    r.date === r.c.date &&
    r.input.value === r.previous &&
    (r.c.data[r.key] ?? "") === r.previous
  );
}
function applyCare(r, value, description) {
  if (!currentCare(r)) return;
  careRequest = null;
  if (modal.open) modal.close();
  if (value !== r.previous) {
    update(r.key, value, true);
    r.input.value = value;
    grow(r.input);
  }
  $(r.sleep ? "#sleepResult" : "#moveResult").textContent = description;
}
function careResult(id, status, data) {
  const r = careRequest;
  if (!currentCare(r) || r.id !== id) return;
  if (r.sleep) {
    if (modal.open) return;
    if (
      status !== "ok" ||
      !Number.isInteger(data) ||
      data <= 0 ||
      data > 1440
    ) {
      careRequest = null;
      $("#sleepResult").textContent =
        status === "unavailable"
          ? "Update Dayglow to import sleep. You can still enter hours above."
          : "No change to your hours.";
      return;
    }
    const hours = String(Math.round((data * 100) / 60) / 100);
    const detail = `Dayglow · ${Math.floor(data / 60)} h ${data % 60} min · ${pretty(r.date)}`;
    if (r.previous && Number(r.previous) === Number(hours)) {
      applyCare(r, r.previous, detail);
    } else if (r.previous || r.c.done) {
      pop(`<h2>${r.previous ? "Replace your sleep entry?" : "Edit this finished card?"}</h2>
      <p>${detail}</p><p>${r.previous ? "Current entry · " + esc(r.previous) + " hours. " : ""}${r.c.done ? "This will return the card to drafts." : ""}</p><div class=wrap><button class=primary id=useSleep>Use ${hours} hours</button>${btn("Keep current entry", "cancelCare")}</div>`);
      $("#useSleep").onclick = () => applyCare(r, hours, detail);
    } else applyCare(r, hours, detail);
    return;
  }
  if (!modal.open || !$("#workoutPending")) return;
  const windowText =
    pretty(r.date) +
    " at " +
    db.roll +
    " until " +
    pretty(offsetDate(r.date, 1)) +
    " at " +
    db.roll;
  if (status !== "ok" || !data?.length) {
    const info =
      status === "denied"
        ? "Exercise access is off. You can allow DBT Diary to read Exercise in Health Connect."
        : status !== "ok"
          ? "Couldn’t read Health Connect. Check exercise access or try again. Older workouts may be unavailable."
          : "No finished Samsung Health workouts found starting from " +
            windowText +
            ".";
    pop(
      `<h2>Samsung Health</h2><p>${info}</p><p>In Samsung Health permissions, expand Allowed to write → Activity and enable Exercise. Open Samsung Health to sync, then try again.</p><div class=wrap>${status !== "ok" ? settingsButton(false) : ""}${settingsButton()}${btn("Try again", "getExercise", "", "primary")}${btn("Close", "cancelCare")}</div>`,
    );
    return;
  }
  const lines = [
    ...new Set(
      data.map(
        (x) =>
          (workoutNames[x.type] || "Workout") +
          " · " +
          x.minutes +
          " min · " +
          x.when,
      ),
    ),
  ];
  const existing = new Set(r.previous.split("\n"));
  pop(`<h2>Choose workouts</h2><p>Samsung Health · ${windowText}. Minutes include pauses.</p>
 ${lines.map((line, i) => `<label class=workout><input type=checkbox data-workout="${i}" ${existing.has(line) ? "disabled" : ""}> ${esc(line)}${existing.has(line) ? " · Already added" : ""}</label>`).join("")}
 <p>Selected workouts will follow your existing movement notes. ${r.c.done ? "Adding them returns this card to drafts." : ""}</p>
 <div class=wrap><button id=addWorkouts class=primary disabled>Add to card</button>${btn("Cancel", "cancelCare")}</div>`);
  const chosen = () =>
    [...article.querySelectorAll("[data-workout]:enabled:checked")].map(
      (el) => lines[el.dataset.workout],
    );
  const add = $("#addWorkouts");
  for (const el of article.querySelectorAll("[data-workout]"))
    el.onchange = () => (add.disabled = !chosen().length);
  add.onclick = () => {
    const items = chosen();
    if (items.length)
      applyCare(
        r,
        [r.previous, ...items].filter(Boolean).join("\n"),
        "Added from Samsung Health. You can edit the notes above.",
      );
  };
}
