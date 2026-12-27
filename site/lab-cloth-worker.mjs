// The cloth's own thread (lab-cloth-live.mjs says what is passed in and out). A message channel comes round again between
// steps, so a drag is heard at once and nothing waits on a timer.
import { createLiveCloth } from './lab-cloth-live.mjs?v=1';
const channel = new MessageChannel(); let next = null; channel.port1.onmessage = () => { const f = next; next = null; f?.(); };
const live = createLiveCloth((m, move = []) => self.postMessage(m, move), f => { next = f; channel.port2.postMessage(0); });
self.onmessage = e => live(e.data);
