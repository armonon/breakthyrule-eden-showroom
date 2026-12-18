// BREAKLINE connection points. main.js owns the round and calls these; each part of the mode (bodies, guns, map,
// thermal, feel) lives in its own file, exports install(ctx) and listens here instead of editing main.js.
//   on(name, fn)  listen        emit(name, ...args)  tell everyone (a part that throws is logged once and dropped)
export function createHooks() {
  const lists = new Map();
  return {
    on(name, fn) { if (!lists.has(name)) lists.set(name, []); lists.get(name).push(fn); return () => { const l = lists.get(name), i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }; },
    emit(name, a, b, c, d, e, g) {
      const l = lists.get(name); if (!l) return;
      for (let i = 0; i < l.length; i++) try { l[i](a, b, c, d, e, g); } catch (e) { console.error(`[breakline] ${name}`, e); l.splice(i--, 1); }
    },
  };
}
