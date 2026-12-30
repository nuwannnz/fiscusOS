import { ROUTINE_HEADERS } from '../constants/factory.mjs';

export const startSession = async (issue) => {
  const { FACTORY_ROUTINE_URL: url, FACTORY_ROUTINE_TOKEN: token } = process.env;
  if (!url || !token) throw new Error('the routine URL or token is not set');
  const response = await fetch(url, {
    method: 'POST',
    headers: { ...ROUTINE_HEADERS, authorization: `Bearer ${token}` },
    body: JSON.stringify({ text: `issue: ${issue}` }),
  });
  if (!response.ok) throw new Error(`the routine answered with status ${response.status}`);
  return (await response.json()).claude_code_session_url;
};
