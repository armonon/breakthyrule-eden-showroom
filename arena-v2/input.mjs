/** One lifetime of listeners; blur/menu clears held actions. */
export function createInput(
  canvas,
  { action, onMenu, getSensitivity = () => 1 },
) {
  const abort = new AbortController(),
    opts = { signal: abort.signal },
    keys = new Set();
  let yaw = Math.PI,
    pitch = -0.12,
    drag = null,
    stick = { x: 0, z: 0 },
    aiming = false,
    crouchToggle = false;
  const listen = (el, event, fn, more = {}) =>
    el.addEventListener(event, fn, { ...opts, ...more });
  function clear() {
    keys.clear();
    stick = { x: 0, z: 0 };
    drag = null;
    aiming = false;
  }
  const map = {
    KeyE: "interact",
    KeyF: "flare",
    KeyR: "reload",
    KeyB: "bail",
    KeyX: "drop",
    KeyT: "retry",
    KeyV: "view",
    Space: "jump",
  };
  listen(window, "keydown", (e) => {
    if (
      e.target.matches("input,select,textarea") ||
      document.querySelector("dialog[open]")
    )
      return;
    if (e.code === "Escape") {
      onMenu();
      return;
    }
    if (e.code in map) {
      e.preventDefault();
      if (!e.repeat) action(map[e.code]);
    }
    keys.add(e.code);
  });
  listen(window, "keyup", (e) => keys.delete(e.code));
  listen(window, "blur", clear);
  listen(document, "visibilitychange", () => {
    if (document.hidden) clear();
  });
  listen(canvas, "pointerdown", (e) => {
    if (e.button === 2) aiming = true;
    if (e.button === 0 || e.pointerType === "touch") {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }
  });
  listen(canvas, "pointermove", (e) => {
    let dx = 0,
      dy = 0;
    if (document.pointerLockElement === canvas) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (drag?.id === e.pointerId) {
      dx = e.clientX - drag.x;
      dy = e.clientY - drag.y;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    } else return;
    const k = 0.003 * getSensitivity();
    yaw -= dx * k;
    pitch = Math.max(-1.2, Math.min(1.2, pitch - dy * k));
  });
  listen(canvas, "pointerup", (e) => {
    if (drag?.id === e.pointerId) drag = null;
    aiming = false;
  });
  listen(canvas, "pointercancel", () => {
    drag = null;
    aiming = false;
  });
  listen(canvas, "contextmenu", (e) => e.preventDefault());
  const joy = document.getElementById("joystick");
  let joyId = null;
  function joystick(e) {
    const r = joy.getBoundingClientRect(),
      x = (e.clientX - r.left - r.width / 2) / 40,
      z = (e.clientY - r.top - r.height / 2) / 40,
      l = Math.max(1, Math.hypot(x, z));
    stick = { x: x / l, z: z / l };
    joy.firstElementChild.style.transform = `translate(${stick.x * 28}px,${stick.z * 28}px)`;
  }
  listen(joy, "pointerdown", (e) => {
    joyId = e.pointerId;
    joy.setPointerCapture(e.pointerId);
    joystick(e);
  });
  listen(joy, "pointermove", (e) => {
    if (joyId === e.pointerId) joystick(e);
  });
  const release = () => {
    joyId = null;
    stick = { x: 0, z: 0 };
    joy.firstElementChild.style.transform = "";
  };
  listen(joy, "pointerup", release);
  listen(joy, "pointercancel", release);
  document
    .querySelectorAll("[data-action]")
    .forEach((b) => listen(b, "click", () => action(b.dataset.action)));
  return {
    clear,
    get yaw() {
      return yaw;
    },
    set yaw(v) {
      yaw = v;
    },
    get pitch() {
      return pitch;
    },
    get aiming() {
      return aiming;
    },
    toggleCrouch() {
      crouchToggle = !crouchToggle;
    },
    get jumpHeld() {
      return keys.has("Space");
    },
    intent() {
      const x =
          (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
          (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) +
          stick.x,
        z =
          (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
          (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) -
          stick.z;
      const length = Math.max(1, Math.hypot(x, z));
      return {
        moveX: (Math.sin(yaw) * z - Math.cos(yaw) * x) / length,
        moveZ: (Math.cos(yaw) * z + Math.sin(yaw) * x) / length,
        yaw,
        sprint:
          keys.has("ShiftLeft") ||
          keys.has("ShiftRight") ||
          Math.hypot(stick.x, stick.z) > 0.85,
        crouch: keys.has("KeyC") || crouchToggle,
        jump: keys.has("Space"),
      };
    },
    dispose() {
      clear();
      abort.abort();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    },
  };
}
