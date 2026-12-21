"use strict";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog"),
  article = $("article");
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (label, act, id = "", cls = "", extra = "") =>
  `<button class="${cls}" data-act="${act}" data-id="${esc(id)}" ${extra}>${label}</button>`;
const families = {
  Joy: "Joyful Happy Excited Proud Grateful Hopeful Playful Content",
  Sadness: "Sad Lonely Hurt Disappointed Grieving Empty Discouraged",
  Fear: "Afraid Anxious Worried Panicked Insecure Overwhelmed Nervous",
  Anger: "Angry Irritated Frustrated Resentful Jealous Envious Furious",
  Shame: "Ashamed Guilty Embarrassed Regretful Inadequate",
  Disgust: "Disgusted Repulsed Uncomfortable",
  Surprise: "Surprised Confused Curious Amazed Shocked",
  Connection: "Loved Loving Safe Calm Relieved Connected Tender",
};
const sections = [
  "Mood",
  "Emotions",
  "Urges",
  "Behaviors",
  "Skills",
  "Daily care",
  "Journal",
];
const subtitles = [
  "",
  "Choose a feeling, then rate its intensity",
  "What did you feel pulled to do?",
  "What happened today",
  "Skills you practiced",
  "Sleep, medication, food and more",
  "Reflections and notes for your session",
];
const types = {
  e: "Intensity 1–10",
  1: "Rating 1–5",
  0: "Rating 0–5",
  m: "Mood 0–10",
  y: "Yes / No",
  n: "Number",
  t: "Text",
  u: "Overall skill use 0–7",
};
const fields = [];
function add(s, label, type = "1", group = "") {
  fields.push({ s, label, type, group, id: "f" + fields.length });
}
add(0, "Mood", "m");
for (const [g, list] of Object.entries(families))
  for (const l of list.split(" ")) add(1, l, "1", g);
for (const l of [
  "Suicidal thoughts",
  "Self-harm",
  "Alcohol or drugs",
  "Quit therapy",
  "Avoid or withdraw",
])
  add(2, l, "e");
for (const l of [
  "Self-harm",
  "Suicide attempt",
  "Alcohol or drug use",
  "Therapy homework completed",
])
  add(3, l, "y");
for (const l of ["Self-harm count", "Alcohol or drug amount", "Judgment count"])
  add(3, l, "n");
add(3, "Substances and amounts", "t");
add(4, "Overall skill use", "u");
for (const [g, list] of Object.entries(guides))
  for (const l in list) add(4, l, "1", g);
for (const l of ["Emotional distress", "Physical distress", "Joy"])
  add(5, l, "0");
add(5, "Hours of sleep", "n");
add(5, "Sleep quality");
add(5, "Medication as prescribed", "y");
for (const l of [
  "Medication changes",
  "Food and nutrition",
  "Movement / exercise",
  "Physical health",
])
  add(5, l, "t");
for (const l of [
  "What stood out today?",
  "Prompting events and thoughts",
  "What helped?",
  "For my next session",
])
  add(6, l, "t");
sections.push("Session check-in");
subtitles.push("Optional weekly goals, urges and confidence");
for (const l of ["Urge to quit therapy", "Urge to use drugs", "Suicidal urge"])
  add(7, l, "e");
for (const l of [
  "Confidence managing emotions",
  "Confidence changing actions",
  "Confidence managing thoughts",
])
  add(7, l, "0");
for (const l of [
  "Skills and goals for this week",
  "Homework plan",
  "How often I filled in my card",
])
  add(7, l, "t");

// Keep all v1 field IDs stable. New options are appended after the original set.
const practice = {
  Mindfulness: {
    "Observe your breath":
      "Try following the movement of one comfortable breath. When you notice your attention elsewhere, gently bring it back. You can also follow a sound or a movement instead.",
    "Describe without guessing":
      "Put a few words to what you actually noticed. Try “I hear a door close” and separate that from “someone is upset with me.” Name interpretations as thoughts.",
    "Participate in an activity":
      "Try something familiar, like folding a towel. Let yourself get involved in doing it, bringing attention back to the movement when you notice self-criticism.",
  },
  "Distress tolerance": {
    "ACCEPTS · Activities":
      "Choose one safe activity that can hold your attention for a few minutes. Try sorting a drawer or doing a puzzle. Decide when to check back in with the original problem.",
    "ACCEPTS · Contributing":
      "If you have the energy, do a small kindness, like sending a supportive message. Notice whether turning attention outward briefly helps you ride out the urge.",
    "ACCEPTS · Thoughts":
      "Occupy your attention with a neutral mental task. List cities by letter or count objects of one color. Come back to the next item if your mind wanders.",
    "Self-soothe with sound":
      "Pick a sound you find reassuring. Listen for quieter background sounds and changes in rhythm. Stop or switch senses if it becomes uncomfortable.",
    "IMPROVE · Encouragement":
      "Choose a truthful, supportive phrase you could say to a friend. Try “I can take this one minute at a time.” Repeat it slowly and notice whether it helps.",
  },
  "Emotion regulation": {
    "ABC · Plan a day":
      "Choose something pleasant, one doable challenge and a difficult moment to rehearse. Schedule each. Later notice which part helped and adjust the plan for tomorrow.",
    "Notice emotional vulnerability":
      "Recall what was happening before the emotion began. Notice sleep, illness, hunger, stress and earlier experiences. Pick one factor that you could address gently today.",
  },
  "Interpersonal effectiveness": {
    "DEAR · Make a request":
      "Describe what happened, express how it affected you, ask for something specific and explain how that could help. Try writing a short draft before the conversation.",
    "MAN · Stay on track":
      "Keep the goal in mind, use a steady voice if possible and consider a workable compromise. Practice returning to your request after a distraction.",
    "Self-validation":
      "Name your emotion. Look for a reason it makes sense in light of the situation or your history. Try a kind sentence acknowledging it, then choose what to do next.",
  },
};
for (const [g, items] of Object.entries(practice)) {
  Object.assign(guides[g], items);
  for (const label of Object.keys(items)) {
    add(4, label, "1", g);
    fields.at(-1).optional = true;
  }
}
const retired = new Set([
  "Suicide attempt",
  "Alcohol or drug amount",
  "Therapy homework completed",
  "How often I filled in my card",
]);
const followUps = {
  "Self-harm count": "Self-harm",
  "Substances and amounts": "Alcohol or drug use",
  "Judgment count": "Judging myself or others",
};
const extraFeelings = {
  Joy: "Amused Delighted Inspired Energized Satisfied Optimistic Cheerful Confident Enthusiastic",
  Sadness:
    "Heartbroken Hopeless Helpless Rejected Homesick Abandoned Isolated Numb Miserable Tearful",
  Fear: "Terrified Apprehensive Uneasy Dread Vulnerable Restless Startled Threatened Stressed",
  Anger:
    "Annoyed Agitated Bitter Defensive Impatient Outraged Irritable Betrayed Offended",
  Shame: "Humiliated Exposed Unworthy Mortified Self-conscious Remorseful",
  Disgust: "Revolted Disapproving Disgust Contempt Appalled",
  Surprise: "Astonished Bewildered Speechless Distracted Uncertain",
  Connection:
    "Accepted Affectionate Compassionate Seen Supported Trusting Peaceful Secure",
  Other:
    "Bored Tired Drained Detached Disconnected Mixed Indifferent Unsettled",
};
for (const [g, names] of Object.entries(extraFeelings))
  for (const l of names.split(" ")) add(1, l, "e", g);
const moreTargets = [
  "Avoiding responsibilities",
  "Staying in bed",
  "Isolating",
  "Seeking reassurance",
  "Checking repeatedly",
  "Ruminating",
  "Judging myself or others",
  "Arguing",
  "Yelling",
  "Acting impulsively",
  "Spending impulsively",
  "Skipping meals",
  "Binge eating",
  "Restricting food",
  "Overexercising",
  "Using nicotine",
  "Gambling",
  "Scrolling for hours",
  "Putting things off",
  "Picking at skin",
  "Pulling hair",
  "People pleasing",
  "Ignoring boundaries",
  "Skipping medication",
  "Avoiding a session",
  "Withdrawing from support",
  "Reaching out for help",
  "Setting a boundary",
  "Taking a break",
  "Following my care plan",
  "Doing something enjoyable",
];
for (let s of [2, 3])
  for (let l of moreTargets) {
    add(s, l, s === 2 ? "e" : "y");
    fields.at(-1).optional = true;
  }
for (const f of fields) if (f.s === 1) f.type = "e";
// Append new choices so earlier card and backup IDs remain unchanged.
const commonTargets = new Set([
  "Ruminating",
  "Acting impulsively",
  "Binge eating",
  "Restricting food",
  "Spending impulsively",
  "Yelling",
]);
for (const f of fields)
  if ([2, 3].includes(f.s) && commonTargets.has(f.label)) f.optional = false;
