/* Publish steps in the studio: Saved → Published → Building → Live. Pure rules (tests/pubsteps.test.ts).
   at = the published copy's updated_at; stamp = the site's prerender.json; run = the latest GitHub build on main. */
export const SLOW_MS = 15 * 60000;
export const STEPS = ['Saved', 'Published', 'Building', 'Live'];

export function pubState({ at, stamp, run, now }) {
  if (stamp && Date.parse(stamp.updated_at) >= at - 1000) return 'live';
  // Only a build that started after this Publish counts: an older failure says nothing about it.
  if (run && run.status === 'completed' && run.conclusion === 'failure' && Date.parse(run.created_at) >= at - 30000) return 'failed';
  return now - at > SLOW_MS ? 'slow' : 'building';
}

export function pubLine(state) {
  const done = state === 'live' ? 4 : 2;
  const steps = STEPS.map((s, i) => (i < done ? '✓ ' : '') + s + (i === 2 && state === 'building' ? '…' : '')).join(' → ');
  const note = {
    building: 'Visitors already get your changes; the ready-made pages usually follow in a few minutes.',
    live: 'The ready-made pages show this Publish.',
    failed: 'The build failed. Your previous ready-made pages are still up.',
    slow: 'This is taking longer than usual. Check the build on GitHub.',
  }[state];
  return steps + '. ' + note;
}
