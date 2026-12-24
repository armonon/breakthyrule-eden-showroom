// Every cow is somebody: a name and a temper, the same each night. The temper is felt in play (herd.js, slaughter.js):
//   speed  how fast she keeps up · blow  how hard she hits a gate · nerve  how long a blast scatters her
//   led    how fast a man with a rope can move her (slow is good: it buys you time)
export const TEMPERS = {
  bold: { label: 'BOLD', note: 'hits gates hard', speed: 1.05, blow: 1.35, nerve: .5, led: .85, scale: 1.05 },
  skittish: { label: 'SKITTISH', note: 'fast, easily scattered', speed: 1.12, blow: .85, nerve: 1.6, led: 1.15, scale: .95 },
  stubborn: { label: 'STUBBORN', note: 'drags her feet on a rope', speed: .92, blow: 1.15, nerve: .7, led: .55, scale: 1.03 },
  old: { label: 'OLD', note: 'slow, wait for her', speed: .8, blow: .8, nerve: .6, led: .7, scale: 1 },
  young: { label: 'YOUNG', note: 'small and quick', speed: 1.12, blow: .6, nerve: 1.3, led: 1.05, scale: .76 },
  calm: { label: 'CALM', note: 'does not scatter', speed: 1, blow: 1, nerve: .25, led: .95, scale: 1 },
};
const LIST = [
  ['MABEL', 'calm'], ['JUNIPER', 'skittish'], ['OLD ROSE', 'old'], ['BRAMBLE', 'stubborn'], ['PIP', 'young'], ['DUCHESS', 'bold'], ['CLOVER', 'calm'], ['TINKER', 'skittish'],
  ['HAZEL', 'calm'], ['NUMBER NINE', 'bold'], ['WREN', 'young'], ['AGNES', 'old'],
  ['MARIGOLD', 'calm'], ['THUNDER', 'bold'], ['DOT', 'young'], ['NETTLE', 'stubborn'], ['FERN', 'skittish'],
  ['BESSIE', 'old'], ['OLIVE', 'calm'], ['PEPPER', 'bold'], ['MOTH', 'skittish'], ['PLUM', 'stubborn'], ['BEAN', 'young'],
  ['HONEY', 'calm'], ['JUNO', 'bold'], ['IVY', 'skittish'], ['MAUDE', 'old'], ['TOFFEE', 'stubborn'],
  ['WILLOW', 'calm'], ['BISCUIT', 'young'], ['GRETA', 'bold'], ['SORREL', 'skittish'], ['PEARL', 'old'], ['BUTTON', 'stubborn'],
  ['DAISY', 'calm'], ['STORM', 'bold'], ['POPPY', 'young'], ['EDITH', 'stubborn'],
];
export const cowIdentity = i => { const [name, temper] = LIST[i % LIST.length]; return { name: i < LIST.length ? name : `${name} ${1 + Math.floor(i / LIST.length)}`, temper }; };
export const RIDDEN = { name: 'BUTTERCUP', temper: 'bold' };   // the cow that is waiting for you in the hall
export const temperOf = c => TEMPERS[c?.temper] || TEMPERS.calm;
