export const meta = {
  name: 'build-story',
  description: 'Build one approved story: plan, write tests and code, review, and fix',
  whenToUse: 'Only in a factory session, after fetch-spec has saved the approved spec',
  phases: [{ title: 'Plan' }, { title: 'Build' }, { title: 'Review' }, { title: 'Fix' }],
};

const MAX_FIX_ROUNDS = 2;
const text = { type: 'string' };
const blockedBy = { type: 'string', description: 'Why the work cannot continue. Empty if it can.' };
const objectOf = (properties) => ({ type: 'object', properties, required: Object.keys(properties) });
const listOf = (properties) => ({ type: 'array', items: objectOf(properties) });

const PLAN = objectOf({ blockedBy, plan: text });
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

const { story, branch } = args ?? {};
if (!/^E\d+-\d+$/.test(story ?? '') || !branch) {
  return { status: 'blocked', reason: 'A story such as E0-1 and its branch are required.' };
}

const stop = (step, result, details = {}) => ({
  status: 'blocked',
  reason: result ? `${step}: ${result.blockedBy}` : `${step}: the agent failed or was stopped.`,
  ...details,
});
const context = `Story ${story}. Its approved spec is .factory/spec.md. Work on branch ${branch}.`;

phase('Plan');
const plan = await agent(`${context}\nPlan this story.`, { agentType: 'planner', model: 'opus', schema: PLAN });
if (!plan || plan.blockedBy) return stop('Plan', plan);

phase('Build');
const build = await agent(`${context}\nBuild this story, following the plan.\n\n${plan.plan}`, {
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
  if (checksPass && findings.length === 0) return { status: 'ready', checks, fixRounds: round };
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
