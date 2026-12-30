import { sendUlkomaatEmails } from '@/lib/email';
import { createUlkomaatHandler } from '@/lib/ulkomaat/handler';

export const POST = createUlkomaatHandler({ send: sendUlkomaatEmails });
