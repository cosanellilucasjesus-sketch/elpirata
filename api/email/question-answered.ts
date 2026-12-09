import { handleEmailQuestionAnsweredRequest } from '../../server/emailService.ts';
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
    run: (body, appBaseUrl) =>
      handleEmailQuestionAnsweredRequest(body, appBaseUrl),
  });
}
