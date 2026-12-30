import ejs from 'ejs';
import { env, isProduction } from '../config/env.js';
import { AppError } from '../shared/errors/AppError.js';
import { templatePath } from '../shared/templates/templates.paths.js';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  attachments?: {
    filename: string;
    content: Buffer;
    contentType: string;
  }[];
}

export interface WelcomeEmailParams {
  firstName: string;
  email: string;
  temporaryPassword: string;
}

export interface IEmailProvider {
  send(input: SendEmailInput): Promise<void>;
}

class ConsoleEmailProvider implements IEmailProvider {
  async send(input: SendEmailInput): Promise<void> {
    if (env.NODE_ENV === 'development' && !isProduction) {
      // Development-only: full body in console so admins can onboard without SMTP.
      // Never enabled in production (NODE_ENV=production).
      // eslint-disable-next-line no-console
      const attachmentSummary = input.attachments?.length
        ? `\nAttachments: ${input.attachments.map((a) => `${a.filename} (${a.content.length} bytes)`).join(', ')}`
        : '';
      console.info(
        `[email:console] To=${input.to} Subject=${input.subject}${attachmentSummary}\n--- message body (development only) ---\n${input.html}\n--- end body ---`
      );
      return;
    }

    // eslint-disable-next-line no-console
    console.info(`[email:console] To=${input.to} Subject=${input.subject} (body omitted)`);
  }
}

class UnconfiguredEmailProvider implements IEmailProvider {
  async send(): Promise<void> {
    throw new AppError(
      'Email provider is not configured.',
      503,
      'EMAIL_PROVIDER_NOT_CONFIGURED'
    );
  }
}

function resolveProvider(): IEmailProvider {
  const provider = env.EMAIL_PROVIDER?.toLowerCase();
  if (!provider || provider === '') {
    return new UnconfiguredEmailProvider();
  }
  if (provider === 'console') {
    return new ConsoleEmailProvider();
  }
  throw new AppError(
    `Unsupported email provider: ${provider}.`,
    503,
    'EMAIL_PROVIDER_UNSUPPORTED'
  );
}

const provider = resolveProvider();

export const emailService = {
  async sendTransactional(input: SendEmailInput): Promise<void> {
    const from = env.EMAIL_FROM ?? 'noreply@hakimi-industries.local';
    await provider.send({
      to: input.to,
      subject: input.subject,
      html: input.html,
      attachments: input.attachments,
    });
    void from;
  },

  async sendWelcomeWithCredentials(params: WelcomeEmailParams): Promise<void> {
    const html = await ejs.renderFile(templatePath('email', 'welcome.ejs'), {
      firstName: params.firstName,
      email: params.email,
      temporaryPassword: params.temporaryPassword,
    });

    const from = env.EMAIL_FROM ?? 'noreply@hakimi-industries.local';

    await provider.send({
      to: params.email,
      subject: 'Welcome to Hakimi Industries — temporary credentials',
      html,
    });

    void from;
  },
};