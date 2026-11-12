import { arenaWorld as world } from "./world.mjs";
import { createRenderer } from "./renderer.mjs";
import { createInput } from "./input.mjs";
import { soloTransport, roomTransport } from "./transport.mjs";
const $ = (id) => document.getElementById(id),
  canvas = $("world");
const defaults = {
  view: "third",
  quality: matchMedia("(pointer:coarse)").matches ? "low" : "high",
  sensitivity: 1,
  motion: !matchMedia("(prefers-reduced-motion:reduce)").matches,
  sound: true,
  assist: "off",
};
let settings = { ...defaults };
try {
  const stored = JSON.parse(
    localStorage.getItem("btr-arena-settings-v2") || "{}",
  );
  for (const k of ["view", "quality", "assist"])
    if (typeof stored[k] === "string") settings[k] = stored[k];
  for (const k of ["motion", "sound"])
    if (typeof stored[k] === "boolean") settings[k] = stored[k];
  if (Number.isFinite(stored.sensitivity))
    settings.sensitivity = Math.min(2, Math.max(0.5, stored.sensitivity));
} catch {}
let view;
try {
  view = createRenderer(canvas, settings);
} catch (e) {
  $("error").textContent = e.message;
  $("solo").disabled = $("create").disabled = $("join").disabled = true;
}
let transport = null,
  snapshot = null,
  sequence = 0,
  last = performance.now(),
  accumulator = 0,
  raf = 0,
  closed = false,
  pendingJump = false,
  lastEvent = "",
  toastUntil = 0,
  lastMetrics = 0,
  busy = false,
  audio = null;