for (const s of [2, 3]) {
  const visibleTargets =
    s === 2
      ? ["Lying", "Aggression", "Gaming", "Social media", "Other urge"]
      : [
          "Lying",
          "Avoidance",
          "Aggression",
          "Oversleeping",
          "Stealing",
          "Social media",
          "Gaming",
          "Other behavior",
        ];
  for (const name of visibleTargets) add(s, name, s === 2 ? "e" : "y");
  for (const name of [
    "Staying up late",
    "Canceling plans",
    "Skipping work or school",
    "Shutting down",
    "Sending impulsive messages",
    "Replaying conversations",
    "Comparing myself to others",
    "Seeking approval",
    "Using caffeine",
    "Compulsive shopping",
    "Breaking things",
    "Taking risks",
    "Asking for support",
    "Taking medication as planned",
    "Going for a walk",
    "Keeping a commitment",
    ...(s === 2 ? ["Stealing", "Oversleeping"] : []),
  ]) {
    add(s, name, s === 2 ? "e" : "y");
    fields.at(-1).optional = true;
  }
}
// Preserve positional IDs for earlier replies, backups and history.
const pastOnly = new Set(
  fields
    .filter(
      (f) =>
        f.s === 6 ||
        (f.s === 2 && f.label === "Other urge") ||
        (f.s === 3 && f.label === "Other behavior"),
    )
    .map((f) => f.id),
);
add(6, "Journal entry", "t");
const journalField = fields.at(-1);
const legacyAmount = fields.find(
  (f) => f.label === "Alcohol or drug amount",
).id;
const substanceInfo = fields.find(
  (f) => f.label === "Substances and amounts",
).id;
const faces = {
  Joy: "😊",
  Sadness: "😢",
  Fear: "😨",
  Anger: "😠",
  Shame: "😳",
  Disgust: "🤢",
  Surprise: "😮",
  Connection: "🥰",
  Other: "🫥",
  "My items": "✨",
};
const moodFaces = {
  Joyful: "😄",
  Happy: "😊",
  Excited: "🤩",
  Proud: "🥹",
  Grateful: "🙏",
  Hopeful: "🌤️",
  Playful: "😜",
  Content: "☺️",
  Sad: "😢",
  Lonely: "🥺",
  Hurt: "💔",
  Disappointed: "😞",
  Grieving: "😔",
  Empty: "🫥",
  Afraid: "😱",
  Anxious: "😰",
  Worried: "😟",
  Panicked: "😨",
  Overwhelmed: "😵‍💫",
  Nervous: "😬",
  Angry: "😡",
  Frustrated: "😤",
  Irritated: "😒",
  Furious: "🤬",
  Embarrassed: "🫣",
  Guilty: "😔",
  Surprised: "😲",
  Confused: "😕",
  Curious: "🧐",
  Loved: "🥰",
  Calm: "😌",
  Relieved: "😮‍💨",
  Tired: "🥱",
  Bored: "😑",
  Jealous: "😒",
};
const how = {
  Nonjudgmentally: "Notice facts without judging",
  "One-mindfully": "Focus on one thing at a time",
  Effectively: "Do what works for your goal",
};
const prompts = [
  "Intensity",
  "When did you feel it?",
  "What made you more vulnerable?",
  "What happened just before?",
  "What did you think it meant?",
  "What did you notice in your body?",
  "What did you feel like doing?",
  "What did you express or do?",
  "What happened afterward?",
  "What skills did you use?",
  "Where were you?",
  "Who were you with?",
  "Notes",
];
const suggestions = {
  1: ["Morning", "Afternoon", "Evening", "Night"],
  10: [
    "Home",
    "Work",
    "School",
    "Outdoors",
    "In transit",
    "Appointment",
    "Restaurant",
    "Store",
    "Gym",
    "Friend’s home",
  ],
  11: [
    "Alone",
    "Family",
    "Friends",
    "Partner",
    "Coworkers",
    "Therapist",
    "Group",
    "Strangers",
    "Pets",
  ],
  3: [
    "Conflict",
    "Uncertainty",
    "Work",
    "Money",
    "Health",
    "Relationship",
    "Memories",
  ],
};
function contextField(id, i) {
  return contextInput(field(id + i), i);
}
function contextInput(f, i) {
  let val = card().data[f.id] || "";
  let buttons = suggestions[i]
    ?.map((x) =>
      btn(
        x,
        "suggest",
        f.id,
        "",
        `aria-pressed="${val.split(", ").includes(x)}"`,
      ),
    )
    .join("");
  return `<div class=prompt><b>${prompts[i]}</b>${buttons ? "<div class=wrap>" + buttons + "</div>" : ""}${control(f)}</div>`;
}
function subfield(id, list) {
  const [key, episode, i] = id.split("~"),
    parent = list.find((x) => x.id === key);
  if (parent && id === key + "~prior" && [2, 3, 6].includes(parent.s))
    return {
      id,
      s: parent.s,
      type: "t",
      label: parent.label + " · Earlier details",
    };
  // Keep the original scales distinct from new ratings on the same target.
  if (parent && id === key + "~coach" && (key === "f0" || parent.s === 2)) {
    const mood = key === "f0";
    return {
      id,
      s: parent.s,
      type: mood ? "1" : "e",
      label: parent.label + " · Coach " + (mood ? "/5" : "/10"),
    };
  }
  if (
    parent &&
    episode === "note" &&
    extraQuestions[parent.s]?.[i] &&
    /^[0-7]$/.test(i) &&
    id === key + "~note~" + i
  )
    return {
      id,
      s: parent.s,
      type: "t",
      label: parent.label + " · " + extraQuestions[parent.s][i],
    };
  if (!parent || parent.s !== 1) return;
  if (id === key + "~old")
    return { id, s: 1, type: "1", label: parent.label + " (original rating)" };
  if (!/^[^~]+~[1-9]\d{0,3}~(?:[0-9]|1[0-2])$/.test(id)) return;
  return {
    id,
    s: 1,
    type: i === "0" ? "e" : "t",
    label: parent.label + " · " + episode + " · " + prompts[i],
  };
}
const emoji = (f) => moodFaces[f.label] || faces[f.group] || "✨";
function enabled(f) {
  if (pastOnly.has(f.id)) return false;
  if (
    (f.s === 2 || f.s === 3) &&
    !f.id.startsWith("c") &&
    db.custom.some((x) => x.s === f.s && x.label === f.label)
  )
    return false;
  if (f.s === 3 && Object.hasOwn(followUps, f.label))
    return (
      card().data[
        fields.find((x) => x.s === 3 && x.label === followUps[f.label]).id
      ] === "Yes"
    );
  return (
    !retired.has(f.label) &&
    (!f.optional || db.enabled?.includes(f.id)) &&
    !db.hidden.includes(f.id)
  );
}
function detailPanel(f, n) {
  const id = f.id + "~" + n + "~";
  return `<div class=episode>${n > 1 ? "<h3>Occurrence · " + n + "</h3>" + slider(field(id + 0)) : ""}<details data-episode="${id}"><summary>Details${Object.keys(card().data).some((k) => k.startsWith(id) && k !== id + "0") ? " ✓" : " · optional"}</summary></details></div>`;
}
document.addEventListener(
  "toggle",
  (event) => {
    const el = event.target,
      id = el.dataset?.episode;
    if (!id || !el.open || el.children.length > 1) return;
    el.insertAdjacentHTML(
      "beforeend",
      [1, 10, 11, 3, 12].map((i) => contextField(id, i)).join("") +
        "<details><summary>Explore this emotion with DBT</summary>" +
        [2, 4, 5, 6, 7, 8, 9].map((i) => contextField(id, i)).join("") +
        "</details>",
    );
  },
  true,
);
const careTips = {
  "Hours of sleep":
    "Estimate your last night of sleep, including partial hours.",
  "Sleep quality": "1 restless · 5 restful",
  "Emotional distress":
    "How painful did your emotions feel at their peak? 0 none · 5 extreme",
  "Physical distress": "Pain or discomfort at its peak. 0 none · 5 extreme",
  Joy: "Strongest joy today. 0 none · 5 very strong",
  "Medication as prescribed": "Skip if this doesn’t apply.",
  "Medication changes": "Any changes you want to remember?",
  "Food and nutrition":
    "Meals, appetite or anything that affected your energy.",
  "Movement / exercise":
    "Walking, stretching, active chores, a workout or rest. Note duration or how it felt if helpful.",
  "Physical health": "Symptoms, illness or changes in how your body felt.",
};
const extraQuestions = {
  2: [
    "What set off the urge?",
    "What did you want to do?",
    "What helped or got in the way?",
    "How did you respond?",
    prompts[10],
    prompts[11],
    "When did you feel the urge?",
    "Notes",
  ],
  3: [
    "What led up to it?",
    "What happened afterward?",
    "What could help next time?",
    prompts[10],
    prompts[11],
    "How many times?",
  ],
  4: ["Where did you practice?", "What worked or felt difficult?"],
};
function hasEntry(f) {
  return Object.keys(card().data).some((k) => k.split("~")[0] === f.id);
}
function chip(f) {
  const value = card().data[f.id],
    present = hasEntry(f),
    label =
      f.group === "Mindfulness" && Object.hasOwn(how, f.label)
        ? how[f.label]
        : f.label;
  const suffix =
    isUrgeScale(f) && value === "0"
      ? "None"
      : card().data[f.id + "~coach"]
        ? card().data[f.id + "~coach"] + "/10"
        : value !== undefined
          ? value === "Yes" || value === "Used"
            ? "✓"
            : f.type === "t"
              ? "✓"
              : value
          : card().data[f.id + "~old"]
            ? card().data[f.id + "~old"] + "/5"
            : present
              ? "✓"
              : "";
  return btn(
    (f.s === 1 ? emoji(f) + " " : "") +
      esc(label) +
      (suffix ? " <strong>" + esc(suffix) + "</strong>" : ""),
    "entry",
    f.id,
    "chip",
    `aria-pressed="${present}"`,
  );
}
function feeling(f) {
  return chip(f);
}
function emotionBody(fs) {
  const groups = [...new Set(fs.map((f) => f.group))];
  const saved = fs.filter(hasEntry);
  if (saved.length) groups.unshift("Selected");
  const group = groups.includes(chosen[1])
    ? chosen[1]
    : fs.find(hasEntry)?.group || groups[0];
  chosen[1] = group;
  return `<input type=search id=feelSearch aria-label="Search all feelings" placeholder="Search all feelings"><div class=tag>Emotion categories</div><div class="wrap cats">${groups.map((g) => btn((g === "Selected" ? "✓" : faces[g] || "✨") + " " + esc(g) + (g === "Selected" ? " (" + saved.length + ")" : ""), "group", "1|" + g, "", `aria-pressed="${group === g}"`)).join("")}</div><div class=tag id=familyHeading>${esc(group || "Your")} feelings</div><div class=chips id=feelRows>${(group === "Selected" ? saved : fs.filter((f) => f.group === group)).map(chip).join("")}</div>`;
}
function isUrgeScale(f) {
  return f.type === "e" && (f.s === 2 || (f.s === 7 && f.id.startsWith("f")));
}
// Coach urges already match. Only imported mood needs rescaling.
function diaryScale(key, value) {
  if (!key.endsWith("~coach")) return [key, value];
  return [
    key.slice(0, -6),
    key === "f0~coach" ? String((Number(value) - 1) * 2.5) : value,
  ];
}
function scaleNote(key, value) {
  return (
    "DBT Coach · " + diaryScale(key, value)[1] + "/10 in Progress and reports"
  );
}
function slider(f, prepValues = null) {
  const original = !prepValues && Object.hasOwn(card().data, f.id + "~coach");
  if (original) f = field(f.id + "~coach");
  const max = { e: 10, u: 7, m: 10, 1: 5, 0: 5 }[f.type],
    min = ["1", "e"].includes(f.type) ? 1 : 0;
  const val = (prepValues || card().data)[f.id];
  const urge = isUrgeScale(f),
    none = urge && val === "0";
  const rated = val !== undefined && val !== "Used" && !none;
  const mood = f.s === 0,
    sleep = f.label === "Sleep quality";
  const caption = mood
    ? "How was your mood?"
    : f.s === 5 || prepValues
      ? f.label
      : f.type === "u"
        ? "Overall skill use"
        : f.s === 4
          ? "Helpfulness · optional"
          : f.s === 2
            ? "Peak urge"
            : "Intensity";
  const endpoints = mood
    ? ["Very low", "Very good"]
    : sleep
      ? ["Restless", "Restful"]
      : f.type === "u"
        ? ["Unaware", "Automatic and helpful"]
        : f.s === 4
          ? ["Not helpful", "Very helpful"]
          : f.label.startsWith("Confidence")
            ? ["No confidence", "Very confident"]
            : [
                min === 0 ? "None" : "Mild",
                f.s === 5 ? "Very strong" : "Very intense",
              ];
  const note =
    original && mood
      ? scaleNote(f.id, val)
      : f.s === 5 && Object.hasOwn(careTips, f.label) && !sleep
        ? careTips[f.label].split(" 0 none")[0]
        : "";
  const clearable = mood || f.s === 5 || prepValues || urge;
  const action = urge && !rated && !none ? "noUrge" : "clearScore";
  return `<div class="meter ${mood ? "mood" : ""}" data-rated="${rated}" data-none="${none}"><div class=row>${mood ? "<h2>How was your mood?</h2>" : "<b>" + esc(caption) + "</b>"}<output aria-live="polite">${none ? "No urge" : rated ? esc(val) + " / " + max : "Not rated"}</output></div>${note ? "<small>" + esc(note) + "</small>" : ""}<div class=rail><input type=range style="--fill:${rated ? (100 * (Number(val) - min)) / (max - min) : 0}%" aria-valuetext="${none ? "No urge" : rated ? esc(val) + " of " + max : "Not rated. Tap or slide to rate."}" data-${prepValues ? "prep" : "field"}="${f.id}" aria-label="${esc(mood ? "Mood" : caption)}" min="${min}" max="${max}" value="${rated ? esc(val) : mood ? 5 : min}" step=1></div><div class=row><small>${min} · ${endpoints[0]}</small>${clearable ? btn(action === "noUrge" ? "No urge" : "Clear", action, f.id, "flat resetScore", urge ? "data-urge" : rated ? "" : "hidden") : ""}<small>${max} · ${endpoints[1]}</small></div></div>`;
}
function showScore(el, clear = false, none = false) {
  const meter = el.closest(".meter");
  meter.dataset.rated = String(!clear && !none);
  meter.dataset.none = String(none);
  if (!clear && el.dataset.field === "f0~coach")
    meter.querySelector("small").textContent = scaleNote(
      el.dataset.field,
      el.value,
    );
  meter.querySelector("output").textContent = none
    ? "No urge"
    : clear
      ? "Not rated"
      : el.value + " / " + el.max;
  el.setAttribute(
    "aria-valuetext",
    none
      ? "No urge"
      : clear
        ? "Not rated. Tap or slide to rate."
        : el.value + " of " + el.max,
  );
  el.style.setProperty(
    "--fill",
    clear ? "0%" : (100 * (el.value - el.min)) / (el.max - el.min) + "%",
  );
  const reset = meter.querySelector(".resetScore");
  if (reset?.hasAttribute("data-urge")) {
    reset.dataset.act = clear && !none ? "noUrge" : "clearScore";
    reset.textContent = clear && !none ? "No urge" : "Clear";
  } else if (reset) reset.hidden = clear;
}
function skillGuide(f) {
  if (f.s !== 4 || f.type !== "1") return "";
  return (
    guides[f.group]?.[f.label] ??
    (f.label === "Prioritize Goals"
      ? guides["Interpersonal effectiveness"]["Clarify priorities"]
      : f.label === "Accumulate Positive Experiences"
        ? [
            guides["Emotion regulation"]["Accumulate positives · short term"],
            guides["Emotion regulation"]["Accumulate positives · long term"],
          ].join(" ")
        : null)
  );
}
function entryEditor(f) {
  const v = card().data[f.id],
    old = card().data[f.id + "~old"];
  const skills = f.s === 4 && f.type === "1",
    behavior = f.s === 3 && f.type === "y";
  const guide = skillGuide(f);
  if (skills && v === undefined) {
    pop(`<div class=tag>${esc(f.group || "Skills")}</div><h2>${esc(f.label)}</h2>
      ${guide ? "<p class=skillGuide>" + esc(guide) + "</p>" : ""}
      <div class="wrap">${btn("I practiced this", "practice", f.id, "primary")}${btn("Back to card", "doneItem", f.id, "flat")}</div>`);
    return;
  }
  if (v === undefined && behavior) update(f.id, "Yes");
  let body = ["y", "t", "n"].includes(f.type) ? control(f) : slider(f);
  if (f.type === "u")
    body +=
      "<small>1 declined · 2 wanted to but didn’t · 3 tried · 4 used without benefit · 5 used with benefit · 6 automatic without benefit</small>";
  if (f.s === 1) {
    let episodes = Math.max(
      1,
      ...Object.keys(card().data)
        .filter((k) => k.startsWith(f.id + "~"))
        .map((k) => +k.split("~")[1] || 1),
    );
    body =
      (old ? "<p>Earlier rating · " + esc(old) + "/5</p>" : "") +
      body +
      `<div class=episodes>${Array.from({ length: episodes }, (_, i) => detailPanel(f, i + 1)).join("")}</div>` +
      btn("＋ Another rating", "episode", f.id, "flat");
  } else {
    if (behavior && card().data[f.id] === "Yes")
      body += fields
        .filter((x) => x.s === 3 && followUps[x.label] === f.label)
        .map(row)
        .join("");
    if (skills)
      body =
        (guide
          ? "<details open><summary>How to practice</summary><p class=skillGuide>" +
            esc(guide) +
            "</p></details>"
          : "") +
        "<p>Recorded as practiced. You can also rate how helpful it was.</p>" +
        body +
        btn("Practice only", "practice", f.id, "flat");
    if (!behavior || card().data[f.id] === "Yes")
      body +=
        "<details><summary>Details " +
        (Object.keys(card().data).some((k) => k.startsWith(f.id + "~note~"))
          ? "✓"
          : "· optional") +
        "</summary>" +
        { 2: [6, 0, 4, 5, 1, 2, 3, 7], 3: [5, 0, 3, 4, 1, 2], 4: [0, 1] }[f.s]
          .map((i) => {
            const q = extraQuestions[f.s][i],
              note = field(f.id + "~note~" + i);
            if (
              f.s === 3 &&
              i === 5 &&
              !Object.hasOwn(card().data, note.id) &&
              Object.values(followUps).includes(f.label)
            )
              return "";
            return q === prompts[10] || q === prompts[11]
              ? contextInput(note, q === prompts[10] ? 10 : 11)
              : "<label>" + q + control(note) + "</label>";
          })
          .join("") +
        "</details>";
  }
  if (Object.hasOwn(card().data, f.id + "~prior"))
    body += row(field(f.id + "~prior"));
  pop(
    `<div class=tag>${sections[f.s]}</div><h2>${f.s === 1 ? emoji(f) + " " : ""}${esc(f.label)}</h2>${body}<div class="row actions">${btn("Clear item", "clearItem", f.id, "flat")}${btn("Done", "doneItem", f.id, "primary")}</div><small id=saveNotice>${statusText()}</small>`,
  );
  article.dataset.edit = f.id;
}
function clearRelated(c, f) {
  for (const k of Object.keys(c.data))
    if (
      k.startsWith(f.id + "~") ||
      (f.s === 3 && followUps[field(k).label] === f.label)
    )
      delete c.data[k];
}
function refreshItems(f) {
  if (!f || tab !== 0 || !$("#body" + f.s)) return;
  const search = $("#feelSearch")?.value;
  $("#body" + f.s).innerHTML = groupBody(f.s);
  $("#count" + f.s).textContent = count(f.s);
  if (f.s === 1 && search && $("#feelSearch")) {
    $("#feelSearch").value = search;
    $("#feelSearch").dispatchEvent(new Event("input", { bubbles: true }));
  }
}
// Never shrink the live field to measure it. That clamps the page scroll
// position when a long journal is near the end of the document.
const fitsText = CSS.supports("field-sizing", "content");
function grow(el) {
  if (el.tagName !== "TEXTAREA" || !el.offsetWidth) return;
  if (!fitsText) {
    const copy = el.cloneNode(false);
    copy.removeAttribute("id");
    copy.style.cssText =
      "position:fixed;visibility:hidden;top:0;left:0;height:auto;width:" +
      el.getBoundingClientRect().width +
      "px";
    copy.value = el.value;
    el.after(copy);
    const height = copy.scrollHeight + 3;
    copy.remove();
    el.style.height = height + "px";
  }
  if (el === document.activeElement) followCaret();
}

