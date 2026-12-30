import { sendOrderEmail } from '@/lib/email';
import { createOrderHandler } from '@/lib/order/handler';

export const POST = createOrderHandler({ send: sendOrderEmail });
