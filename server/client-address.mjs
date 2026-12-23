// Who is asking: one key per visitor, for rate limits and per-visitor caps.
// A forwarded header is only a claim, so it is read only when the direct peer is this computer (a tunnel or reverse
// proxy running here, such as Tailscale Funnel, Caddy or cloudflared) or a proxy the operator named, and then only its
// last hop: the one that proxy itself wrote. Everything before it came from the visitor. An IPv6 visitor usually holds
// a whole /64, so those are counted together.
import net from 'node:net';

const LOOPBACK = new net.BlockList();
LOOPBACK.addSubnet('127.0.0.0', 8, 'ipv4'); LOOPBACK.addAddress('::1', 'ipv6');
const family = ip => net.isIP(ip) === 6 ? 'ipv6' : 'ipv4';

// '::ffff:1.2.3.4' -> '1.2.3.4', zone ids dropped; '' when it is not an address.
export function plainAddress(value) {
  let ip = String(value || '').trim().replace(/^\[(.*)\]$/, '$1').replace(/%.*$/, '');
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip); if (mapped) ip = mapped[1];
  return net.isIP(ip) ? ip : '';
}
export const isLoopback = value => { const ip = plainAddress(value); return !!ip && LOOPBACK.check(ip, family(ip)); };
export function visitorKey(value) {
  const ip = plainAddress(value); if (!ip) return '?';
  if (net.isIP(ip) === 4) return ip;
  // Expand '::' far enough to read the first four groups.
  const [head, tail] = ip.toLowerCase().split('::'), a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  const dotted = b.some(g => g.includes('.')) ? 1 : 0; // a trailing dotted IPv4 counts as two groups
  const groups = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length - dotted)).fill('0'), ...b];
  return groups.slice(0, 4).map(g => (parseInt(g, 16) || 0).toString(16)).join(':') + '::/64';
}
// trust: read forwarded headers at all. proxies: comma-separated addresses or CIDR ranges of proxies on other machines
// (a container's gateway, for example); loopback is always one.
export function createAddressReader({trust = true, proxies = ''} = {}) {
  const named = new net.BlockList();
  for (const entry of String(proxies).split(',').map(s => s.trim()).filter(Boolean)) {
    const [address, bits] = entry.split('/'), ip = plainAddress(address), most = net.isIP(ip) === 6 ? 128 : 32;
    if (!ip || (bits !== undefined && !(/^\d+$/.test(bits) && +bits <= most))) throw Error('EDEN_TRUSTED_PROXIES must list addresses or CIDR ranges, e.g. 172.16.0.0/12.');
    if (bits === undefined) named.addAddress(ip, family(ip)); else named.addSubnet(ip, +bits, family(ip));
  }
  const trusts = req => { const peer = plainAddress(req.socket.remoteAddress); return trust && !!peer && (isLoopback(peer) || named.check(peer, family(peer))); };
  function address(req) {
    if (trusts(req)) {
      const last = plainAddress(String(req.headers['x-forwarded-for'] || '').split(',').at(-1));
      if (last) return visitorKey(last);
    }
    return visitorKey(req.socket.remoteAddress);
  }
  return Object.assign(address, {trusts});
}
// True only for a program on this computer talking to us directly: a tunnel or proxy also connects from loopback, but
// it adds forwarding headers and asks for its own public host name.
export function isDirectLocal(req) {
  if (!isLoopback(req.socket.remoteAddress)) return false;
  if (Object.keys(req.headers).some(h => h === 'forwarded' || h === 'via' || h === 'x-real-ip' || /^(x-forwarded-|tailscale-|cf-)/.test(h))) return false;
  return /^(localhost|127(\.\d{1,3}){3}|\[::1\])(:\d+)?$/i.test(String(req.headers.host || ''));
}
