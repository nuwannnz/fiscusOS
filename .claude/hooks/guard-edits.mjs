import { readFileSync } from 'node:fs';
import { BLOCKED } from './constants/exit-codes.mjs';

const readAgent = () => {
  try {
    return JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return {};
  }
};

const isCloudSession = process.env.CLAUDE_CODE_REMOTE === 'true';
const { agent_id: agentId, agent_type: agentType } = readAgent();

if (isCloudSession && !(agentId && agentType === 'builder')) {
  console.error('Only the builder agent may edit files in a cloud session. Report what needs to change instead.');
  process.exit(BLOCKED);
}
