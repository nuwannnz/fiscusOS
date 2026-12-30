export const planFile = { file: 'a.ts', added: 30, deleted: 10, basis: 'b.ts is 40 lines' };
export const plan = { blockedBy: '', plan: 'Add it.', files: [planFile], approvedLines: 0 };
export const built = { blockedBy: '', summary: 'Added it.' };
export const passed = {
  blockedBy: '',
  checks: [{ command: 'pnpm test', exitCode: 0, expectedToFail: false }],
  findings: [],
};
