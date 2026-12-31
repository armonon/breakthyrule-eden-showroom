// Products the owner asked to have on sale without first opening them by hand in the studio (the masks, the FW27 polo, the long sleeve the FW27 thermal is made as, and the donation, December 2026).
// Until the studio saves a record of its own for one of these, it counts as open and made to order without a limit,
// like the rest of the shop. A saved record always wins, so the studio can still close one or give it a limit.
export const OPENED = ['studio:lion-mask', 'studio:jesus-rules-america-mask', 'studio:mask-pair', 'canvas:polo', 'cut-sew:polo', 'studio:donation', 'canvas:longsleeve', 'cut-sew:longsleeve']; // long sleeve: the FW27 long sleeve and, Cut & Sew, the thermal
export function withOpened(capacity) {
  const record = capacity || { slots: {} };
  record.slots ||= {};
  for (const slot of OPENED) record.slots[slot] ||= { limit: null, used: 0, reserved: 0, leadTimeDays: null, open: true, unlimited: true };
  return record;
}
