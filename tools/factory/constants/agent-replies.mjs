export const plannedFile = { file: 'a.ts', added: 30, deleted: 10 };
export const plan = { blockedBy: '', corrections: [] };
export const correction = { ...plannedFile, change: 'Use the new helper', reason: 'b.ts was renamed' };
export const built = { blockedBy: '', summary: 'Added it.' };
export const passed = {
  blockedBy: '',
  checks: [{ command: 'pnpm test', exitCode: 0, expectedToFail: false }],
  findings: [],
};
