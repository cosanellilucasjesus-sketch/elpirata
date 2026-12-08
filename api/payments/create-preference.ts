import { handleCreatePreferenceRequest } from '../../server/paymentsService.ts';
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
    run: (body, appBaseUrl) => handleCreatePreferenceRequest(body, appBaseUrl),
  });
}
