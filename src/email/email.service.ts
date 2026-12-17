import fs from 'fs';
import ejs from 'ejs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env, isProduction } from '../config/env.js';
import { AppError } from '../shared/errors/AppError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveTemplatesDir(): string {
  const candidates = [
    path.join(__dirname, 'templates'),
    path.join(process.cwd(), 'dist/email/templates'),
    path.join(process.cwd(), 'src/email/templates'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'welcome.ejs'))) {
      return dir;
    }
  }
  return candidates[0]!;
}

const templatesDir = resolveTemplatesDir();

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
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
    if (env.NODE_ENV === 'test') return;

    if (env.NODE_ENV === 'development' && !isProduction) {
      // Development-only: full body in console so admins can onboard without SMTP.
      // Never enabled in production (NODE_ENV=production).
      // eslint-disable-next-line no-console
      console.info(
        `[email:console] To=${input.to} Subject=${input.subject}\n--- message body (development only) ---\n${input.html}\n--- end body ---`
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
  async sendWelcomeWithCredentials(params: WelcomeEmailParams): Promise<void> {
    const html = await ejs.renderFile(path.join(templatesDir, 'welcome.ejs'), {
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