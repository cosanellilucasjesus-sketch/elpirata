import { handleEmailStatusRequest } from '../../server/emailService.ts';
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
    allowedMethod: 'GET',
    run: () => handleEmailStatusRequest(),
  });
}