function notify(message) {
  $("event").textContent = message;
  toastUntil = performance.now() + 3500;
}
function sound(hz = 440, duration = 0.15) {
  if (!settings.sound) return;
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, audio.currentTime);
    gain.gain.setValueAtTime(0.05, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    osc.start();
    osc.stop(audio.currentTime + duration);
  } catch {}
}
const self = () => snapshot?.players?.find((p) => p.id === transport?.id);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function showMenu() {
  input.clear();
  document.exitPointerLock?.();
  if (!$("settings").open) $("settings").showModal();
}
const input = createInput(canvas, {
  action: handleAction,
  onMenu: showMenu,
  getSensitivity: () => settings.sensitivity,
});
function neutral() {
  input.clear();
  pendingJump = false;
  transport?.input({
    seq: sequence++,
    moveX: 0,
    moveZ: 0,
    yaw: input.yaw,
    jump: false,
    sprint: false,
    crouch: false,
  });
}
window.addEventListener("blur", neutral);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) neutral();
});
for (const k of Object.keys(defaults)) {
  const field = $(k);
  if (field.type === "checkbox") field.checked = settings[k];
  else field.value = settings[k];
  field.addEventListener("change", () => {
    settings[k] =
      field.type === "checkbox"
        ? field.checked
        : k === "sensitivity"
          ? Number(field.value)
          : field.value;
    try {
      localStorage.setItem("btr-arena-settings-v2", JSON.stringify(settings));
    } catch {}
    view?.resize();
  });
}
$("menu-button").onclick = showMenu;
$("settings").addEventListener("close", () => {
  input.clear();
  last = performance.now();
});
$("lock").onclick = () => {
  if (!$("welcome").hidden) return;
  $("settings").close();
  try {
    const p = canvas.requestPointerLock?.();
    p?.catch(() => notify("Mouse lock unavailable. Drag the view instead."));
  } catch {
    notify("Drag the view to look around.");
  }
};
$("retry").onclick = () => {
  command({ type: "retry" });
  $("settings").close();
};
$("new-run").onclick = () => {
  if (transport?.kind !== "solo") {
    notify("Leave the shared room before starting solo.");
    return;
  }
  $("settings").close();
  start("solo");
};
async function command(c, quiet = false) {
  if (!transport) return { ok: false };
  const result = await transport.command(c);
  if (result?.ok === false && !quiet)
    notify(String(result.error || "Action unavailable").replaceAll("-", " "));
  return result;
}
function currentPrompt() {
  const p = self();
  if (!p) return "";
  if (p.status !== "active")
    return snapshot.phase === "finished"
      ? "Run complete · Open Menu to retry or return to Eden"
      : "Spectating survivors · Return to Eden from Menu";
  if (p.mode === "ragdoll") return "Space · Get up when settled";
  if (p.mode === "hang") return "Space · Climb   X · Drop";
  if (snapshot.phase === "countdown")
    return `Hunt begins in ${Math.ceil(snapshot.countdownRemaining)}…`;
  if (distance(p, world.bell) < 2.5 && snapshot.phase === "exploration")
    return p.ready
      ? snapshot.leader === p.id
        ? "E · Ring bell when everyone is ready"
        : "Ready · Wait for the leader"
      : "E · Ready for the hunt";
  if (snapshot.phase === "hunt") {
    const page = world.pages.find(
      (x) => !snapshot.collected.includes(x.id) && distance(p, x) < 1.7,
    );
    if (page) return `E · Take “${page.title}”`;
    if (distance(p, world.exit) < 2)
      return snapshot.collected.length === 8
        ? "E · Enter the pyramid"
        : "Pyramid sealed · Find all eight pages";
  }
  return "Space · Jump / climb   B · Bail   V · View";
}
async function handleAction(action) {
  if (action === "crouch") {
    input.toggleCrouch();
    return;
  }
  if (action === "view") {
    settings.view = settings.view === "first" ? "third" : "first";
    $("view").value = settings.view;
    return;
  }
  if (!transport || $("settings").open || busy) return;
  const p = self();
  if (!p) return;
  if (action === "jump") {
    if (p.mode === "hang") return command({ type: "mantle" });
    if (p.mode === "ragdoll") return command({ type: "recover" });
    const r = await command({ type: "vault" }, true);
    if (!r.ok) {
      pendingJump = true;
      if (!p.grounded) await command({ type: "hang" }, true);
    }
    return;
  }
  if (action === "interact") {
    if (snapshot.phase === "exploration" && distance(p, world.bell) < 2.5) {
      if (!p.ready) await command({ type: "ready" });
      else if (snapshot.leader === p.id) await command({ type: "ringBell" });
      else notify("Waiting for the leader.");
      return;
    }
    if (snapshot.phase === "hunt") {
      const page = world.pages.find(
        (x) => !snapshot.collected.includes(x.id) && distance(p, x) < 1.7,
      );
      if (page) {
        const r = await command({ type: "collectPage", pageId: page.id });
        if (r.ok) {
          sound(700, 0.2);
          notify(page.title);
        }
        return;
      }
      return command({ type: "escape" });
    }
    return;
  }
  if (action === "flare") {
    if (settings.assist !== "off" && snapshot.watcher) {
      const w = snapshot.watcher,
        angle = Math.atan2(w.x - p.x, w.z - p.z),
        delta = Math.atan2(
          Math.sin(angle - input.yaw),
          Math.cos(angle - input.yaw),
        );
      if (Math.abs(delta) < 0.18 && distance(p, w) < 13)
        input.yaw += delta * (settings.assist === "light" ? 0.2 : 0.4);
    }
    const result = await command({ type: "flare" });
    if (result.ok) {
      view?.flash();
      sound(140, 0.25);
    }
    return;
  }
  return command({ type: action });
}
async function start(mode) {
  if (busy || !view) return;
  busy = true;
  $("error").textContent = "";
  for (const id of ["solo", "create", "join"]) $(id).disabled = true;
  try {
    await transport?.close();
    transport = null;
    const name = $("name").value.trim() || "Wanderer";
    transport =
      mode === "solo"
        ? soloTransport(name)
        : await roomTransport(mode, {
            name,
            code: $("room-code").value.trim().toUpperCase(),
            onError: notify,
          });
    sequence = 0;
    snapshot = transport.snapshot();
    input.clear();
    input.yaw = Math.PI;
    accumulator = 0;
    last = performance.now();
    $("welcome").hidden = true;
    $("hud").hidden = false;
    $("touch").hidden = !matchMedia("(pointer:coarse)").matches;
    $("session-label").textContent =
      mode === "solo"
        ? "SOLO · PRIVATE PLAYTEST"
        : `ROOM ${transport.code} · LOCAL DEMO`;
    sound(330, 0.2);
    notify(
      mode === "solo"
        ? "The bell starts the hunt. Explore first."
        : `Share room code ${transport.code} with another browser on this computer.`,
    );
  } catch (e) {
    $("error").textContent = e.message;
    $("welcome").hidden = false;
    $("hud").hidden = true;
  } finally {
    busy = false;
    for (const id of ["solo", "create", "join"]) $(id).disabled = false;
  }
}
$("solo").onclick = () => start("solo");
$("create").onclick = () => start("create");
$("join").onclick = () => start("join");
function updateHUD() {
  if (!snapshot) return;
  const p = self();
  $("phase").textContent = snapshot.phase.toUpperCase();
  $("objective").textContent =
    {
      exploration: "Learn the rooftops. Ring the temple bell when ready.",
      countdown: "The whole party is ready. Find cover before the bell ends.",
      hunt:
        snapshot.collected.length < 8
          ? "Collect eight pages together. The Watcher is hunting."
          : "The pyramid is open. Every survivor must reach it.",
      finished: "The ceremony is over. Return to Eden or try another run.",
    }[snapshot.phase] || snapshot.phase;
  $("page-count").textContent = `${snapshot.collected.length} / 8 pages`;
  $("ammo").textContent = p
    ? `${p.ammo} loaded · ${p.reserve} reserve${p.reloadUntil ? " · reloading" : ""}`
    : "";
  $("movement").textContent =
    p?.status === "active"
      ? p.mode === "walk"
        ? p.grounded
          ? "Grounded"
          : "Airborne"
        : p.mode
      : p?.status || "";
  $("prompt").textContent = currentPrompt();
  const party = $("party");
  const lines = snapshot.players.map(
    (x) =>
      `${x.name}${x.id === snapshot.leader ? " ◇" : ""} · ${x.status !== "active" ? x.status : x.ready && snapshot.phase === "exploration" ? "ready" : x.connected ? "here" : "disconnected"}`,
  );
  if (party.textContent !== lines.join("\n")) {
    party.textContent = lines.join("\n");
    party.style.whiteSpace = "pre-line";
  }
  const event = snapshot.events?.at(-1),
    key = event ? `${event.tick}-${event.type}-${event.id || ""}` : "";
  if (event && key !== lastEvent) {
    lastEvent = key;
    if (event.type === "hunt-started") {
      notify("The Watcher has heard the bell.");
      sound(100, 0.8);
    }
    if (event.type === "caught")
      notify(
        event.id === transport.id
          ? "You were caught. Spectate the survivors."
          : "A wanderer was caught.",
      );
    if (event.type === "escaped") notify("A wanderer reached the pyramid.");
  }
}
function frame(now) {
  if (closed) return;
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const paused = $("settings").open || document.hidden;
  if (transport) {
    const intent = paused
      ? { moveX: 0, moveZ: 0, yaw: input.yaw, jump: false }
      : input.intent();
    intent.seq = sequence++;
    intent.jump = intent.jump || pendingJump;
    pendingJump = false;
    transport.input(intent);
    if (!(transport.kind === "solo" && paused)) {
      accumulator = Math.min(0.2, accumulator + dt);
      while (accumulator >= 1 / 60) {
        transport.step(1 / 60);
        accumulator -= 1 / 60;
      }
    } else accumulator = 0;
    snapshot = transport.snapshot();
    updateHUD();
  }
  view?.render(snapshot, transport?.id, input, dt, !!transport);
  if (now > toastUntil) $("event").textContent = "";
  if (view && now - lastMetrics > 1000) {
    lastMetrics = now;
    const m = view.metrics();
    $("stats").textContent =
      `${m.p50.toFixed(1)} ms median · ${m.p99.toFixed(1)} ms p99 · ${m.calls} draws`;
  }
  raf = requestAnimationFrame(frame);
}
raf = requestAnimationFrame(frame);
function dispose() {
  if (closed) return;
  closed = true;
  cancelAnimationFrame(raf);
  transport?.close();
  input.dispose();
  view?.dispose();
  audio?.close();
}
window.addEventListener("pagehide", dispose, { once: true });
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
// Read-only QA hook: no position setters, cheats, session token or account data.
window.__arenaV2 = {
  inspect: () => ({
    phase: snapshot?.phase,
    kind: transport?.kind,
    players: snapshot?.players.map(({ id, x, y, z, status, mode }) => ({
      id,
      x,
      y,
      z,
      status,
      mode,
    })),
    metrics: view?.metrics(),
  }),
  dispose,
};
