export interface EnvConfig {
  port: number;
  nodeEnv: 'development' | 'test' | 'production';
  frontendOrigin: string;
  databaseUrl: string | null;
  directDatabaseUrl: string | null;
  sessionSecret: string;
  paymentWebhookSecret: string;
  resendApiKey: string | null;
  emailFrom: string;
}

export function loadEnv(): EnvConfig {
  const port = Number(process.env.PORT ?? 4000);
  const rawNodeEnv = process.env.NODE_ENV ?? 'development';
  const nodeEnv: EnvConfig['nodeEnv'] =
    rawNodeEnv === 'production' || rawNodeEnv === 'test' ? rawNodeEnv : 'development';

  const databaseUrl = process.env.DATABASE_URL?.trim() || null;
  const directDatabaseUrl = process.env.DIRECT_DATABASE_URL?.trim() || databaseUrl;

  return {
    port: Number.isFinite(port) && port > 0 ? port : 4000,
    nodeEnv,
    frontendOrigin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
    databaseUrl,
    directDatabaseUrl,
    sessionSecret: process.env.SESSION_SECRET ?? 'dev-only-session-secret-change-in-prod',
    paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET ?? 'whsec_dev_local_secret',
    resendApiKey: process.env.RESEND_API_KEY?.trim() || null,
    emailFrom: process.env.EMAIL_FROM ?? 'VOLTIQ <noreply@voltiq.example>',
  };
}
