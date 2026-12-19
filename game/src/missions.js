// Three sorties, three different jobs: thread the rings, drop the mail,
// then brave the storm gates and bring her home to the runway.

export const SORTIES = [
  {
    id: 'rings',
    title: 'Sortie 1 — Ring Relay',
    brief: 'Thread all 5 gold rings in order. Centre hits pay double.',
    hint: 'Follow the gold arrow; ease off in turns.',
  },
  {
    id: 'drops',
    title: 'Sortie 2 — Mail Drop',
    brief: 'Drop a mail sack on each lit zone. Press SPACE overhead.',
    hint: 'Slow and low: sacks drift with speed.',
  },
  {
    id: 'storm',
    title: 'Sortie 3 — Storm Run Home',
    brief: 'Slip both storm gates, then land on the Brinewater runway.',
    hint: 'Gusts shove sideways. Land slow + level.',
  },
];

export function objectiveLine(state) {
  const sortie = SORTIES[state.sortie];
  if (!sortie) return 'All mail delivered.';
  if (sortie.id === 'rings') return `Rings ${state.ringsDone}/5 — next ring ahead`;
  if (sortie.id === 'drops') return `Mail sacks ${state.dropsDone}/3 — SPACE to drop`;
  if (state.gatesDone < 2) return `Storm gates ${state.gatesDone}/2 — mind the gusts`;
  return 'Final approach — land on the lit runway, slow and level';
}

export function gradeFor(score, hull, seconds) {
  if (score >= 9500 && hull >= 70) return 'S — Postmaster of Brinewater';
  if (score >= 7500) return 'A — Trusted Kitepost Pilot';
  if (score >= 5500) return 'B — Steady Mail Runner';
  if (score >= 3500) return 'C — Salt-Stained but Flying';
  return seconds > 0 ? 'D — The mail mostly arrived' : 'D — Grounded';
}
