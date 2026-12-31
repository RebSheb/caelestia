.pragma library

// Lookup candidates for the sender of a notification. Paths and URLs are skipped
// because they come from icons or attachments, not application identities.
function candidates(desktopEntry, desktopHint, appIcon, appName) {
    var names = [];

    function push(value) {
        var text = String(value ?? "").trim();
        if (text.length < 2 || text.includes("/") || text.startsWith("file:"))
            return;

        var variants = [text, text.replace(/\s+/g, "-"), text.replace(/\s+/g, "."), text.replace(/\s+/g, "")];
        for (var i = 0; i < variants.length; ++i) {
            var lowered = variants[i].toLowerCase();
            if (lowered.length >= 2 && !names.includes(lowered))
                names.push(lowered);
        }
    }

    push(desktopEntry);
    push(desktopHint);
    push(appIcon);
    push(appName);
    return names;
}

function entryMatches(entry, names, classNamesApp) {
    var identities = [entry.id, entry.startupClass ?? "", entry.name ?? ""];
    for (var i = 0; i < identities.length; ++i) {
        var identity = identities[i];
        if (!identity)
            continue;
        for (var j = 0; j < names.length; ++j) {
            if (classNamesApp(identity, [names[j]]))
                return true;
        }
    }
    return false;
}

function findEntry(names, heuristicLookup, applications, classNamesApp) {
    for (var i = 0; i < names.length; ++i) {
        var found = heuristicLookup(names[i]);
        if (found)
            return found;
    }
    for (var j = 0; j < applications.length; ++j) {
        var entry = applications[j];
        if (entry && entryMatches(entry, names, classNamesApp))
            return entry;
    }
    return null;
}

function matchingWindows(windows, names, entry, classNamesApp, pid) {
    var all = names.slice();
    if (entry)
        all.push(entry.id ?? "", entry.startupClass ?? "", entry.name ?? "");
    var senderPid = Number(pid) || 0;
    if (!windows || all.length === 0)
        return [];
    return windows.filter(function (w) {
        if (!w || !classNamesApp(w.class ?? "", all))
            return false;
        // A reused PID can belong to another app. Keep the PID only as a
        // narrower check once the window class or app id already matches.
        var windowPid = Number(w.pid) || 0;
        if (senderPid > 0 && windowPid > 0 && windowPid !== senderPid)
            return false;
        return true;
    });
}

// Electron's libnotify backend tags notifications with the sender PID.
// Chromium usually omits it, so a missing hint is normal.
function senderPid(hints) {
    if (!hints)
        return 0;
    var raw = hints["sender-pid"] ?? hints.sender_pid;
    var pid = Number(raw);
    return pid > 0 ? pid : 0;
}

function actionList(actions) {
    if (!actions)
        return [];
    return Array.from(actions);
}

// The default action is the body click, not a button. Chromium labels it
// "Activate", which would otherwise show up as a duplicate control.
function visibleActions(actions) {
    return actionList(actions).filter(function (a) {
        return a && a.identifier !== "default";
    });
}

function chooseWindow(windows, activeAddress) {
    if (!windows || windows.length === 0)
        return null;

    var active = String(activeAddress ?? "");
    return windows.find(function (w) {
        return !w.minimized && (w.focused || String(w.address ?? "") === active);
    }) ?? windows.find(function (w) {
        return !w.minimized;
    }) ?? windows[0];
}

var BLOCKED_APPS = ["notify-send", "screenshot", "color picker"];

function isBlockedSender(appName, desktopEntry) {
    var lower = String(appName ?? "").toLowerCase();
    if (lower.startsWith("caelestia") || BLOCKED_APPS.indexOf(lower) !== -1)
        return true;
    return String(desktopEntry ?? "").toLowerCase().startsWith("caelestia");
}

function isBlockedEntry(entry) {
    return !entry || String(entry.id ?? "").includes("caelestia-shell");
}

function isShellEntry(entry) {
    return !!entry && String(entry.id ?? "").includes("caelestia-shell");
}

function primaryAction(actions) {
    var list = actionList(actions);
    return list.find(function (a) {
        return a.identifier === "default";
    }) ?? list.find(function (a) {
        return a.identifier === "open";
    }) ?? list.find(function (a) {
        return a.identifier === "run";
    }) ?? (list.length === 1 ? list[0] : null);
}

function opensApp(action) {
    if (!action)
        return false;
    return action.identifier === "default" || action.identifier === "open" || action.identifier === "run";
}
