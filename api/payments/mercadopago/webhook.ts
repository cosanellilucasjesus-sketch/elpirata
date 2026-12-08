import { handleMercadoPagoWebhookRequest } from '../../../server/paymentsService.ts';
import {
  dispatchServerlessEmailHandler,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../../../server/vercelEmailAdapter.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  await dispatchServerlessEmailHandler(req, res, {
    allowedMethod: 'POST',
    run: (body, _appBaseUrl, ctx) =>
      handleMercadoPagoWebhookRequest({
        rawBody: body,
        query: ctx.query,
        signatureHeader: ctx.readHeader('x-signature'),
        requestIdHeader: ctx.readHeader('x-request-id'),
      }),
  });
}
