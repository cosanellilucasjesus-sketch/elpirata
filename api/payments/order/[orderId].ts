import { handlePaymentOrderLookupRequest } from '../../../server/paymentsService.ts';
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
    allowedMethod: 'GET',
    run: (_body, _appBaseUrl, ctx) => {
      const fromQuery = ctx.query.orderId;
      const fromPath = String(ctx.req.url || '')
        .split('?')[0]
        .split('/')
        .filter(Boolean)
        .pop();
      const orderId = decodeURIComponent(fromQuery || fromPath || '');
      return handlePaymentOrderLookupRequest(orderId);
    },
  });
}
