import { dateEntries } from './dateEntries';

export const navItems = [
  {
    to: '/toolsguide',
    label: '工具指南',
  },
  {
    to: '/codex',
    label: 'CODEX ATLAS',
  },
  ...dateEntries.map((entry) => ({
    to: `/logs/${entry.date}`,
    label: entry.date,
  })),
];
