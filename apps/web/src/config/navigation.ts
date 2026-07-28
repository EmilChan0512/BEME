import { dateEntries } from './dateEntries';

export const navItems = [
  {
    to: '/codex',
    label: 'CODEX ATLAS',
  },
  ...dateEntries.map((entry) => ({
    to: `/logs/${entry.date}`,
    label: entry.date,
  })),
];
