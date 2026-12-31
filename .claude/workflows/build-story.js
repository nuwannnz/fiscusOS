export const meta = {
  name: 'build-story',
  description: 'Build one approved story: check its plan, write tests and code, review, and fix',
  whenToUse: 'Only in a factory session, after fetch-spec has saved the approved spec',
  phases: [{ title: 'Plan' }, { title: 'Build' }, { title: 'Review' }, { title: 'Fix' }],
};

const MAX_FIX_ROUNDS = 2;
const MAX_CHANGED_LINES = 250;
const text = { type: 'string' };
const count = { type: 'integer', minimum: 0 };
const blockedBy = { type: 'string', description: 'Why the work cannot continue. Empty if it can.' };
const objectOf = (properties) => ({ type: 'object', properties, required: Object.keys(properties) });
const listOf = (properties) => ({ type: 'array', items: objectOf(properties) });

const PLAN = objectOf({
  blockedBy,
  corrections: listOf({
    file: text,
    change: { type: 'string', description: 'What to do in this file instead of what the plan says.' },
    added: count,
    deleted: count,
    reason: { type: 'string', description: 'What the plan did not match in the current code.' },
  }),
});
const WORK = objectOf({ blockedBy, summary: text });
const REVIEW = objectOf({
  blockedBy,
  checks: listOf({
    command: text,
    exitCode: { type: 'integer' },
    expectedToFail: { type: 'boolean', description: 'True only if the spec requires this command to fail in these conditions.' },
  }),
  findings: listOf({
    problem: text,
    file: text,
    mechanical: { type: 'boolean', description: 'True only for a rename, a typo, formatting or a moved file.' },
  }),
});

const { story, branch, files: plannedFiles } = args ?? {};
if (!/^E\d+-\d+$/.test(story ?? '') || !branch || !plannedFiles?.length) {
  return { status: 'blocked', reason: 'A story such as E0-1, its branch and its planned files are required.' };
}

const stop = (step, result, details = {}) => ({
  status: 'blocked',
  reason: result ? `${step}: ${result.blockedBy}` : `${step}: the agent failed or was stopped.`,
  ...details,
});
const context = `Story ${story}. Its approved spec is .factory/spec.md. Work on branch ${branch}.`;
const approvedPlan = 'Its approved plan is .factory/plan.md.';

phase('Plan');
const plan = await agent(`${context} ${approvedPlan}\nCheck the plan against the current code. Do not plan again.`, {
  agentType: 'planner',
  model: 'opus',
  schema: PLAN,
});
if (!plan) return stop('Plan', plan);

const corrections = plan.corrections ?? [];
const correctedFiles = corrections.map(({ file, added, deleted }) => ({ file, added, deleted }));
const files = [
  ...plannedFiles.map((planned) => correctedFiles.find(({ file }) => file === planned.file) ?? planned),
  ...correctedFiles.filter(({ file }) => !plannedFiles.some((planned) => planned.file === file)),
];
const estimatedLines = files.reduce((total, { added, deleted }) => total + added + deleted, 0);
const estimate = { estimatedLines, limit: MAX_CHANGED_LINES, files, corrections };
if (plan.blockedBy) return stop('Plan', plan, estimate);
if (estimatedLines > MAX_CHANGED_LINES) {
  const reason = `the estimate is ${estimatedLines} changed lines, over the limit of ${MAX_CHANGED_LINES}.`;
  return stop('Plan', { blockedBy: reason }, estimate);
}

phase('Build');
const size = `The plan estimates ${estimatedLines} changed lines. This is an estimate, not a cap.`;
const changes = corrections.length
  ? `\n\nThe code has changed since. These corrections replace what the plan says about these files:\n${JSON.stringify(corrections, null, 2)}`
  : '';
const build = await agent(`${context} ${approvedPlan}\nBuild this story, following the plan. ${size}${changes}`, {
  agentType: 'builder',
  model: 'sonnet',
  schema: WORK,
});
if (!build || build.blockedBy) return stop('Build', build);

for (let round = 0; ; round += 1) {
  phase('Review');
  const review = await agent(`${context}\nReview the branch against origin/develop.`, {
    label: `review ${round + 1}`,
    agentType: 'reviewer',
    model: 'opus',
    schema: REVIEW,
  });
  if (!review || review.blockedBy) return stop('Review', review);

  const { checks, findings } = review;
  const failedChecks = checks.filter(({ exitCode, expectedToFail }) => (exitCode !== 0) !== (expectedToFail === true));
  const ranOrdinaryCheck = checks.some(({ expectedToFail }) => expectedToFail !== true);
  const checksPass = ranOrdinaryCheck && failedChecks.length === 0;
  if (checksPass && findings.length === 0) return { status: 'ready', checks, fixRounds: round, estimatedLines };
  if (round === MAX_FIX_ROUNDS) {
    return stop('Review', { blockedBy: `problems remain after ${round} fix rounds.` }, { checks, findings });
  }

  phase('Fix');
  log(`Round ${round + 1}: ${findings.length} findings, ${failedChecks.length} failed checks`);
  const onlyMechanical = checksPass && findings.every(({ mechanical }) => mechanical);
  const problems = JSON.stringify({ findings, failedChecks, noOrdinaryChecksWereRun: !ranOrdinaryCheck }, null, 2);
  const fix = await agent(`${context}\nFix these review findings and nothing else.\n\n${problems}`, {
    label: `fix ${round + 1}`,
    agentType: 'builder',
    model: onlyMechanical ? 'haiku' : 'sonnet',
    schema: WORK,
  });
  if (!fix || fix.blockedBy) return stop('Fix', fix, { findings });
}
