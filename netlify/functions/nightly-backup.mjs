// The shop's nightly backup (server/lab/nightly.mjs). It wakes every hour and does nothing once the day's copy is
// finished, so a night that fails is tried again. Scheduled functions have no public address.
import { getStore } from '@netlify/blobs';
import { backUp, overBlobs } from '../../server/lab/nightly.mjs';
export default async function nightlyBackup() {
  const open = name => overBlobs(getStore({ name, consistency: 'strong' }));
  const result = await backUp({ live: open(process.env.LAB_STORE_NAME || 'garment-lab'), kept: open('garment-lab-backups') });
  console.log('Nightly backup: ' + JSON.stringify(result));
}
export const config = { schedule: '23 * * * *' };
