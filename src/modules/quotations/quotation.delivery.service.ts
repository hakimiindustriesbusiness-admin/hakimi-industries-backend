import { env } from '../../config/env.js';
import { emailService } from '../../email/email.service.js';
import { AppError } from '../../shared/errors/AppError.js';
import { QUOTATION_ERROR_CODES, type QuotationDeliveryChannel } from './quotation.constants.js';

export interface DeliveryRequest {
  channel: QuotationDeliveryChannel;
  recipient: string;
  subject?: string;
  message?: string;
  pdfFileName: string;
  pdfBuffer: Buffer;
  signedPdfUrl?: string;
}

export interface DeliveryResult {
  status: 'sent' | 'failed';
  pdfUrl: string | null;
  errorMessage: string | null;
}

export interface WhatsAppProvider {
  sendDocument(input: {
    to: string;
    caption?: string;
    fileName: string;
    pdfBuffer: Buffer;
  }): Promise<{ delivered: boolean; providerMessageId?: string }>;
}

class UnconfiguredWhatsAppProvider implements WhatsAppProvider {
  async sendDocument(): Promise<{ delivered: boolean }> {
    throw new AppError(
      'WhatsApp delivery provider is not configured.',
      503,
      QUOTATION_ERROR_CODES.DELIVERY_PROVIDER_NOT_CONFIGURED
    );
  }
}

function resolveWhatsAppProvider(): WhatsAppProvider {
  const provider = process.env.WHATSAPP_PROVIDER?.trim().toLowerCase();
  if (provider === 'console') {
    return {
      async sendDocument(input) {
        if (env.NODE_ENV === 'development') {
          // eslint-disable-next-line no-console
          console.info(
            `[whatsapp:console] to=${input.to} file=${input.fileName} bytes=${input.pdfBuffer.length}`
          );
        }
        return { delivered: true };
      },
    };
  }
  return new UnconfiguredWhatsAppProvider();
}

const whatsappProvider = resolveWhatsAppProvider();

function isEmailConfigured(): boolean {
  const provider = env.EMAIL_PROVIDER?.trim().toLowerCase();
  return Boolean(provider && provider !== '');
}

export const quotationDeliveryService = {
  async send(request: DeliveryRequest): Promise<DeliveryResult> {
    try {
      if (request.channel === 'email') {
        if (!isEmailConfigured()) {
          throw new AppError(
            'Email delivery provider is not configured.',
            503,
            QUOTATION_ERROR_CODES.DELIVERY_PROVIDER_NOT_CONFIGURED
          );
        }
        const html = request.message?.trim() || '<p>Please find your quotation attached.</p>';
        await emailService.sendTransactional({
          to: request.recipient,
          subject: request.subject?.trim() || 'Quotation from Hakimi Industries',
          html,
          attachments: [
            {
              filename: request.pdfFileName,
              content: request.pdfBuffer,
              contentType: 'application/pdf',
            },
          ],
        });
        return { status: 'sent', pdfUrl: null, errorMessage: null };
      }

      await whatsappProvider.sendDocument({
        to: request.recipient,
        caption: request.message,
        fileName: request.pdfFileName,
        pdfBuffer: request.pdfBuffer,
      });
      return {
        status: 'sent',
        pdfUrl: request.signedPdfUrl ?? null,
        errorMessage: null,
      };
    } catch (err) {
      const message =
        err instanceof AppError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Delivery failed.';
      const code =
        err instanceof AppError &&
        err.code === QUOTATION_ERROR_CODES.DELIVERY_PROVIDER_NOT_CONFIGURED
          ? QUOTATION_ERROR_CODES.DELIVERY_PROVIDER_NOT_CONFIGURED
          : QUOTATION_ERROR_CODES.DELIVERY_FAILED;
      if (code === QUOTATION_ERROR_CODES.DELIVERY_PROVIDER_NOT_CONFIGURED) {
        throw err instanceof AppError
          ? err
          : new AppError(message, 503, QUOTATION_ERROR_CODES.DELIVERY_PROVIDER_NOT_CONFIGURED);
      }
      return { status: 'failed', pdfUrl: null, errorMessage: message };
    }
  },
};