import { handleVisualSearchRequest } from '../server/geminiService.ts';
import {
  dispatchServerlessEmailHandler,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../server/vercelEmailAdapter.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  await dispatchServerlessEmailHandler(req, res, {
    allowedMethod: 'POST',
    noStore: true,
    run: (body) => handleVisualSearchRequest(body),
  });
}