let caretFrame;
function followCaret() {
  const el = document.activeElement;
  if (el?.tagName !== "TEXTAREA") return;
  cancelAnimationFrame(caretFrame);
  caretFrame = requestAnimationFrame(() => {
    if (el !== document.activeElement || el.selectionStart !== el.selectionEnd)
      return;
    const box = el.getBoundingClientRect(),
      view = window.visualViewport;
    const dialog = el.closest("dialog");
    const top =
      Math.max(view?.offsetTop || 0, dialog?.getBoundingClientRect().top || 0) +
      10;
    const bar = dialog ? dialog.querySelector(".actions") : $("nav");
    let bottom = view ? view.offsetTop + view.height : innerHeight;
    if (dialog)
      bottom = Math.min(bottom, dialog.getBoundingClientRect().bottom);
    if (bar && (dialog || getComputedStyle(bar).position === "fixed"))
      bottom = Math.min(bottom, bar.getBoundingClientRect().top);
    bottom -= 14;
    if (bottom <= top || (box.top >= top && box.bottom <= bottom)) return;

    // Match wrapping, including text after a mid-word edit. Measure only
    // the insertion line and leave the real selection and IME untouched.
    const style = getComputedStyle(el);
    const mirror = document.createElement("div");
    mirror.style.cssText =
      "position:fixed;visibility:hidden;left:0;top:0;white-space:pre-wrap;overflow-wrap:break-word;";
    for (const key of [
      "font",
      "lineHeight",
      "letterSpacing",
      "wordSpacing",
      "tabSize",
      "direction",
    ])
      mirror.style[key] = style[key];
    mirror.style.width =
      box.width -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight) -
      parseFloat(style.borderLeftWidth) -
      parseFloat(style.borderRightWidth) +
      "px";
    mirror.textContent = el.value + "\u200b";
    el.after(mirror);
    const range = document.createRange();
    range.setStart(mirror.firstChild, el.selectionStart);
    range.collapse(true);
    const offset =
      range.getBoundingClientRect().top - mirror.getBoundingClientRect().top;
    mirror.remove();
    const y =
      box.top +
      el.clientTop +
      parseFloat(style.paddingTop) +
      offset -
      el.scrollTop;
    const delta =
      y < top
        ? y - top
        : Math.max(0, y + parseFloat(style.lineHeight) - bottom);
    if (delta) (dialog || window).scrollBy(0, delta);
  });
}
document.addEventListener("focusin", followCaret);
document.addEventListener("selectionchange", followCaret);
window.visualViewport?.addEventListener("resize", followCaret);
window.addEventListener("resize", () => {
  if (!fitsText) document.querySelectorAll("textarea").forEach(grow);
  followCaret();
});
document.addEventListener(
  "toggle",
  (e) => {
    if (e.target.open) e.target.querySelectorAll("textarea").forEach(grow);
  },
  true,
);
document.addEventListener("keydown", (e) => {
  const el = e.target;
  if (el.type === "range" && ["Enter", " ", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    if (e.key === "Home") el.value = el.min;
    if (e.key === "End") el.value = el.max;
    if (
      el.closest(".meter").dataset.rated === "false" ||
      el.getAttribute("aria-valuetext") !== el.value + " of " + el.max
    )
      el.dispatchEvent(new Event("input", { bubbles: true }));
  }
});
// The native range can change on touch-down, even when the user scrolls.
// Let the browser own vertical scrolling. Commit only a tap or a horizontal drag.
// WebView may retarget the synthetic click to the newly visible Clear button.
// A rail tap has already been handled by pointerup.
document.addEventListener(
  "touchend",
  (e) => {
    if (e.target.closest(".rail") && e.cancelable) e.preventDefault();
  },
  { passive: false },
);
let gesture = null;
document.addEventListener("pointerdown", (e) => {
  const track = e.target.closest(".rail");
  if (!track || e.button !== 0 || !e.isPrimary || gesture) return;
  const input = track.querySelector("input");
  gesture = {
    track,
    input,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    previous: input.value,
    blank: input.closest(".meter").dataset.rated === "false",
    none: input.closest(".meter").dataset.none === "true",
  };
  track.setPointerCapture(e.pointerId);
  if (e.pointerType === "mouse") input.focus({ preventScroll: true });
});
function moveRail(e) {
  const g = gesture;
  if (!g || e.pointerId !== g.id) return;
  const dx = Math.abs(e.clientX - g.x),
    dy = Math.abs(e.clientY - g.y);
  if (!g.axis && Math.max(dx, dy) > 7) g.axis = dy > dx ? "y" : "x";
  if (g.axis === "y" || (!g.axis && e.type === "pointermove")) return;
  const input = g.input,
    r = g.track.getBoundingClientRect();
  input.value = String(
    Math.round(
      Number(input.min) +
        ((input.max - input.min) * (e.clientX - r.left - 10.5)) /
          (r.width - 21),
    ),
  );
  showScore(input);
}
function endRail(e) {
  const g = gesture;
  if (!g || g.id !== e.pointerId) return;
  if (e.type === "pointerup") moveRail(e);
  gesture = null;
  const input = g.input;
  if (e.type !== "pointerup" || g.axis === "y") {
    input.value = g.previous;
    showScore(input, g.blank, g.none);
    return;
  }
  if (g.blank || input.value !== g.previous) {
    input.dataset.start = "1";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
}
document.addEventListener("pointermove", moveRail);
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  document.addEventListener(event, endRail);
function optionsFor(s) {
  const candidates = all().filter(
    (f) =>
      f.s === s &&
      !pastOnly.has(f.id) &&
      !retired.has(f.label) &&
      !(s === 3 && Object.hasOwn(followUps, f.label)),
  );
  return `<input type=search id=targetSearch placeholder="Search options" aria-label="Search options">${btn("＋ Add my own", "add", s, "soft")}${candidates.map((f) => `<label class=option><input type=checkbox data-show="${f.id}" ${enabled(f) ? "checked" : ""}> ${s === 1 ? emoji(f) + " " : ""}${esc(f.label)}</label>`).join("")}`;
}
function theme() {
  const dark =
    db.theme === "dark" ||
    (!["light", "dark"].includes(db.theme) &&
      matchMedia("(prefers-color-scheme:dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  native?.colors?.(dark);
}
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", theme);

const icons = [
  "M4 4h16v17H4zM8 2v4M16 2v4M8 11h8M8 15h5",
  "M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5M12 7v6l4 2",
  "M3 20h18M6 16V9m6 7V4m6 12v-5",
  "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  "M12 15V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2",
];
icons.push("M4 4h16v16H4zM8 2v5m8-5v5M4 9h16M8 14l3 3 5-5");
const tabs = ["Diary", "History", "Progress", "Skills", "Share", "Prep"];
const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const appointments = () => db.appointments || [];
let prepDate = "";
function offsetDate(date, n) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function localDate(d = new Date()) {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    .toISOString()
    .slice(0, 10);
}
const weekday = (date) => new Date(date + "T12:00:00Z").getUTCDay();
const meetingOn = (date) =>
  appointments()
    .filter((a) => a.day === weekday(date))
    .sort((a, b) => a.time.localeCompare(b.time));
function nextSession() {
  const today = localDate();
  for (let i = 0; i < 7; i++) {
    const date = offsetDate(today, i);
    if (meetingOn(date).length) return date;
  }
  return offsetDate(today, 6 - weekday(today));
}
function friendlyTime(t) {
  let [h, m] = t.split(":");
  return (+h % 12 || 12) + ":" + m + (+h >= 12 ? " PM" : " AM");
}
function reminder() {
  const today = localDate(),
    date = nextSession();
  if (!appointments().length || ![today, offsetDate(today, 1)].includes(date))
    return "";
  return (
    '<div class="panel reminder"><b>' +
    (today === date ? "Today" : "Tomorrow") +
    " · " +
    meetingOn(date)
      .map((a) => a.kind + " " + friendlyTime(a.time))
      .join(" · ") +
    "</b>" +
    btn("Review session prep", "go", 5, "soft") +
    "</div>"
  );
}
function refreshPrompt() {
  if ($("#reminder")) $("#reminder").innerHTML = reminder();
}
document.addEventListener("visibilitychange", refreshPrompt);
setInterval(refreshPrompt, 60000);
function schedule() {
  const list = appointments();
  pop(`<h2>Weekly appointments</h2><p>Use local time. Your diary will prompt you the day before and on the day. Only this device uses your schedule.</p>
 ${list.map((a, i) => '<div class="row field"><b>' + a.kind + " · " + weekdays[a.day] + " " + friendlyTime(a.time) + "</b>" + btn("Remove", "removeAppt", i, "flat") + "</div>").join("")}
 <label>Appointment<select id=kind>${["Individual", "Group", "Other"].map((k) => "<option " + (list.some((a) => a.kind === "Individual") && k === "Group" ? "selected" : "") + ">" + k + "</option>").join("")}</select></label>
 <label>Repeats every<select id=apptDay><option value="">Choose a weekday</option>${weekdays.map((d, i) => '<option value="' + i + '" ' + (list.length && list.at(-1).day === i ? "selected" : "") + ">" + d + "</option>").join("")}</select></label>
 <label>Start time · 24 hours<input id=apptTime inputmode=numeric maxlength=5 placeholder="HHMM" autocomplete=off></label><p id=apptError role=alert></p>
 <div class=wrap>${btn("Add appointment", "addAppt", "", "primary")}${btn("Done", "doneItem")}</div>
 ${native?.remindersEnabled && list.length ? "<label><input type=checkbox id=notify " + (native.remindersEnabled() ? "checked" : "") + "> Also notify me around 6 PM the day before</label><small>Optional. Android may show the app name on the lock screen. No diary content is included.</small>" : ""}`);
}
function saveSchedule() {
  db.appointments.sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
  if (save() && native?.remindersEnabled && native.remindersEnabled())
    native.setReminders(scheduleDays());
  prepDate = nextSession();
  render();
  schedule();
}
function scheduleDays() {
  return Array.from(new Set(appointments().map((a) => a.day))).join(",");
}
function prepLinks() {
  const end = offsetDate(prepDate, -1),
    from = offsetDate(end, -6);
  const cards = db.cards
    .filter((c) => c.done && c.date >= from && c.date <= end)
    .map(progressCard);
  const count = new Set(cards.map((c) => c.date)).size;
  return `<details class=review><summary>Look back at the week</summary><p>${pretty(from)} – ${pretty(end)}</p>
 ${count ? summaryStats(cards, 7, end) : "<p>No completed cards for these dates. You can still write down what you’d like to discuss.</p>"}
 <p>Which moment would you like help with? Was there a skill you’d like to practice together?</p>
 ${btn("Open report for these dates", "prepReport", end, "soft")}<small>Starts with nothing selected. Prep notes stay private.</small></details>`;
}
function savedPrep() {
  return (
    Object.keys(db.prep || {})
      .filter((d) => Object.keys(db.prep[d]).length)
      .sort()
      .reverse()
      .map((d) =>
        btn(pretty(d), "pastPrep", d, "", `aria-pressed="${d === prepDate}"`),
      )
      .join("") || "<p>Your saved notes will appear here by date.</p>"
  );
}
function prep() {
  if (!prepDate) prepDate = nextSession();
  let data = db.prep?.[prepDate] || {},
    appts = meetingOn(prepDate);
  let controls = all()
    .filter((f) => f.s === 7 && enabled(f))
    .map((f) => {
      let v = data[f.id] ?? "";
      if (f.type === "t" || f.type === "n")
        return prepText(f.id, f.label, v, f.type === "n");
      if (f.type !== "y")
        return "<div class=field>" + slider(f, data) + "</div>";
      const options = ["Yes", "No"];
      return (
        "<label>" +
        esc(f.label) +
        '<select data-prep="' +
        f.id +
        '"><option value="">Choose · ' +
        types[f.type] +
        "</option>" +
        options
          .map(
            (x) =>
              "<option " + (v === x ? "selected" : "") + ">" + x + "</option>",
          )
          .join("") +
        "</select></label>"
      );
    })
    .join("");
  const previous = db.cards.filter((c) =>
    Object.keys(c.data).some((k) => field(k).s === 7),
  );
  return `<h1>Session prep</h1><p>Keep notes throughout the week. They’re separate from your diary and stay out of therapist reports.</p>
 <section class=panel><div class=row><h2>${appointments().length ? "Weekly schedule" : "When do you meet?"}</h2>${btn(appointments().length ? "Edit schedule" : "Set appointments", "schedule", "", "soft")}</div>
 ${
   appointments()
     .map(
       (a) =>
         "<div class=field>" +
         weekdays[a.day] +
         " · " +
         friendlyTime(a.time) +
         " · " +
         a.kind +
         "</div>",
     )
     .join("") ||
   "<p>Optional. Get a reminder here the day before your regular sessions.</p>"
 }</section>
 <section class=panel><label>Preparing for <input id=prepDate type=date value="${prepDate}"></label>
 <div class=wrap>${btn("‹ Week", "movePrep", -7)}${btn("Upcoming", "movePrep", 0)}${btn("Week ›", "movePrep", 7)}</div>
 ${prepLinks()}
 <small id=prepState>${dirty ? "Unsaved" : Object.keys(data).length ? "Saved on this device" : "Autosaves on this device"}</small>
 ${prepText("topics", "What would you like to talk about?", data.topics)}
 ${["Individual", "Group", "Other"]
   .filter((k) => appts.some((a) => a.kind === k) || data[k])
   .map((k) => prepText(k, k + " session notes", data[k]))
   .join("")}
 <details><summary>Goals, urges and confidence</summary>${controls}</details></section>
 <details><summary>Saved prep</summary><div class=wrap id=savedPrep>${savedPrep()}</div></details>
 ${
   previous.length
     ? "<details><summary>Earlier card check-ins</summary>" +
       previous
         .map(
           (c) =>
             "<b>" +
             pretty(c.date) +
             "</b><pre>" +
             esc(
               summary(
                 c,
                 Object.keys(c.data).filter((k) => field(k).s === 7),
               ),
             ) +
             "</pre>",
         )
         .join("") +
       "</details>"
     : ""
 }`;
}
function prepText(id, label, value = "", number = false) {
  return (
    "<label>" +
    esc(label) +
    (number
      ? '<input type=number data-prep="' + id + '" value="' + esc(value) + '">'
      : '<textarea data-prep="' +
        id +
        '" rows=1 autocomplete=off spellcheck=false placeholder="Write here…">' +
        esc(value) +
        "</textarea>") +
    "</label>"
  );
}
function savePrep(el) {
  const data = ((db.prep ??= {})[prepDate] ??= {});
  const hadData = Object.keys(data).length > 0;
  if (el.value) data[el.dataset.prep] = el.value;
  else delete data[el.dataset.prep];
  if (hadData !== Object.keys(data).length > 0)
    $("#savedPrep").innerHTML = savedPrep();
  $("#prepState").textContent = save() ? "Saved on this device" : "Unsaved";
}
function checkSchedule(d, list) {
  if (
    d.appointments !== undefined &&
    (!Array.isArray(d.appointments) ||
      d.appointments.some(
        (a) =>
          !Number.isInteger(a.day) ||
          !weekdaysIndex(a.day) ||
          !["Individual", "Group", "Other"].includes(a.kind) ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time),
      ))
  )
    throw Error();
  for (const [date, data] of Object.entries(d.prep || {})) {
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(Date.parse(date)))
      throw Error();
    for (const [k, v] of Object.entries(data))
      if (
        typeof v !== "string" ||
        (!["topics", "Individual", "Group", "Other"].includes(k) &&
          !list.some((f) => f.s === 7 && f.id === k))
      )
        throw Error();
  }
}
function weekdaysIndex(n) {
  return n >= 0 && n <= 6;
}

const uid = () => crypto.randomUUID();
const fresh = () => ({
  format: 4,
  cards: [],
  custom: [],
  hidden: [],
  roll: "04:00",
  current: null,
});
let db = fresh(),
  broken = false,
  dirty = false,
  tab = 0,
  chosen = {},
  metric = "f0",
  days = 30,
  selected = new Set(),
  baseline = "",
  restoring = null;
const native = window.Diary;
const read = () =>
  native ? native.read() : localStorage.getItem("stillwater.v1");
// Keep urges distinct from actions, even when their names overlap.
function canonicalField(s, label) {
  const name = label.trim().toLowerCase();
  if (s === 6 && name === "journal entry") return journalField;
  if (s !== 2 && s !== 3) return;
  let target;
  if (["avoidance", "avoid or withdraw"].includes(name))
    target = s === 2 ? "Avoid or withdraw" : "Avoidance";
  if (["spending", "spending impulsively"].includes(name))
    target = "Spending impulsively";
  return fields.find((f) => f.s === s && f.label === target);
}
function mergeAnswers(data, source, dest) {
  const earlier = [];
  for (const k of Object.keys(data)) {
    if (k !== source.id && !k.startsWith(source.id + "~")) continue;
    const suffix = k.slice(source.id.length),
      to = dest.id + suffix,
      value = data[k];
    delete data[k];
    if (!suffix || suffix === "~coach") {
      const existing = Object.hasOwn(data, dest.id)
        ? dest.id
        : dest.id + "~coach";
      if (Object.hasOwn(data, existing)) {
        const other = data[existing];
        if (value === other) continue;
        // Keep the peak or affirmative action. Conflicts remain available
        // as a private text answer, excluded from the weekly ratings preset.
        const replace =
          dest.s === 2 ? +value > +other : dest.s === 3 && value === "Yes";
        earlier.push(
          (replace ? dest.label : source.label) +
            " — " +
            (replace ? other : value),
        );
        if (!replace) continue;
        delete data[existing];
      }
    }
    if (!Object.hasOwn(data, to)) data[to] = value;
    else if (value !== data[to])
      earlier.push(
        (subfield(k, [source])?.label || source.label) + " — " + value,
      );
  }
  const prior = dest.id + "~prior";
  if (earlier.length)
    data[prior] = [data[prior], ...earlier].filter(Boolean).join("\n\n");
}
function consolidateTargets(d) {
  for (const source of [...d.custom]) {
    const dest = canonicalField(source.s, source.label);
    if (!dest || dest.type !== source.type) continue;
    for (const c of d.cards)
      for (const { data } of [c, ...c.history])
        mergeAnswers(data, source, dest);
    if (!d.hidden.includes(source.id))
      d.hidden = d.hidden.filter((k) => k !== dest.id);
    d.hidden = d.hidden.filter((k) => k !== source.id);
    d.enabled = d.enabled.filter((k) => k !== source.id);
    d.custom = d.custom.filter((f) => f.id !== source.id);
  }
}
function validate(d) {
  if (
    ![1, 2, 4].includes(d.format) ||
    !Array.isArray(d.cards) ||
    !Array.isArray(d.custom) ||
    !Array.isArray(d.hidden) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(d.roll)
  )
    throw Error();
  const ids = new Set(fields.map((f) => f.id));
  for (let f of d.custom) {
    if (
      !/^c[\da-f-]{36}$/.test(f.id) ||
      ids.has(f.id) ||
      typeof f.label !== "string" ||
      !Object.hasOwn(types, f.type) ||
      !Number.isInteger(f.s) ||
      f.s < 1 ||
      f.s > 7 ||
      typeof f.group !== "string"
    )
      throw Error();
    ids.add(f.id);
  }
  const list = fields.concat(d.custom);
  if (d.format === 1)
    for (const f of d.custom) if (f.s === 1 && f.type === "1") f.type = "e";
  // Formats 1/2 used 0–5 for diary and prep urges. After unpacking
  // histories, migrate each snapshot once. Coach keys already use 1–10.
  const oldUrges = new Set();
  if (d.format < 4) {
    for (const f of fields) if (isUrgeScale(f)) oldUrges.add(f.id);
    for (const f of d.custom) {
      if (f.s !== 2 || f.type !== "0") continue;
      f.type = "e";
      oldUrges.add(f.id);
    }
  }
  function upgradeUrges(data) {
    if (!oldUrges.size) return;
    for (const key of Object.keys(data)) {
      if (oldUrges.has(key) && /^[0-5]$/.test(data[key]))
        data[key] = String(Number(data[key]) * 2);
    }
  }
  const cards = new Set();
  function valid(c) {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(c.date) ||
      isNaN(Date.parse(c.date)) ||
      typeof c.time !== "number" ||
      typeof c.done !== "boolean"
    )
      throw Error();
    if (typeof c.data[legacyAmount] === "string") {
      const previous = c.data[legacyAmount];
      if (previous.trim())
        c.data[substanceInfo] = [
          c.data[substanceInfo],
          "Earlier amount (unit unspecified): " + previous,
        ]
          .filter(Boolean)
          .join("\n");
      delete c.data[legacyAmount];
    }
    for (let [k, v] of Object.entries(c.data)) {
      if ((!ids.has(k) && !subfield(k, list)) || typeof v !== "string")
        throw Error();
      if (
        k.endsWith("~coach") &&
        (!/^(?:[1-9]|10)$/.test(v) ||
          (k === "f0~coach" && +v > 5) ||
          Object.hasOwn(c.data, k.split("~")[0]))
      )
        throw Error();
      if (
        d.format === 1 &&
        list.some((f) => f.id === k && f.s === 1 && f.type === "e")
      ) {
        c.data[k + "~old"] = v;
        delete c.data[k];
      }
    }
    upgradeUrges(c.data);
  }
  for (let c of d.cards) {
    if (!/^[\da-f-]{36}$/.test(c.id) || cards.has(c.id)) throw Error();
    cards.add(c.id);
    valid(c);
    c.history.forEach(valid);
  }
  checkSchedule(d, list);
  for (const data of Object.values(d.prep || {})) upgradeUrges(data);
  d.format = 4;
  d.enabled = Array.isArray(d.enabled) ? d.enabled : [];
  d.stars = Array.isArray(d.stars) ? d.stars.filter((k) => ids.has(k)) : [];
  consolidateTargets(d);
  return d;
}
// Keep each latest card intact. Store older versions as changes from the
// preceding snapshot, oldest first. Portable backups still use full snapshots.
const storedHistories = new WeakMap();
function packHistory(history) {
  const cache = storedHistories.get(history);
  if (cache && cache.latest === history[0] && cache.length === history.length)
    return cache.rows;
  let prior = {};
  const rows = [...history].reverse().map((v) => {
    const edits = [];
    for (const k of Object.keys(prior))
      if (!Object.hasOwn(v.data, k)) edits.push([k, null]);
    for (const [k, x] of Object.entries(v.data))
      if (x !== prior[k]) edits.push([k, x]);
    prior = v.data;
    return [v.date, v.time, v.done, edits];
  });
  storedHistories.set(history, {
    latest: history[0],
    length: history.length,
    rows,
  });
  return rows;
}
function localSnapshot() {
  return JSON.stringify({
    ...db,
    format: 5,
    cards: db.cards.map((c) => ({ ...c, history: packHistory(c.history) })),
  });
}
function unpackLocal(d) {
  if (![3, 5].includes(d.format)) return d;
  for (const c of d.cards) {
    const data = Object.create(null);
    c.history = c.history
      .map(([date, time, done, edits]) => {
        for (const [k, x] of edits) {
          if (x === null) delete data[k];
          else data[k] = x;
        }
        return { date, time, done, data: { ...data } };
      })
      .reverse();
  }
  d.format -= 1; // Compact 3/5 correspond to portable 2/4.
  return d;
}
function warning(msg) {
  $("#alert").hidden = !msg;
  $("#alert").textContent = msg;
}
try {
  baseline = read() || "";
  if (baseline) db = validate(unpackLocal(JSON.parse(baseline)));
} catch {
  broken = true;
  warning(
    "Could not read your diary. Writing is paused to protect existing data. Keep this window open and save a recovery copy in Settings.",
  );
}
function save() {
  try {
    if (broken || (!native && (read() || "") !== baseline)) throw Error();
    const raw = localSnapshot();
    if (native) {
      if (!native.write(raw)) throw Error();
    } else localStorage.setItem("stillwater.v1", raw);
    baseline = raw;
    dirty = false;
    warning("");
  } catch {
    dirty = true;
    warning(
      "Changes are NOT saved. Storage may be full or another window changed this diary. Keep this open and export a backup from Settings before reloading.",
    );
  }
  if ($("#status")) $("#status").textContent = statusText();
  return !dirty;
}
function statusText() {
  return dirty || broken
    ? "Unsaved"
    : card()?.time
      ? "✓ Saved on this device"
      : "Autosaves on this device";
}
const all = () => fields.concat(db.custom),
  field = (id) => all().find((f) => f.id === id) || subfield(id, all());
const day = (offset = 0) => {
  let d = new Date();
  d.setDate(
    d.getDate() + offset - (d.toTimeString().slice(0, 5) < db.roll ? 1 : 0),
  );
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const pretty = (date) =>
  new Date(date + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    weekday: "short",
  });
const sorted = () =>
  [...db.cards].sort((a, b) => b.date.localeCompare(a.date) || b.time - a.time);
const card = () => db.cards.find((c) => c.id === db.current);
const snap = (c) => ({
  date: c.date,
  time: c.time,
  done: c.done,
  data: { ...c.data },
});
function create(date = day()) {
  db.cards = db.cards.filter((c) => c.time);
  let c = { id: uid(), date, time: 0, data: {}, done: false, history: [] };
  db.cards.unshift(c);
  db.current = c.id;
  chosen = {};
}
if (!card() || ((!card().time || card().done) && card().date !== day())) {
  const recent = sorted().find((c) => c.date === day() && c.time && !c.done);
  if (recent) db.current = recent.id;
  else create();
}
function change(fn, record = true, reopen = true) {
  let c = card();
  if (c.time && record) {
    c.history.unshift(snap(c));
    c.history.length = Math.min(c.history.length, 40);
  }
  fn(c);
  c.time = Date.now();
  if (reopen) c.done = false;
  save();
  if ($("#state")) $("#state").textContent = c.done ? "Complete" : "Draft";
}
function pop(html) {
  article.innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  article.querySelectorAll("textarea").forEach(grow);
}
$("#close").onclick = () => modal.close();
function go(i) {
  tab = i;
  if (i === 4) {
    reportMonth = "";
    weeklyWindow = null;
    shareLimit = 7;
  }
  if (i === 5 && (!prepDate || !$("#prepDate"))) prepDate = "";
  if (i === 1) {
    historyMonth = "";
    historyLimit = 10;
    historyFilter = "all";
  }
  selected.clear();
  modal.close();
  render();
  scrollTo(0, 0);
}
function render() {
  careRequest = null;
  $("nav").innerHTML = tabs
    .map((t, i) =>
      btn(
        `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${icons[i]}"/></svg>` +
          t,
        "go",
        i,
        i === tab ? "active" : "",
      ),
    )
    .join("");
  main.innerHTML = [diary, historyPage, progress, library, share, prep][tab]();
  if (tab === 4) refreshSelection();
  if (tab === 2 && $(".bars")) $(".bars").scrollLeft = $(".bars").scrollWidth;
  main.querySelectorAll("textarea").forEach(grow);
}
function visible(f) {
  if (retired.has(f.label)) return false;
  if (f.s === 3 && Object.hasOwn(followUps, f.label)) return enabled(f);
  return (
    enabled(f) ||
    (f.s === 4 && db.stars?.includes(f.id) && !db.hidden.includes(f.id)) ||
    Object.keys(card().data).some((k) => k.split("~")[0] === f.id)
  );
}
function control(f) {
  let v = card().data[f.id] ?? "",
    key = f.id,
    t = f.type;
  if (key === substanceInfo)
    return `<label>What and how much? <small>Optional</small><textarea spellcheck="false" autocomplete="off" data-field="${key}" aria-label="Substance, amount and unit" placeholder="For example, 1 glass of wine or 2 × 12 oz beers">${esc(v)}</textarea></label>`;
  if (t === "t")
    return `<textarea spellcheck="false" autocomplete="off" data-field="${key}" aria-label="${esc(f.label)}" placeholder="Write here…">${esc(v)}</textarea>`;
  if (t === "n")
    return `<input data-field="${key}" aria-label="${esc(f.label)}" inputmode="decimal" value="${esc(v)}" placeholder="${f.label === "Hours of sleep" ? "Hours, e.g. 7.5" : f.label.endsWith("count") ? "Enter a count" : "Enter a number"}">`;
  if (t !== "y") return slider(f);
  const range = ["Yes", "No"];
  return `<div class="scale" role=group aria-label="${esc(f.label)}">${range.map((x) => btn(x, "rate", key, "", `aria-pressed="${v === x}"`)).join("")}</div>`;
}
function row(f) {
  if (f.id === substanceInfo)
    return "<div class=field>" + control(f) + "</div>";
  if (f.s === 5 && !["t", "n", "y"].includes(f.type))
    return "<div class=field>" + slider(f) + "</div>";
  return `<div class=field><b>${esc(f.label)}</b>${f.s === 5 && Object.hasOwn(careTips, f.label) ? "<p>" + careTips[f.label] + "</p>" : ""}${control(f)}${careImport(f)}</div>`;
}
function journalBody(fs) {
  const earlier = fs.filter((f) => pastOnly.has(f.id));
  const extra = fs.filter(
    (f) => !pastOnly.has(f.id) && f.id !== journalField.id,
  );
  if (Object.hasOwn(card().data, journalField.id + "~prior"))
    earlier.push(field(journalField.id + "~prior"));
  const writing = fs.includes(journalField)
    ? `<div class="journalSpace">
      <p class="journalIdea">What stood out? What changed your mood? What helped? Anything for your next session?</p>
      <textarea data-field="${journalField.id}" aria-label="Journal entry" spellcheck="false" autocomplete="off" placeholder="Write about your day…">\n${esc(card().data[journalField.id] ?? "")}</textarea></div>`
    : "";
  return (
    writing +
    (earlier.length
      ? "<details class=field><summary>Earlier responses on this card</summary><p>These answers stay separate so you can choose which ones to share.</p>" +
        earlier.map(row).join("") +
        "</details>"
      : "") +
    extra.map(row).join("")
  );
}
function groupBody(s) {
  const fs = all().filter((f) => f.s === s && visible(f));
  if (s === 6) return journalBody(fs);
  if (s === 1) return emotionBody(fs);
  if (s === 5)
    return (
      "<p>Notice anything that may have affected your mood or energy. Fill in only what was relevant today.</p>" +
      fs.map(row).join("")
    );
  if (s > 4) return fs.map(row).join("");
  if (s < 4)
    return (
      "<p>" +
      (s === 2
        ? "Rate an urge from 1 to 10, or choose No urge. Skipped items stay blank."
        : "Tap what happened to log it. You can edit or clear it anytime.") +
      "</p><div class=chips>" +
      fs
        .filter((f) => !Object.hasOwn(followUps, f.label))
        .map(chip)
        .join("") +
      "</div>"
    );
  const groups = [...new Set(fs.map((f) => f.group).filter(Boolean))];
  const savedSkills = all().filter(
    (f) => f.s === 4 && db.stars?.includes(f.id) && !db.hidden.includes(f.id),
  );
  if (savedSkills.length) groups.unshift("★ Saved");
  const g = groups.includes(chosen[4]) ? chosen[4] : groups[0];
  return (
    '<p>Tap a skill to read about it. Choose “I practiced this” to log it.</p><div class="wrap cats">' +
    groups
      .map((x) =>
        btn(esc(x), "group", "4|" + x, "", 'aria-pressed="' + (x === g) + '"'),
      )
      .join("") +
    "</div><div class=chips>" +
    (g === "★ Saved" ? savedSkills : fs.filter((f) => f.group === g))
      .map(
        (f) =>
          (f.group === "Mindfulness" &&
          ["Observe", "Nonjudgmentally"].includes(f.label)
            ? "<div class=tag>" +
              (f.label === "Observe" ? "What you do" : "How you do it") +
              "</div>"
            : "") + chip(f),
      )
      .join("") +
    "</div><div class=wrap>" +
    fs
      .filter((f) => !f.group)
      .map(chip)
      .join("") +
    "</div>"
  );
}
function count(s) {
  let n = all().filter(
    (f) =>
      f.s === s &&
      visible(f) &&
      !Object.hasOwn(followUps, f.label) &&
      hasEntry(f),
  ).length;
  return n ? n + " recorded" : "";
}
function diary() {
  let c = card();
  return `<div id=reminder>${reminder()}</div><div class=hero><div class=tag>Daily check-in &nbsp; / &nbsp; <span id=state>${c.done ? "Complete" : "Draft"}</span></div><h1>My diary card</h1>${btn(pretty(c.date) + " &nbsp;⌄", "date")}${c.coach ? "<small class=sourceApp>Imported from DBT Coach</small>" : ""}</div>
 <div class=row><small id=status>${statusText()}</small>${btn("＋ New card", "new", "", "flat")}</div>
 ${!db.cards.some((x) => x.time) && !db.introDone ? `<div class="firstUse"><p>Start with one feeling or a mood rating. Every question is optional.</p>${btn("How it works", "intro", "", "flat")}${btn("Got it", "dismissIntro", "", "flat")}</div>` : ""}
 <section class=panel>${slider(fields[0])}</section>
 ${sections.map((name, s) => (s && s !== 7 && (s <= 4 || all().some((f) => f.s === s && visible(f))) ? `<details data-section="${s}"><summary><span class=icon style="background:${["", "#fae8d4", "#eee7f7", "#e3eef7", "#ddefe5", "#fae8e4", "#edece3", "#e7eff4"][s]};color:#425e5c">${["", "☼", "≈", "↗", "✧", "♡", "✎", "◎"][s]}</span><span>${name} <small id="count${s}">${count(s)}</small><small>${subtitles[s]}</small></span></summary>${s <= 4 ? btn("Edit " + name.toLowerCase(), "targets", s, "soft edit") : ""}<div id="body${s}">${groupBody(s)}</div></details>` : "")).join("")}
 <div class="row wrap">${btn("Customize", "custom")}${btn("Versions (" + c.history.length + ")", "versions", c.id, "", "id=versions")}${btn(c.done ? "Reopen card" : "Finish card", "finish", "", "primary")}</div><p>Finishing keeps this card private. Editing it again returns it to drafts.</p>`;
}
function updateHeader() {
  $("#versions").textContent = "Versions (" + card().history.length + ")";
  $("button[data-act=finish]").textContent = "Finish card";
}
function update(id, v, record = true) {
  change((c) => {
    const parent = field(id);
    if (parent.s === 3 && parent.type === "y" && v !== "Yes")
      clearRelated(c, parent);
    if (v === "") delete c.data[id];
    else c.data[id] = v;
  }, record);
  const s = field(id).s;
  if ($("#saveNotice")) $("#saveNotice").textContent = statusText();
  if (s) $("#count" + s).textContent = count(s);

  $("#versions").textContent = "Versions (" + card().history.length + ")";
  $("button[data-act=finish]").textContent = "Finish card";
}
function summary(c, keys = Object.keys(c.data), list = all(), rescale = false) {
  return keys
    .map((key) => {
      const [k, value] = rescale
        ? diaryScale(key, c.data[key])
        : [key, c.data[key]];
      const f = list.find((x) => x.id === k) || subfield(k, list);
      return (
        sections[f.s] +
        " · " +
        f.label +
        " — " +
        value +
        (value === "Used"
          ? ""
          : { e: "/10", m: "/10", u: "/7", 1: "/5", 0: "/5" }[f.type] || "") +
        (rescale && key === "f0~coach" ? " (rescaled)" : "")
      );
    })
    .join("\n");
}
let historyFilter = "all",
  historyMonth = "",
  historyLimit = 10;
function monthSelect(id, cards, value) {
  const months = [...new Set(cards.map((c) => c.date.slice(0, 7)))];
  return `<select aria-label="Filter by month" id="${id}"><option value="">All months</option>${months.map((m) => `<option value="${m}" ${m === value ? "selected" : ""}>${new Date(m + "-01T12:00").toLocaleDateString("en-US", { month: "long", year: "numeric" })}</option>`).join("")}</select>`;
}
function historyPage() {
  const cards = sorted().filter((c) => c.time);
  const subset = cards.filter(
    (c) =>
      c.date.startsWith(historyMonth) &&
      (historyFilter === "all" ||
        (historyFilter === "draft" ? !c.done : c.done)),
  );
  const drafts = cards.filter((c) => !c.done).length;
  return `<div class=row><h1>Card history</h1>${btn("＋ New card", "new", "", "soft")}</div>
 ${
   cards.length
     ? `<div class=wrap>${[
         ["all", "All"],
         ["draft", "Drafts · " + drafts],
         ["complete", "Completed"],
       ]
         .map(([key, title]) =>
           btn(
             title,
             "historyFilter",
             key,
             "",
             `aria-pressed="${historyFilter === key}"`,
           ),
         )
         .join(
           "",
         )}</div>${monthSelect("historyMonth", cards, historyMonth)}<p>${subset.length} ${subset.length === 1 ? "card" : "cards"} · Newest first</p>`
     : ""
 }
 <section class="panel timeline">${
   subset
     .slice(0, historyLimit)
     .map(
       (c) =>
         `<div class=record>${btn(`<strong>${pretty(c.date)}</strong><small>${c.done ? "Complete" : "Draft"}${c.coach ? " · DBT Coach" : ""} · ${Object.keys(c.data).length === 0 ? "Empty" : new Date(c.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</small>`, "open", c.id, "openRecord")} ${c.history.length ? btn("Versions · " + c.history.length, "versions", c.id, "flat") : ""}</div>`,
     )
     .join("") ||
   (cards.length
     ? "<p>No matching cards. Try a different month or filter.</p>"
     : "<h2>Your first card starts in Diary</h2><p>Come back here to resume a draft, edit a finished card or recover an earlier version.</p>" +
       btn("Go to diary", "go", 0, "soft"))
 }</section>
 ${subset.length > historyLimit ? btn("Show 10 more", "moreHistory", "", "soft") : ""}`;
}
function versions(c) {
  pop(
    "<h2>Version history</h2><p>Up to 40 earlier versions per card. Restoring keeps the current version in this list.</p>" +
      (!c.history.length ? "<p>No earlier versions yet.</p>" : "") +
      c.history
        .map(
          (v, i) =>
            `<details><summary>${pretty(v.date)} · ${new Date(v.time).toLocaleString()}</summary><pre>${esc(summary(v))}</pre>${btn("Restore as draft", "restore", c.id + "|" + i)}</details>`,
        )
        .join(""),
  );
}
function library() {
  return `<h1>Skills library</h1><p>Search by a skill name or a word like “anger”. Save the skills you’re practicing to find them again.</p><input type=search id=find placeholder="Find a skill or phrase" aria-label="Search skills">
 <div class=wrap>${btn("All skills", "shelf", "all", "", "aria-pressed=true")}${btn("★ Saved", "shelf", "saved", "", "aria-pressed=false")}</div><p id=noSkills hidden></p>
 ${Object.entries(guides)
   .map(
     ([g, list]) =>
       `<section class=panel><h2>${g}</h2>${Object.entries(list)
         .map(([l, t]) => {
           const f = fields.find((f) => f.group === g && f.label === l),
             star = db.stars?.includes(f.id);
           return `<details class=field data-guide="${f.id}"><summary>${star ? "★ " : ""}${esc(l)}${Object.hasOwn(how, l) ? " · " + how[l] : ""}</summary><p>${esc(t)}</p>${btn(star ? "★ Saved" : "☆ Save skill", "star", f.id, "soft", `aria-pressed="${!!star}"`)}</details>`;
         })
         .join("")}</section>`,
   )
   .join("")}`;
}
function searchLibrary() {
  const query = $("#find").value.trim().toLowerCase();
  const onlySaved =
    $('[data-id="saved"]').getAttribute("aria-pressed") === "true";
  let count = 0;
  for (let d of main.querySelectorAll("[data-guide]")) {
    let f = field(d.dataset.guide);
    d.hidden =
      (onlySaved && !db.stars?.includes(f.id)) ||
      !(
        f.group +
        " " +
        d.querySelector("summary").textContent +
        " " +
        d.querySelector("p").textContent
      )
        .toLowerCase()
        .includes(query);
    if (!d.hidden) count++;
  }
  for (let s of main.querySelectorAll("section"))
    s.hidden = !s.querySelector("details:not([hidden])");
  $("#noSkills").hidden = !!count;
  $("#noSkills").textContent =
    onlySaved && !db.stars?.length
      ? "Open a guide under All skills and tap ☆ Save skill to keep it here."
      : "No matching skills. Try a shorter search.";
}
let week = 0;
function progressCard(c) {
  if (!Object.keys(c.data).some((k) => k.endsWith("~coach"))) return c;
  const data = Object.fromEntries(
    Object.entries(c.data).map(([key, value]) => diaryScale(key, value)),
  );
  return { ...c, data, rescaled: true };
}
function measurements(c, f) {
  if (f.s !== 1 || f.type !== "e")
    return Object.hasOwn(c.data, f.id) ? [c.data[f.id]] : [];
  return Object.keys(c.data)
    .filter((k) => k === f.id || (k.startsWith(f.id + "~") && k.endsWith("~0")))
    .map((k) => c.data[k]);
}
function tracked() {
  const old = [
    ...new Set(
      db.cards.flatMap((c) =>
        Object.keys(c.data).filter((k) => k.endsWith("~old")),
      ),
    ),
  ];
  return all().concat(old.map(field));
}
function weekGrid(completed) {
  const dates = Array.from({ length: 7 }, (_, i) => day(i - 6 - week * 7));
  const cards = completed.filter((c) => dates.includes(c.date));
  const rows = tracked().filter(
    (f) => f.type !== "t" && cards.some((c) => measurements(c, f).length),
  );
  return `<section class=panel><div class=row><h2>Week at a glance</h2><div>${btn("‹", "week", 1, "", 'aria-label="Earlier week"')} ${btn("›", "week", -1, "", 'aria-label="Later week" ' + (week ? "" : "disabled"))}</div></div><p>${pretty(dates[0])} – ${pretty(dates[6])}</p><p>${new Set(cards.map((c) => c.date)).size} of 7 days recorded · ${cards.length} completed cards</p>${
    rows.length
      ? `<div style="overflow:auto"><table><thead><tr><th>Measure</th>${dates.map((d) => "<th>" + d.slice(5) + "</th>").join("")}</tr></thead><tbody>${rows
          .map(
            (f) =>
              "<tr><th><small>" +
              sections[f.s] +
              "</small><br>" +
              esc(f.label) +
              "</th>" +
              dates
                .map(
                  (d) =>
                    "<td>" +
                    (cards
                      .filter((c) => c.date === d)
                      .flatMap((c) => measurements(c, f))
                      .map(esc)
                      .join(", ") || "–") +
                    "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("")}</tbody></table></div>`
      : "No completed ratings this week."
  }</section>`;
}
let rankSection = 1,
  periodStart = "",
  periodEnd = "";
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const avg = (values) => (values.length ? mean(values).toFixed(1) : "—");
const stat = (label, value, detail = "") =>
  `<div class=stat><small>${esc(label)}</small><b>${esc(value)}</b><small>${esc(detail)}</small></div>`;
function inPeriod(c) {
  return (
    c.done &&
    (days === -1
      ? c.date >= periodStart && c.date <= periodEnd
      : !days || (c.date >= day(1 - days) && c.date <= day()))
  );
}
function summaryStats(cards, span, end = day()) {
  const numeric = (f) =>
    cards
      .flatMap((c) => measurements(c, f))
      .filter((v) => Number.isFinite(Number(v)))
      .map(Number);
  const moods = numeric(fields[0]),
    sleep = numeric(fields.find((x) => x.label === "Hours of sleep"));
  const logged = new Set(cards.map((c) => c.date)).size;
  const skillFields = all().filter((f) => f.s === 4 && f.type === "1");
  const skills = cards.flatMap((c) =>
    skillFields
      .filter((f) => c.data[f.id] === "Used" || Number(c.data[f.id]) > 0)
      .map((f) => f.id),
  );
  const urges = all()
    .filter((f) => f.s === 2 && f.type === "e")
    .flatMap(numeric);
  const older = [];
  if (span > 0) {
    const start = offsetDate(end, 1 - span),
      previous = offsetDate(start, -span);
    for (const c of db.cards) {
      if (!c.done || c.date < previous || c.date >= start) continue;
      const mood = progressCard(c).data.f0;
      if (mood !== undefined) older.push(Number(mood));
    }
  }
  let difference =
    moods.length && older.length
      ? (mean(moods) - mean(older)).toFixed(1)
      : null;
  const daysWith = (s) =>
    new Set(
      cards
        .filter((c) =>
          all().some(
            (f) =>
              f.s === s &&
              ((s === 3 && c.data[f.id] === "Yes") ||
                (s === 2 && Number(c.data[f.id]) > 0)),
          ),
        )
        .map((c) => c.date),
    ).size;
  return `<div class=stats>${stat("Average mood", avg(moods), difference !== null ? (difference > 0 ? "+" : "") + difference + " vs previous " + span + " days" : moods.length + " ratings · 0–10")}${stat("Days logged", logged, cards.length + " cards")}${stat("Skill uses", skills.length || "—", new Set(skills).size + " different skills")}${stat("Average sleep", avg(sleep), sleep.length + " nights · hours")}${stat("Days with urges", urges.length ? daysWith(2) : "—", urges.length ? "Peak " + Math.max(...urges) + "/10" : "No ratings")}${stat("Behavior days", cards.some((c) => Object.keys(c.data).some((k) => field(k).s === 3 && field(k).type === "y")) ? daysWith(3) : "—", "Any yes answer")}</div>`;
}
function rankings(cards) {
  let rows = tracked()
    .filter((f) => !f.id.endsWith("~old"))
    .filter(
      (f) =>
        f.s === rankSection &&
        !retired.has(f.label) &&
        !["u", "t", "n"].includes(f.type),
    )
    .map((f) => {
      let values = cards
          .flatMap((c) => measurements(c, f))
          .filter((v) => v !== "No" && v !== "0"),
        numbers = values.filter((x) => !isNaN(Number(x))).map(Number);
      return { f, n: values.length, mean: avg(numbers) };
    })
    .filter((r) => r.n)
    .sort((a, b) => b.n - a.n);
  return `<section class=panel><h2>What came up most?</h2><div class=wrap>${[1, 2, 3, 4].map((i) => btn(sections[i], "rank", i, "", `aria-pressed="${i === rankSection}"`)).join("")}</div>
 <p>${["", "Times rated · average intensity", "Times above zero · average intensity when present", "Cards marked yes", "Times practiced · average helpfulness when rated"][rankSection]}</p>
 ${rows.map(({ f, n, mean }) => `<button class=rank data-act=inspect data-id="${f.id}"><div class=row><span>${esc(f.label)}</span><b>${n} × ${mean !== "—" ? " · avg " + mean : ""}</b></div><i style="width:${(100 * n) / rows[0].n}%"></i></button>`).join("") || "<p>No matching entries in this period.</p>"}</section>`;
}
function moodBySleep(cards) {
  let matched = cards.filter(
    (c) =>
      c.data.f0 !== undefined &&
      Number.isFinite(
        Number(c.data[fields.find((f) => f.label === "Hours of sleep").id]),
      ),
  );
  let sleep = fields.find((f) => f.label === "Hours of sleep").id;
  const groups = [
    ["Under 6 hours", (x) => x < 6],
    ["6 to under 8", (x) => x >= 6 && x < 8],
    ["8 hours or more", (x) => x >= 8],
  ];
  return (
    "<section class=panel><h2>Sleep and mood</h2><p>Average mood on cards with both ratings. These patterns can’t tell you what caused a change.</p>" +
    groups
      .map(([label, test]) => {
        const values = matched
          .filter((c) => test(+c.data[sleep]))
          .map((c) => +c.data.f0);
        return (
          '<div class="field row"><b>' +
          label +
          "</b><span>" +
          avg(values) +
          " <small> · " +
          values.length +
          " cards</small></span></div>"
        );
      })
      .join("") +
    "</section>"
  );
}
function dayPatterns(cards) {
  const groups = weekdays.map((d, i) =>
    cards
      .filter((c) => weekday(c.date) === i && c.data.f0 !== undefined)
      .map((c) => Number(c.data.f0)),
  );
  return `<section class=panel><h2>Mood by weekday</h2><p>Average mood and number of ratings</p><div class=weekdays>${groups.map((values, i) => `<div><small>${weekdays[i].slice(0, 3)}</small><b>${avg(values)}</b><i style="height:${values.length ? Math.max(2, Number(avg(values)) * 9) : 0}px"></i><small>${values.length}</small></div>`).join("")}</div></section>`;
}
function metricStats(vals) {
  const nums = vals.filter(Number.isFinite);
  return nums.length
    ? '<div class="stats triple">' +
        stat("Average", avg(nums)) +
        stat("Low", Math.min(...nums)) +
        stat("High", Math.max(...nums)) +
        "</div>"
    : "";
}

function progress() {
  const completed = sorted()
    .filter((c) => c.done)
    .map(progressCard);
  const cards = completed.filter(inPeriod);
  if (!completed.length)
    return `<h1>Progress</h1><section class=panel><h2>Your first week</h2><p>Finish a card to see your mood, feelings and skill practice here. You can skip any question and edit your card later.</p>${btn("Return to my card", "go", 0, "soft")}</section><p>Only completed cards count. Missing ratings stay blank, including days you skip.</p>`;
  let fs = tracked().filter(
      (f) =>
        f.type !== "t" &&
        !retired.has(f.label) &&
        (enabled(f) || completed.some((c) => c.data[f.id] !== undefined)),
    ),
    f = field(metric);
  let list = cards
    .slice()
    .reverse()
    .flatMap((c) =>
      measurements(c, f).map((value) => ({
        date: c.date,
        data: { [metric]: value },
      })),
    );
  let vals = list.map((c) =>
    f.type === "y" ? Number(c.data[metric] === "Yes") : Number(c.data[metric]),
  );
  let max =
    { e: 10, m: 10, 0: 5, 1: 5, y: 1, u: 7 }[f.type] ||
    Math.max(1, ...vals.filter(Number.isFinite));
  return `<h1>Progress</h1><p>Completed cards only. Missing answers are skipped.</p><div class=wrap>${[7, 30, 90, 0, -1].map((n) => btn(n === -1 ? "Dates" : n ? n + " days" : "All time", "days", n, "", `aria-pressed="${days === n}"`)).join("")}</div>
${days === -1 ? `<div class=row><label>From <input type=date id=periodStart value="${periodStart}" max="${periodEnd}"></label><label>To <input type=date id=periodEnd value="${periodEnd}" min="${periodStart}"></label></div>` : ""}
${completed.some((c) => c.rescaled) ? "<details><summary>How imported ratings are counted</summary><p>Progress and reports use one scale per measure. Coach mood scores of 1, 2, 3, 4 and 5 become 0, 2.5, 5, 7.5 and 10. Coach urges already use 1–10. Earlier diary ratings from 0–5 are doubled. A recorded zero means no urge.</p></details>" : ""}
${cards.length ? summaryStats(cards, days) + rankings(cards) : "<section class=panel><h2>No completed cards in this period</h2><p>Try a longer range or choose your own dates.</p></section>"}
<section class=panel id=trends><h2>Trends</h2><label>What to track<select id=metric>${sections
    .map(
      (s, i) =>
        `<optgroup label="${s}">${fs
          .filter((f) => f.s === i)
          .map(
            (f) =>
              `<option value="${f.id}" ${metric === f.id ? "selected" : ""}>${esc(f.label)}</option>`,
          )
          .join("")}</optgroup>`,
    )
    .join(
      "",
    )} </select></label>${metricStats(vals)}<p>Each bar is a rating. “Used” means practice without a score.</p>
 <h2>${esc(f.label)}</h2><p>${list.length} entries · ${types[f.type]}</p>${list.length ? `<div class=bars>${list.map((c, i) => `<div>${esc(c.data[metric])}<i style="height:${Math.max(2, (160 * (vals[i] || 0)) / max)}px"></i><small>${c.date.slice(5)}</small><small>${c.date.slice(0, 4)}</small></div>`).join("")}</div>` : "<p>No completed entries for this selection yet.</p>"}</section>${dayPatterns(cards)}${moodBySleep(cards)}${weekGrid(completed)}`;
}
function report() {
  return sorted()
    .map((c) => {
      let keys = Object.keys(c.data).filter((k) =>
        selected.has(c.id + "|" + k),
      );
      return keys.length
        ? pretty(c.date) + "\n" + summary(c, keys, all(), true)
        : "";
    })
    .filter(Boolean)
    .join("\n\n");
}
let reportMonth = "",
  shareLimit = 7,
  weeklyWindow = null;
function inReportWeek(c) {
  return (
    weeklyWindow &&
    c.done &&
    c.date >= weeklyWindow.from &&
    c.date <= weeklyWindow.end
  );
}
// Batch controls use only the completed cards actually listed. Legacy
// check-ins and retired fields are still available for individual review.
function shareCategory(key) {
  const f = field(key);
  if (f.s === 7 || retired.has(f.label)) return "";
  if (f.type === "t" && f.s !== 6) return "notes";
  return String(f.s);
}
function batchControls(cards, single = false) {
  const groups = new Set(
    cards.flatMap((c) => Object.keys(c.data).map(shareCategory)),
  );
  groups.delete("");
  if (!groups.size && (single || !weeklyWindow)) return "";
  const option = (key, label) =>
    `<label><input type=checkbox data-batch="${key}">${label}</label>`;
  const scope =
    cards.length +
    (cards.length === 1 ? " completed card" : " completed cards");
  return `<div class="batch${single ? " single" : " panel"}">
    ${single ? "" : "<h2>Select by category</h2><p>" + scope + " shown below. Drafts and older check-ins are excluded from shortcuts.</p>"}
    <div class=row>${option("all", single ? "Select all on this card" : "Select all")}${!single && weeklyWindow ? btn("Uncheck all", "uncheckWeek", "", "flat") : ""}</div>
    <small>Select all includes sensitive answers, written details and journals.</small>
    <div class=batchGrid>${[...sections, "Written details"]
      .map((label, i) => {
        const key = i === sections.length ? "notes" : String(i);
        if (!single && weeklyWindow && key === "6") return "";
        return groups.has(key) ? option(key, esc(label)) : "";
      })
      .join("")}</div>
    ${
      !single && weeklyWindow
        ? `<div id=weekJournal>
      <label><input type=checkbox id=allJournal data-batch="6" aria-describedby=journalCount> Include all journal entries</label>
      <small id=journalCount></small>
      ${btn("Remove journal entries from report", "clearJournal", "", "flat", "id=clearJournal hidden")}
    </div>`
        : ""
    }
  </div>`;
}
function batchItems(toggle) {
  const scope = toggle.closest("[data-card]") || $("#reportRows");
  return [...scope.querySelectorAll("[data-category]")].filter(
    (el) =>
      el.dataset.category &&
      (toggle.dataset.batch === "all" ||
        el.dataset.category === toggle.dataset.batch),
  );
}
function setBatch(toggle, include) {
  for (const el of batchItems(toggle)) {
    if (include) selected.add(el.dataset.share);
    else selected.delete(el.dataset.share);
  }
  refreshSelection();
}
function reportRows() {
  const cards = sorted().filter(
    (c) =>
      Object.keys(c.data).length &&
      (weeklyWindow ? inReportWeek(c) : c.date.startsWith(reportMonth)),
  );
  const visible = weeklyWindow ? cards : cards.slice(0, shareLimit);
  return (
    batchControls(visible.filter((c) => c.done)) +
    visible
      .map(
        (c) =>
          `<details data-card="${c.id}"><summary><span>${pretty(c.date)}<small>${c.done ? "Complete" : "Draft"} · ${new Date(c.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} · <span class=picked></span></small></span></summary>${c.done ? batchControls([c], true) : ""}${Object.keys(
            c.data,
          )
            .map(
              (k) =>
                `<label><input type=checkbox data-share="${c.id}|${k}" data-category="${c.done ? shareCategory(k) : ""}"> ${esc(summary(c, [k], all(), true))}</label>`,
            )
            .join("")}</details>`,
      )
      .join("") +
    (weeklyWindow || cards.length <= shareLimit
      ? ""
      : btn("More cards", "moreShare", "", "soft"))
  );
}
function showReportRows() {
  $("#reportRows").innerHTML = reportRows();
  $("#shareMonth").hidden = !!weeklyWindow;
  refreshSelection();
}
function weekly() {
  const end = $("#weekEnd").value;
  if (!end || end.length !== 10) return;
  const from = offsetDate(end, -6);
  weeklyWindow = { from, end };
  selected.clear();
  for (const c of db.cards) {
    if (!inReportWeek(c)) continue;
    for (const k of Object.keys(c.data)) {
      const f = field(k);
      if (f.s !== 7 && f.type !== "t" && !retired.has(f.label))
        selected.add(c.id + "|" + k);
    }
  }
  $("#weekStatus").textContent =
    pretty(from) +
    " – " +
    pretty(end) +
    (selected.size
      ? " · Review or adjust below."
      : " · No completed ratings for this week.");
  showReportRows();
}
function refreshSelection() {
  for (const el of main.querySelectorAll("[data-share]"))
    el.checked = selected.has(el.dataset.share);
  for (const toggle of main.querySelectorAll("[data-batch]")) {
    const items = batchItems(toggle);
    const included = items.filter((el) => el.checked).length;
    toggle.disabled = !items.length;
    toggle.checked = items.length > 0 && included === items.length;
    toggle.indeterminate = included > 0 && included < items.length;
    if (toggle.id === "allJournal") {
      $("#clearJournal").hidden = !toggle.indeterminate;
      $("#journalCount").textContent = items.length
        ? included + " of " + items.length + " written answers included."
        : "No written journal entries on completed cards this week.";
    }
  }
  for (const node of main.querySelectorAll("details[data-card]"))
    node.querySelector(".picked").textContent =
      node.querySelectorAll("[data-share]:checked").length + " selected";
  const cardCount = new Set([...selected].map((k) => k.split("|")[0])).size;
  $("#total").textContent = selected.size
    ? selected.size +
      " selected across " +
      cardCount +
      (cardCount === 1 ? " card" : " cards")
    : "Nothing selected";
  const outside =
    selected.size - main.querySelectorAll("[data-share]:checked").length;
  if (outside)
    $("#total").textContent += " · " + outside + " outside this list";
  $("#preview").textContent =
    report() || "Only items you choose will appear here.";
  for (const button of main.querySelectorAll("#report,[data-act=preview]"))
    button.disabled = !selected.size;
}
function share() {
  const cards = sorted().filter((c) => Object.keys(c.data).length);
  return `<h1>Therapist report</h1><p>Choose a week, a category or individual answers. Nothing is sent automatically.</p>
 <section class=panel><h2>Weekly review</h2><label>Week ending <input id=weekEnd type=date required value="${day()}"></label>
 <p>Select seven days of completed ratings and choices. This replaces your selection and leaves out written answers.</p>
 <div class=wrap>${btn("Select week", "weekly", "", "soft")}${btn("Clear all", "clear")}</div><p id=weekStatus role=status></p>
 </section>
 <div class="row selection"><b id=total>Nothing selected</b>${btn("Preview", "preview", "", "primary", "disabled")}</div>
 ${monthSelect("shareMonth", cards, reportMonth)}<div id=reportRows>${reportRows()}</div>
 <section id=reportPanel class=panel><h2>Review your report</h2><p>Review the selected answers before saving. A selected journal entry includes everything you wrote in that box. Prep stays private.</p>
 ${btn("Preview & save PDF", "preview", "", "primary", "disabled")}
 <h3>Plain text version</h3><pre id=preview>Only items you choose will appear here.</pre><p>Anyone with a saved copy can read it.</p>${btn("Save text file", "report", "", "soft", "disabled id=report")}</section>`;
}
// The name preference is local to this installation, outside cards and backups.
function readReportName() {
  try {
    return (
      (native ? native.reportName() : localStorage.getItem("dbt.reportName")) ||
      ""
    );
  } catch {
    return "";
  }
}
function storeReportName(name) {
  try {
    if (native) return native.saveReportName(name);
    if (name) localStorage.setItem("dbt.reportName", name);
    else localStorage.removeItem("dbt.reportName");
    return true;
  } catch {
    return false;
  }
}
function showReview() {
  const snapshot = reportSnapshot();
  let saved = readReportName();
  const review = selectedReport(saved, snapshot);
  if (!review) return;
  modal.classList.add("reportPreview");
  pop(`<div class=reviewBar><button id=printReview class=primary>Print / Save PDF</button><small>Choose “Save as PDF” as the destination. Anyone with the file can read it.</small></div>
  <div class=reviewIdentity>
    <label for=reportName>Name on report and filename <small>Optional</small></label>
    <input type=text id=reportName autocomplete=off spellcheck=false maxlength=100 placeholder="Name or initials" aria-describedby=nameHint>
    <div class=nameButtons><button id=rememberName class=soft>Use for future reports</button><button id=forgetName class=flat>Forget saved name</button></div>
    <small id=nameHint role=status></small>
  </div>
  <div id=reviewPaper></div><div class=reviewEnd><h3>For a browser</h3><p>Save this same report as a web page that opens offline.</p><button id=webReview class=soft>Save HTML file</button></div>`);
  const root = $("#reviewPaper").attachShadow({ mode: "open" });
  root.innerHTML = review.content;
  const input = $("#reportName"),
    hint = $("#nameHint");
  input.value = saved;
  function syncName() {
    const name = input.value.trim();
    for (const el of root.querySelectorAll(".reportName"))
      el.textContent = name;
    $("#rememberName").hidden = !name || name === saved;
    $("#forgetName").hidden = !saved;
    hint.textContent = saved
      ? name === saved
        ? "Saved on this device. Clear the field to omit it this time."
        : "Only this report changes. Your saved name stays on this device."
      : "Leave blank to omit your name. Saving is optional and only on this device.";
  }
  function remember(name) {
    if (!storeReportName(name)) {
      hint.textContent =
        "Couldn’t change the saved name. Check the preview before exporting.";
      return;
    }
    saved = name;
    input.value = name;
    syncName();
    if (!name)
      hint.textContent = "Saved name removed. This report has no name.";
  }
  input.oninput = syncName;
  $("#rememberName").onclick = () => remember(input.value.trim());
  $("#forgetName").onclick = () => remember("");
  syncName();
  // Keep the reviewed answers fixed, even when the local date changes during preview.
  function forExport() {
    const output = selectedReport(input.value.trim(), snapshot);
    root.innerHTML = output.content;
    return output;
  }
  $("#webReview").onclick = () => {
    const { name, html } = forExport();
    download(name + ".html", html);
  };
  $("#printReview").onclick = () => {
    const { name, html } = forExport();
    if (native) return native.printReport(html, name + ".pdf");
    const viewer = window.open("", "_blank");
    if (!viewer) {
      $("#printReview").nextElementSibling.textContent =
        "Pop-up blocked. Allow pop-ups or save the HTML below and print it in your browser.";
      return;
    }
    viewer.opener = null;
    viewer.document.write(html);
    viewer.document.close();
    viewer.focus();
    viewer.print();
  };
}
function custom() {
  pop(
    "<h2>Customize my card</h2><p>Uncheck to hide a field. Existing answers stay visible on their cards.</p>" +
      btn("＋ Add field", "add", "", "soft") +
      sections
        .slice(1)
        .map(
          (s, i) =>
            `<details><summary>${s}</summary>${all()
              .filter(
                (f) =>
                  f.s === i + 1 &&
                  !pastOnly.has(f.id) &&
                  !retired.has(f.label) &&
                  !(f.s === 3 && Object.hasOwn(followUps, f.label)),
              )
              .map(
                (f) =>
                  `<label><input type=checkbox data-show="${f.id}" ${enabled(f) ? "checked" : ""}> ${esc(f.label)} · <small>${types[f.type]}</small></label>`,
              )
              .join("")}</details>`,
        )
        .join(""),
  );
}
function settings() {
  pop(`<h2>Settings</h2><label>Appearance<select id=appearance>${["system", "light", "dark"].map((x) => `<option value="${x}" ${db.theme === x ? "selected" : ""}>${x === "system" ? "Follow device" : x === "dark" ? "Dark" : "Light"}</option>`).join("")}</select></label><div class=wrap>${btn("Customize my card", "custom", "", "soft")}${updateSettingsButton()}</div><label>New day starts at <input type=time id=roll value="${db.roll}"></label><p>Before this time, new cards default to yesterday. Open cards never roll over.</p><h2>Local storage</h2><p>Records stay on this device without app-level encryption. Anyone with access to this profile may see them. Clearing storage, uninstalling or changing browser or file location can lose access. Back up regularly.</p>
 <p>Encrypted backups include card versions and diary settings. Saved report names stay on this device. Keep the password safe. Lost passwords cannot be reset. Choose a local folder to avoid cloud sync.</p>
 <label>Backup password <input type=password autocomplete=off id=pwd placeholder="12+ characters"></label><div class=wrap>${btn("Save backup", "backup", "", "primary")}${btn("Open backup", "import")}</div><input type=file hidden id=file><p role=status id=notice></p>
 <details><summary>Moving from DBT Coach</summary><p>Look for Export in your diary or reports. Keep the original PDF private. Copy each day into a new card, then change its date. Use Open backup for encrypted DBT Diary migration files. Review each date before importing. Cards keep original scores. Progress and reports convert mood to 0–10. Urges already use 1–10.</p></details>${btn("How the diary works", "intro", "", "flat")}`);
}
function download(name, txt) {
  if (native) {
    native.exportFile(name, txt);
    return;
  }
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([txt], {
      type: name.endsWith(".html") ? "text/html" : "text/plain",
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const encode = new TextEncoder(),
  decode = new TextDecoder();
function b64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
const bytes = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
async function backup(file) {
  const msg = $("#notice"),
    password = $("#pwd").value;
  if (password.length < 12) {
    msg.textContent = "Use at least 12 characters.";
    return;
  }
  msg.textContent = "Working…";
  try {
    const d = file ? JSON.parse(await file.text()) : null;
    const salt = d ? bytes(d.salt) : crypto.getRandomValues(new Uint8Array(16)),
      iv = d ? bytes(d.iv) : crypto.getRandomValues(new Uint8Array(12));
    const material = await crypto.subtle.importKey(
      "raw",
      encode.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
    const alg = { name: "AES-GCM", iv };
    if (d) {
      restoring = validate(
        JSON.parse(
          decode.decode(await crypto.subtle.decrypt(alg, key, bytes(d.data))),
        ),
      );
      if (restoring.coachBatch === 1) {
        previewCoach();
        return;
      }
      pop(
        "<h2>Recover backup?</h2><p>Add " +
          restoring.cards.filter((c) => c.time).length +
          " cards as separate copies. Your existing cards will stay. On an empty diary, restore settings too.</p>" +
          btn("Add copies", "merge", "", "primary"),
      );
    } else {
      let data = await crypto.subtle.encrypt(
        alg,
        key,
        encode.encode(broken && baseline ? baseline : JSON.stringify(db)),
      );
      download(
        "DBT-Diary-" + day() + ".bak",
        JSON.stringify({
          salt: b64(salt),
          iv: b64(iv),
          data: b64(new Uint8Array(data)),
        }),
      );
      msg.textContent = "Check the saved file before clearing any data.";
    }
  } catch {
    msg.textContent =
      "Could not process backup. Check the password, file and browser support.";
  }
}
// Only an explicitly selected, unchanged draft can be replaced. A regular
// backup always uses the existing additive restore flow.
function migrationDraft() {
  const match = restoring?.draft;
  return (
    match &&
    db.cards.find(
      (c) =>
        c.id === match.id &&
        !c.done &&
        c.time === match.time &&
        c.history.length === match.versions,
    )
  );
}
function previewCoach() {
  const cards = restoring.cards;
  if (
    !cards.length ||
    cards.some(
      (c) =>
        !c.done ||
        !c.time ||
        typeof c.coach !== "string" ||
        !c.coach ||
        !Object.keys(c.data).length,
    ) ||
    new Set(cards.map((c) => c.coach)).size !== cards.length ||
    cards.some((c) => db.cards.some((p) => p.coach === c.coach))
  ) {
    pop(
      "<h2>Import stopped</h2><p>These entries are incomplete or already in your diary. No changes made.</p>",
    );
    return;
  }
  const draft = migrationDraft();
  pop(`<h2>Import from DBT Coach</h2><p>${cards.length} completed cards. Your settings and appointments stay in place. Cards keep original scores. Progress and reports convert mood to 0–10. Urges already use 1–10.</p>
   ${cards.map((c) => `<details><summary>${pretty(c.date)} · ${Object.keys(c.data).length} answers</summary><pre>${esc(summary(c, Object.keys(c.data), fields.concat(restoring.custom)))}</pre></details>`).join("")}
   ${draft ? `<label><input id=replaceDraft type=checkbox> Remove the draft for ${pretty(draft.date)} and its ${draft.history.length} earlier versions during import.</label><small>Only do this if you have backed it up.</small>` : ""}
   <div class=wrap>${btn("Import cards", "mergeCoach", "", "primary")}${btn("Cancel", "cancelCare")}</div>`);
}
function mergeCoach() {
  if (restoring?.coachBatch !== 1 || broken || dirty) return;
  const replace = $("#replaceDraft")?.checked,
    draft = replace && migrationDraft();
  if (replace && !draft) {
    pop("<p>The draft changed. Nothing was imported.</p>");
    return;
  }
  const extra = restoring.custom.filter((f) => !field(f.id));
  if (
    restoring.custom.some(
      (f) => field(f.id) && JSON.stringify(field(f.id)) !== JSON.stringify(f),
    )
  ) {
    pop("<p>Conflicting custom fields. Nothing imported.</p>");
    return;
  }
  const prior = db;
  db = {
    ...prior,
    custom: prior.custom.concat(extra),
    cards: prior.cards
      .filter((c) => c !== draft)
      .concat(restoring.cards.map((c) => ({ ...c, id: uid() }))),
  };
  if (!card()) create();
  if (!save()) {
    db = prior;
    dirty = false;
    pop(
      "<h2>Couldn’t save the import</h2><p>Check available space and reopen your diary before trying again.</p>",
    );
    return;
  }
  restoring = null;
  go(1);
}
function merge() {
  if (!restoring) return;
  if (
    !db.cards.some((c) => c.time) &&
    !appointments().length &&
    !Object.keys(db.prep || {}).length
  ) {
    db = restoring;
    prepDate = "";
    if (native?.remindersEnabled && native.remindersEnabled())
      native.setReminders("");
    if (!card()) create();
    theme();
  } else {
    for (let f of restoring.custom) {
      let old = field(f.id);
      if (old && JSON.stringify(old) !== JSON.stringify(f)) {
        pop("<p>Conflicting custom fields. No cards imported.</p>");
        return;
      }
    }
    db.custom.push(...restoring.custom.filter((f) => !field(f.id)));
    for (const [d, notes] of Object.entries(restoring.prep || {})) {
      const dest = ((db.prep ??= {})[d] ??= {});
      for (const [k, v] of Object.entries(notes)) {
        if (!dest[k] || dest[k] === v) dest[k] = v;
        else
          dest.topics =
            (dest.topics || "") +
            "\nImported · " +
            (field(k)?.label || k) +
            " — " +
            v;
      }
    }
    for (let c of restoring.cards.filter((c) => c.time))
      db.cards.push({ ...c, id: uid() });
  }
  restoring = null;
  save();
  go(1);
}
$("#settings").onclick = settings;
document.addEventListener("focusin", (e) => {
  if (e.target.dataset.field) e.target.dataset.start = "1";
});
document.addEventListener("input", (e) => {
  let el = e.target,
    k = el.dataset.field;
  grow(el);
  if (el.type === "range") showScore(el);
  if (el.dataset.prep) {
    savePrep(el);
    return;
  }

  if (k) {
    if (k === sleepField() && $("#sleepResult"))
      $("#sleepResult").textContent =
        "Uses the morning you woke up. Review the estimate in Dayglow.";
    if (k === moveField() && $("#moveResult"))
      $("#moveResult").textContent = "Choose workouts to add to your notes.";
    update(
      k,
      el.value,
      !!el.dataset.start ||
        el.value.length + 5 < (card().data[k]?.length || 0) ||
        Date.now() - card().time > 30000,
    );
    delete el.dataset.start;
  }
  if (el.closest(".prompt") && el.closest("[data-episode]")) {
    const details = el.closest("[data-episode]");
    details.querySelector("summary").textContent = Object.keys(
      card().data,
    ).some(
      (k) =>
        k.startsWith(details.dataset.episode) &&
        k !== details.dataset.episode + "0",
    )
      ? "Details ✓"
      : "Details · optional";
  }
  if (el.closest(".prompt"))
    for (const button of el
      .closest(".prompt")
      .querySelectorAll("[data-act=suggest]"))
      button.setAttribute(
        "aria-pressed",
        el.value.split(", ").includes(button.textContent),
      );
  if (el.id === "feelSearch") {
    const q = el.value.toLowerCase().trim();
    $("#familyHeading").textContent = q
      ? "Matching feelings"
      : (chosen[1] || "Your") + " feelings";
    $("#feelRows").innerHTML =
      all()
        .filter(
          (f) =>
            f.s === 1 &&
            visible(f) &&
            (q
              ? f.label.toLowerCase().includes(q)
              : chosen[1] === "Selected"
                ? hasEntry(f)
                : f.group === chosen[1]),
        )
        .map(chip)
        .join("") || "<p>No matches. Use Edit emotions to add your own.</p>";
  }
  if (el.id === "targetSearch")
    for (let l of article.querySelectorAll(".option"))
      l.hidden = !l.textContent.toLowerCase().includes(el.value.toLowerCase());
  if (el.id === "label") el.setCustomValidity("");
  if (el.id === "find") searchLibrary();
});
document.addEventListener("change", (e) => {
  let el = e.target,
    { show, share } = el.dataset;
  if (el.id === "prepDate" && el.value && el.value.length === 10) {
    prepDate = el.value;
    render();
  }
  if (el.id === "notify") {
    if (el.checked) {
      el.checked = false;
      pop(
        "<h2>Enable phone reminders?</h2><p>Android may show DBT Diary on your lock screen around 6 PM the evening before your appointments. Reminders contain no ratings or notes.</p><div class=wrap>" +
          btn("Keep off", "schedule") +
          btn("Enable reminders", "confirmNotify", "", "primary") +
          "</div>",
      );
    } else native.setReminders("");
  }
  if (el.id === "historyMonth") {
    historyMonth = el.value;
    historyLimit = 10;
    render();
  }
  if (el.dataset.batch) setBatch(el, el.checked);
  if (el.id === "shareMonth") {
    reportMonth = el.value;
    shareLimit = 7;
    showReportRows();
  }
  if (el.id === "weekEnd") {
    weeklyWindow = null;
    selected.clear();
    showReportRows();
    $("#weekStatus").textContent = "";
  }
  if (el.id === "autoUpdates") native.setAutoUpdates(el.checked);
  if (el.id === "appearance") {
    db.theme = el.value;
    theme();
    save();
  }
  if (el.id === "section") fieldDefaults();
  if (show) {
    if (field(show).optional) {
      db.enabled = (db.enabled || []).filter((k) => k !== show);
      if (el.checked) db.enabled.push(show);
    }
    db.hidden = db.hidden.filter((k) => k !== show);
    if (!el.checked) db.hidden.push(show);
    save();
    let s = field(show).s;
    if (s <= 4 && $("#body" + s)) $("#body" + s).innerHTML = groupBody(s);
    else render();
  }
  if (share) {
    if (el.checked) selected.add(share);
    else selected.delete(share);
    refreshSelection();
  }
  if (
    el.type === "date" &&
    el.value &&
    el.validity.valid &&
    (el.id === "periodStart" || el.id === "periodEnd")
  ) {
    if (el.id === "periodStart") periodStart = el.value;
    else periodEnd = el.value;
    render();
  }
  if (el.id === "metric") {
    metric = el.value;
    render();
    $("#trends").scrollIntoView();
  }
  if (el.id === "roll" && el.value) {
    db.roll = el.value;
    if (!card().time) card().date = day();
    save();
    render();
  }
  if (el.id === "file" && el.files[0]) {
    backup(el.files[0]);
    el.value = "";
  }
});
document.addEventListener("click", (e) => {
  let el = e.target.closest("[data-act]");
  if (!el) return;
  let { act, id } = el.dataset,
    c = card(),
    [a, b] = id.split("|");
  switch (act) {
    case "updates":
      openUpdates();
      break;
    case "backSettings":
      settings();
      break;
    case "ackUpdate":
      native.acknowledgeUpdate();
      updateStatusChanged();
      break;
    case "laterUpdate":
      native.dismissUpdate(id);
      updateStatusChanged();
      break;
    case "checkUpdate":
      native.checkUpdates();
      break;
    case "installUpdate":
      if (canInstallUpdate()) native.installUpdate(id);
      else updateStatusChanged();
      break;
    case "releasePage":
      native.openRelease();
      break;
    case "getSleep":
      beginCare(true);
      break;
    case "getExercise":
      beginCare(false);
      break;
    case "allowExercise":
      requestCare(false);
      break;
    case "healthSettings":
      native.healthSettings(id === "samsung");
      break;
    case "cancelCare":
      modal.close();
      break;
    case "intro":
      pop(
        "<h2>Your first diary card</h2><p>Tap the hollow circle to choose its starting value, or slide to a different score. A solid circle means you’ve answered. Clear removes the score.</p><h3>Make it yours</h3><p>Use Customize to match your program. Urges are things you felt pulled to do. Behaviors are what you did.</p><h3>Come back whenever you like</h3><p>Your draft saves while you write. Finish card adds it to Progress. You can edit it later in History.</p><h3>Before a session</h3><p>Use Prep to collect questions. Share starts empty. Your therapist only sees a report if you choose to send it yourself.</p>" +
          btn("Got it", "dismissIntro", "", "primary"),
      );
      break;
    case "dismissIntro":
      db.introDone = true;
      save();
      modal.close();
      $(".firstUse")?.remove();
      break;
    case "noUrge": {
      const input = el.closest(".meter").querySelector("input");
      if (input.dataset.prep) savePrep({ dataset: input.dataset, value: "0" });
      else update(id, "0");
      input.value = input.min;
      showScore(input, false, true);
      break;
    }
    case "clearScore": {
      const input = el.closest(".meter").querySelector("input");
      if (input.dataset.prep) savePrep({ dataset: input.dataset, value: "" });
      else update(id, "");
      if (id.endsWith("~coach")) {
        el.closest(".meter").outerHTML = slider(field(id.slice(0, -6)));
        break;
      }
      input.value = id === "f0" ? "5" : input.min;
      showScore(input, true);
      break;
    }
    case "confirmNotify":
      native.setReminders(scheduleDays());
      modal.close();
      break;
    case "schedule":
      schedule();
      break;
    case "addAppt": {
      let day = $("#apptDay").value,
        t = $("#apptTime").value.replace(":", ""),
        kind = $("#kind").value;
      if (!day || !/^([01]\d|2[0-3])[0-5]\d$/.test(t)) {
        $("#apptError").textContent =
          "Choose a weekday and enter four digits, such as 0930 or 1700.";
        break;
      }
      let time = t.slice(0, 2) + ":" + t.slice(2);
      if (
        !appointments().some(
          (a) => a.day === +day && a.time === time && a.kind === kind,
        )
      )
        (db.appointments ??= []).push({ day: +day, time, kind });
      saveSchedule();
      break;
    }
    case "removeAppt":
      db.appointments.splice(+id, 1);
      saveSchedule();
      break;
    case "prepReport":
      go(4);
      $("#weekEnd").value = id;
      reportMonth = "";
      $("#weekStatus").textContent =
        "Week ending " + pretty(id) + ". Tap Select week to include ratings.";
      break;
    case "pastPrep":
      prepDate = id;
      render();
      scrollTo(0, 0);
      break;
    case "movePrep":
      prepDate = +id ? offsetDate(prepDate, +id) : nextSession();
      render();
      break;
    case "go":
      go(+id);
      break;
    case "new":
      if (
        card().time &&
        !Object.keys(card().data).length &&
        !card().history.length &&
        !card().done &&
        card().date === day()
      ) {
        go(0);
        break;
      }
      create();
      change(() => {});
      go(0);
      break;
    case "open":
      db.current = id;
      chosen = {};
      save();
      go(0);
      break;
    case "date":
      pop(
        `<h2>Change card date</h2><p>All your answers move with this card. Other cards on the same date stay separate.</p><label>Card date <input type=date id=date value="${c.date}" required></label><div class=wrap>${btn("Yesterday", "pick", day(-1))}${btn("Today", "pick", day())}${btn("Apply date", "apply", "", "primary")}</div>`,
      );
      break;
    case "pick":
      $("#date").value = id;
      break;
    case "apply":
      if ($("#date").reportValidity() && $("#date").value.length === 10) {
        const moved = c.date !== $("#date").value;
        change((c) => (c.date = $("#date").value));
        if (moved && $("#sleepResult") && c.data[sleepField()])
          $("#sleepResult").textContent =
            "Your hours moved with the card. Check Dayglow again for the new date if needed.";
        if (moved && $("#moveResult") && c.data[moveField()])
          $("#moveResult").textContent =
            "Your movement notes moved with the card. Review workouts for the new date if needed.";
        modal.close();
        el = null;
        $("[data-act=date]").innerHTML = pretty(c.date) + " &nbsp;⌄";
        $("#versions").textContent = "Versions (" + c.history.length + ")";
        $("[data-act=finish]").textContent = "Finish card";
      }
      break;
    case "entry":
      entryEditor(field(id));
      break;
    case "doneItem":
      modal.close();
      break;
    case "practice":
      update(id, "Used");
      entryEditor(field(id));
      break;
    case "clearItem": {
      const f = field(id);
      if (!hasEntry(f)) {
        modal.close();
        break;
      }
      if (el.textContent === "Clear item") {
        el.textContent = "Clear rating and details?";
        break;
      }
      change((c) => {
        clearRelated(c, f);
        delete c.data[id];
      });
      updateHeader();
      modal.close();
      break;
    }
    case "rate": {
      el.closest(".field")
        ?.querySelector("[data-act=used]")
        ?.setAttribute("aria-pressed", "false");
      let v = el.getAttribute("aria-pressed") === "true" ? "" : el.textContent;
      update(id, v);
      for (let item of el.parentNode.children)
        item.setAttribute("aria-pressed", item.textContent === v);
      if (field(id).s === 3 && modal.open) {
        if (!v) modal.close();
        else entryEditor(field(id));
      }
      break;
    }
    case "suggest": {
      let input = el.closest(".prompt").querySelector("textarea");
      let list = input.value.split(", ").filter(Boolean),
        value = el.textContent;
      input.value = (
        list.includes(value)
          ? list.filter((x) => x !== value)
          : [...list, value]
      ).join(", ");
      input.dataset.start = "1";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      break;
    }
    case "episode": {
      const list = el.previousElementSibling;
      list.insertAdjacentHTML(
        "beforeend",
        detailPanel(field(id), list.children.length + 1),
      );
      list.lastElementChild.querySelector("details").open = true;
      list.lastElementChild.scrollIntoView({ block: "center" });
      break;
    }
    case "targets":
      pop(
        "<h2>Edit " +
          sections[+id].toLowerCase() +
          "</h2><p>Choose what to track. Existing answers stay on their cards.</p>" +
          optionsFor(+id),
      );
      break;
    case "group":
      chosen[a] = b;
      $("#body" + a).innerHTML = groupBody(+a);
      break;
    case "guide": {
      let f = field(id);
      pop(
        "<h2>" +
          esc(f.label) +
          "</h2><p>" +
          esc(guides[f.group][f.label]) +
          "</p>",
      );
      break;
    }
    case "versions":
      versions(db.cards.find((c) => c.id === id));
      break;
    case "restore": {
      db.current = a;
      let v = card().history[b];
      change((c) => {
        c.date = v.date;
        c.data = { ...v.data };
      });
      chosen = {};
      go(0);
      break;
    }
    case "finish":
      if (!c.done && !Object.keys(c.data).length) {
        pop(
          "<h2>Your card is still blank</h2><p>Record any one item to finish. You can also leave it as a draft and come back later.</p>",
        );
        break;
      }
      if (!c.done) {
        let bad = Object.keys(c.data).find(
          (k) =>
            field(k).type === "n" &&
            (!c.data[k].trim() || !Number.isFinite(Number(c.data[k]))),
        );
        if (bad) {
          pop(
            "<p>Enter a number for " +
              esc(field(bad).label) +
              " before finishing.</p>",
          );
          break;
        }
      }
      change((c) => (c.done = !c.done), true, false);
      go(0);
      break;
    case "week":
      week = Math.max(0, week + Number(id));
      render();
      break;
    case "rank":
      rankSection = +id;
      render();
      break;
    case "inspect":
      metric = id;
      render();
      $("#trends").scrollIntoView();
      break;
    case "days":
      if (+id === -1 && !periodStart) {
        periodStart = day(-29);
        periodEnd = day();
      }
      days = +id;
      render();
      break;
    case "custom":
      custom();
      break;
    case "add":
      pop(
        `<h2>Add field</h2><label>Name <input id=label maxlength=90 required></label><label>Section<select id=section>${sections
          .slice(1)
          .map((s, i) => `<option value="${i + 1}">${s}</option>`)
          .join(
            "",
          )}</select></label><label>Answer<select id=type>${Object.entries(
          types,
        )
          .map(
            ([k, v]) =>
              `<option value="${k}" ${k === "1" ? "selected" : ""}>${v}</option>`,
          )
          .join(
            "",
          )}</select></label><label id=familyLabel>Family<select id=family>${[...Object.keys(faces)].map((g) => `<option ${g === "My items" ? "selected" : ""}>${g}</option>`).join("")}</select></label>${btn("Add to card", "insert", id ? "local" : "", "primary")}`,
      );
      $("#section").value = id || "1";
      fieldDefaults();
      break;
    case "insert": {
      let s = +$("#section").value,
        label = $("#label").value.trim();
      const existing = canonicalField(s, label);
      if (existing) {
        $("#label").setCustomValidity(
          "Already on your list as “" +
            existing.label +
            "”. You can enable it in Customize.",
        );
        $("#label").reportValidity();
        break;
      }
      if (!label || all().some((f) => f.label === label && f.s === s)) {
        $("#label").setCustomValidity("Choose a unique name in this section.");
        $("#label").reportValidity();
        break;
      }
      db.custom.push({
        s,
        label,
        type: $("#type").value,
        id: "c" + uid(),
        group: s === 1 ? $("#family").value : s === 4 ? "My items" : "",
      });
      save();
      if (id === "local" && s <= 4 && $("#body" + s)) {
        if (s === 1 || s === 4) chosen[s] = db.custom.at(-1).group;
        $("#body" + s).innerHTML = groupBody(s);
        modal.close();
        $('[data-section="' + s + '"]').open = true;
      } else {
        render();
        custom();
      }
      break;
    }
    case "preview":
      showReview();
      break;
    case "uncheckWeek":
      selected.clear();
      refreshSelection();
      break;
    case "clearJournal":
      setBatch($("#allJournal"), false);
      break;
    case "weekly":
      if ($("#weekEnd").reportValidity()) weekly();
      break;
    case "clear":
      selected.clear();
      weeklyWindow = null;
      $("#weekStatus").textContent = "";
      showReportRows();
      break;
    case "moreShare":
      shareLimit += 7;
      showReportRows();
      break;
    case "historyFilter":
      historyFilter = id;
      historyLimit = 10;
      render();
      break;
    case "moreHistory":
      historyLimit += 10;
      render();
      break;
    case "shelf":
      for (let n of main.querySelectorAll("[data-act=shelf]"))
        n.setAttribute("aria-pressed", n === el);
      searchLibrary();
      break;
    case "star": {
      const f = field(id),
        stars = new Set(db.stars || []);
      stars.has(id) ? stars.delete(id) : stars.add(id);
      db.stars = [...stars];
      save();
      el.setAttribute("aria-pressed", stars.has(id));
      el.textContent = stars.has(id) ? "★ Saved" : "☆ Save skill";
      el.closest("details").querySelector("summary").textContent =
        (stars.has(id) ? "★ " : "") +
        f.label +
        (Object.hasOwn(how, f.label) ? " · " + how[f.label] : "");
      searchLibrary();
      break;
    }
    case "report":
      if (selected.size) download("DBT-Diary-report.txt", report());
      break;
    case "backup":
      backup();
      break;
    case "import":
      $("#file").click();
      break;
    case "mergeCoach":
      mergeCoach();
      break;
    case "merge":
      merge();
      break;
  }
});
function fieldDefaults() {
  const s = +$("#section").value;
  $("#type").value =
    { 1: "e", 2: "e", 3: "y", 4: "1", 6: "t", 7: "t" }[s] || "1";
  $("#type").disabled = s === 1 || s === 2;
  $("#familyLabel").hidden = s !== 1;
}
theme();
modal.onclose = () => {
  if (!modal.open) {
    careRequest = null;
    if (article.dataset.edit) {
      refreshItems(field(article.dataset.edit));
      delete article.dataset.edit;
    }
    modal.classList.remove("reportPreview");
    article.innerHTML = "";
    restoring = null;
  }
};
render();
updateStatusChanged();
if (location.hash === "#prep") go(5);
