// One writer per data folder. writer.lock says who has it; a second writer is refused. A server that was killed leaves
// its lock behind, so a lock is taken over when, and only when, its process is provably gone from this computer:
// nothing runs under its id any more, or what runs there started at another time (the id was given to someone else).
// Anything uncertain (another computer, an unreadable lock, a start time we cannot compare) counts as alive.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import {execFileSync} from 'node:child_process';

const held = new Set(); // locks this very process has
const quiet = (file, args) => { try { return execFileSync(file, args, {encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'], env: {PATH: '/usr/bin:/bin:/usr/sbin:/sbin', LC_ALL: 'C', TZ: 'UTC'}}).trim(); } catch { return ''; } };

// When a process started, in a form that is the same every time it is asked: null if that cannot be told.
export function processStart(pid) {
  if (process.platform === 'linux') {
    try {
      const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'), ticks = stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19];
      return `${fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()}:${ticks}`;
    } catch { return null; }
  }
  return process.platform === 'win32' ? null : quiet('ps', ['-o', 'lstart=', '-p', String(pid)]) || null;
}
// A Mac's host name can change with its network; its hardware id does not.
let machineId; const machine = () => machineId ??= process.platform === 'darwin' ? /"IOPlatformUUID" = "([^"]+)"/.exec(quiet('ioreg', ['-rd1', '-c', 'IOPlatformExpertDevice']))?.[1] || '' : '';

export function lockIsStale(lock) {
  if (!lock || !Number.isInteger(lock.pid) || lock.pid <= 0 || typeof lock.owner !== 'string') return false;
  if (lock.host !== os.hostname() && !(lock.machine && lock.machine === machine())) return false;
  if (held.has(lock.owner)) return false;
  try { process.kill(lock.pid, 0); } catch (error) { return error.code === 'ESRCH'; }
  const now = lock.started ? processStart(lock.pid) : null;
  if (now && now !== lock.started) return true;
  // Our own id (a container's server is always process 1) on a lock we do not hold: a former life of ours.
  return lock.pid === process.pid && !lock.started;
}
// name: how error messages call the store.
export function takeWriterLock(directory, name) {
  const file = path.join(directory, 'writer.lock'), owner = crypto.randomUUID(); let released = false;
  const read = at => { try { return JSON.parse(fs.readFileSync(at, 'utf8')); } catch { return null; } };
  const busy = () => Error(`${name} storage is locked by another writer. If no server is using ${directory}, check the process and computer named in writer.lock before removing it.`);
  function create() {
    const fd = fs.openSync(file, 'wx', 0o600);
    try { fs.writeFileSync(fd, JSON.stringify({owner, pid: process.pid, host: os.hostname(), started: processStart(process.pid), ...(machine() ? {machine: machine()} : {})})); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  }
  try { create(); } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const old = read(file); if (!lockIsStale(old)) throw busy();
    // Moved aside rather than deleted: if another server took over in the meantime, what we moved is its lock, and it goes back.
    const aside = `${file}.${owner}.stale`;
    try { fs.renameSync(file, aside); } catch (e) { if (e.code === 'ENOENT') throw busy(); throw e; }
    if (read(aside)?.owner !== old.owner) { try { fs.linkSync(aside, file); } catch { /* somebody has it */ } fs.unlinkSync(aside); throw busy(); }
    fs.unlinkSync(aside);
    try { create(); } catch (e) { if (e.code === 'EEXIST') throw busy(); throw e; }
    console.warn(`${name} storage: took over the lock of a server that is gone (process ${old.pid}).`);
  }
  held.add(owner);
  function owns() {
    if (released) throw Error(`${name} storage is closed.`);
    if (read(file)?.owner !== owner) throw Error(`${name} storage ownership was lost.`);
  }
  return {owner, owns, release() { if (released) return; owns(); fs.unlinkSync(file); released = true; held.delete(owner); }};
}
