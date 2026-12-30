.pragma library

function windowsOf(tile) {
    const tops = tile && tile.toplevels ? tile.toplevels : [];
    const out = [];
    for (let i = 0; i < tops.length; i++) {
        if (tops[i] && tops[i].address)
            out.push(tops[i]);
    }
    return out;
}

function windowByAddress(windows, address) {
    const addr = String(address || "");
    if (!addr)
        return null;
    const list = windows || [];
    for (let i = 0; i < list.length; i++) {
        if (list[i] && String(list[i].address) === addr)
            return list[i];
    }
    return null;
}

function liveWindow(tile, address, liveWindows) {
    return windowByAddress(liveWindows, address) || windowByAddress(windowsOf(tile), address);
}

function preferredWindow(tile, address, liveWindows) {
    const tops = windowsOf(tile);
    if (address)
        return liveWindow(tile, address, liveWindows);

    for (let i = 0; i < tops.length; i++) {
        if (tops[i].focused)
            return liveWindow(tile, tops[i].address, liveWindows) || tops[i];
    }
    if (tops.length === 1)
        return liveWindow(tile, tops[0].address, liveWindows) || tops[0];
    return null;
}

function isGrouped(tile) {
    return windowsOf(tile).length > 1;
}

function windowTitle(win, fallback) {
    const title = win && win.title ? String(win.title) : "";
    if (title)
        return title;
    return fallback ? String(fallback) : "";
}

function desktopIdOf(win) {
    if (!win)
        return -1;
    if (win.onAllDesktops)
        return -2;
    if (win.workspace && win.workspace.id !== undefined && win.workspace.id !== null)
        return Number(win.workspace.id);
    return -1;
}

function outputOf(win) {
    if (!win)
        return "";
    return String(win.output || win.monitor || "");
}

function desktopEntries(workspaces, win) {
    const currentId = desktopIdOf(win);
    const onAll = Boolean(win && (win.onAllDesktops || currentId === -2));
    const entries = [];
    const list = workspaces || [];
    for (let i = 0; i < list.length; i++) {
        const ws = list[i] || {};
        const id = Number(ws.index);
        entries.push({
            id: id,
            name: ws.name ? String(ws.name) : String(id),
            current: !onAll && currentId === id
        });
    }
    entries.push({
        id: -2,
        name: "",
        current: onAll
    });
    return entries;
}

function screenEntries(monitors, win) {
    const current = outputOf(win);
    const entries = [];
    const list = monitors || [];
    for (let i = 0; i < list.length; i++) {
        const monitor = list[i] || {};
        const name = String(monitor.name || "");
        if (!name)
            continue;
        entries.push({
            name: name,
            current: name === current
        });
    }
    return entries;
}

function addressesOf(tile) {
    return windowsOf(tile).map(win => String(win.address));
}
