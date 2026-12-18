"use strict";
// Only the Android bridge can fetch an update. It accepts no URL or diary data.
function readUpdate() {
  if (!native?.updateStatus) return null;
  try {
    return JSON.parse(native.updateStatus());
  } catch {
    return null;
  }
}
function canInstallUpdate() {
  return !broken && !dirty && modal.open && !!$("#appUpdates");
}
function updateSettingsButton(u = readUpdate()) {
  if (!u?.installed) return "";
  return btn(
    "App updates" +
      "<small>" +
      esc(u.available ? u.available + " available" : "Version " + u.installed) +
      "</small>",
    "updates",
    "",
    "soft",
    "id=updateSettings",
  );
}
function openUpdates() {
  const u = readUpdate();
  if (!u?.installed) return;
  pop(`<section id=appUpdates><div class=tag>DBT Diary · Android</div><h2>App updates</h2>
    <p>Installed version ${esc(u.installed)}</p>
    <div class=updateCard><div id=updateSummary role=status></div><div class=wrap id=updateActions></div></div>
    <label class=updateChoice><input type=checkbox id=autoUpdates ${u.automatic ? "checked" : ""}>Check automatically when I open the app</label>
    <p>GitHub sees your IP address and which app you’re checking. Update requests never include your entries, appointments or health data.</p>
    <p>Checks run once a day when enabled, with a retry after a failed check. You choose when to download and approve each install in Android.</p>
    <div class=wrap>${btn("View on GitHub", "releasePage", "", "flat")}${btn("Back to settings", "backSettings")}</div></section>`);
  updateStatusChanged();
}
function updateStatusChanged() {
  const u = readUpdate();
  if (!u?.installed) return;
  const hint = $("#updateHint");
  const next = u.available,
    show = next && u.dismissed !== next;
  if (hint) {
    hint.hidden = !(show || (!next && u.justUpdated));
    hint.innerHTML = show
      ? btn("Update to " + esc(next), "updates", "", "soft") +
        btn("Later", "laterUpdate", next, "flat")
      : !next && u.justUpdated
        ? "<span>Updated to " +
          esc(u.installed) +
          "</span>" +
          btn("Got it", "ackUpdate", "", "flat")
        : "";
  }
  if ($("#updateSettings"))
    $("#updateSettings").outerHTML = updateSettingsButton(u);
  if (!$("#appUpdates")) return;
  const messages = {
    downloading:
      u.progress >= 0 ? "Downloading… " + u.progress + "%" : "Downloading…",
    verifying: "Verifying the download and signature…",
    settings: "Allow installs from DBT Diary in Android, then return here.",
    permission: "To continue, allow installs from DBT Diary when Android asks.",
    preparing: "Opening the Android installer…",
    confirm: "Confirm the update in Android.",
    ready: "Downloaded. Ready to install.",
    invalid:
      "Verification failed. The file was removed. Check for updates again.",
    failed: "Download interrupted. Check your connection and try again.",
    storage: "Android needs more free space to install the update.",
    blocked:
      "Android blocked this installation. Check your device’s installation settings.",
    installFailed:
      "Android could not install the update. Your current version is still installed.",
  };
  const busy =
    u.checking ||
    ["downloading", "verifying", "settings", "preparing", "confirm"].includes(
      u.phase,
    );
  const title = u.checking
    ? "Checking for updates…"
    : next
      ? "Version " + next + " available"
      : u.failed
        ? "Couldn’t reach GitHub"
        : u.checked
          ? "You’re up to date"
          : "Check for a newer version";
  const note = u.checking
    ? ""
    : next && !u.downloadable
      ? "A verified download isn’t available. Check again later."
      : next && (dirty || broken)
        ? "Resolve the diary storage warning before updating."
        : u.failed && !u.phase
          ? "You can keep using the diary offline and check again later."
          : next
            ? messages[u.phase] ||
              (u.permission
                ? "Android will ask you to confirm installation."
                : "The first time, Android may ask you to allow installs from DBT Diary.")
            : "";
  const when = u.checked
    ? new Date(u.checked).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";
  $("#updateSummary").innerHTML =
    "<strong>" +
    esc(title) +
    "</strong>" +
    (note ? "<p>" + esc(note) + "</p>" : "") +
    (when ? "<small>Last checked " + esc(when) + "</small>" : "");
  const install =
    next && u.downloadable && canInstallUpdate() && u.phase !== "invalid";
  $("#updateActions").innerHTML = busy
    ? ""
    : (install
        ? btn(
            u.phase === "ready" ? "Install update" : "Update",
            "installUpdate",
            next,
            "primary",
          )
        : "") +
      btn(
        u.checked || u.failed ? "Check again" : "Check for updates",
        "checkUpdate",
        "",
        install ? "" : "primary",
      );
}
