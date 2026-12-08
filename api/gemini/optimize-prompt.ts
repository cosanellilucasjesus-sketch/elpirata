import { handleOptimizePromptRequest } from '../../server/geminiService.ts';
import {
  dispatchServerlessEmailHandler,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../../server/vercelEmailAdapter.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  await dispatchServerlessEmailHandler(req, res, {
    allowedMethod: 'POST',
    auth: 'admin',
    run: (body) => handleOptimizePromptRequest(body),
  });
}
