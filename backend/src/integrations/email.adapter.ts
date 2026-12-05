import type { EnvConfig } from '../config/env.ts';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailAdapter {
  send(message: EmailMessage): Promise<{ delivered: boolean; id?: string }>;
}

/**
 * Resend-compatible EmailAdapter (INT-002, OQ-006).
 * Uses Resend HTTPS API when RESEND_API_KEY is configured; logs safely in local dev/test.
 */
export class ResendEmailAdapter implements EmailAdapter {
  private apiKey: string | null;
  private from: string;
  private silent: boolean;
  readonly sentLog: EmailMessage[] = [];

  constructor(env: EnvConfig) {
    this.apiKey = env.resendApiKey;
    this.from = env.emailFrom;
    this.silent = env.nodeEnv === 'test';
  }

  async send(message: EmailMessage): Promise<{ delivered: boolean; id?: string }> {
    this.sentLog.push(message);

    if (!this.apiKey) {
      if (!this.silent) {
        console.log(
          JSON.stringify({
            event: 'email.dev_stub',
            to: message.to,
            subject: message.subject,
          })
        );
      }
      return { delivered: true, id: `dev_${Date.now()}` };
    }

    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
        }),
      });
      if (!res.ok) return { delivered: false };
      const body = (await res.json()) as { id?: string };
      return { delivered: true, id: body.id };
    } catch {
      // UC-005-F1: never block domain writes when email provider is degraded
      return { delivered: false };
    }
  }
}
