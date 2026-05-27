import { EmailClient } from '@azure/communication-email';

const DEFAULT_CONNECTION_STRING = 'endpoint=https://seplnotificationservice.india.communication.azure.com/;accesskey=F0HAX96oEcPMoVe3l1RHdbekSHc8zj8r30tCkKo7ZXuEZQ16cHCoJQQJ99CCACULyCpJJZdHAAAAAZCSRkIw';
const DEFAULT_SENDER = 'DoNotReply@surbhi.net';
const DEFAULT_RECIPIENTS = 'siddharth@surbhi.net';

const emailClient = new EmailClient(process.env.AZURE_COMMUNICATION_CONNECTION_STRING || DEFAULT_CONNECTION_STRING);

export type AlertSeverity = 'Moderate' | 'Critical';

export async function sendMissingActivityAlertEmail(params: {
  severity: AlertSeverity;
  subjectDateText: string;
  htmlBody: string;
  plainTextBody: string;
}): Promise<void> {
  const recipientsCsv = process.env.ACTIVITY_ALERT_RECIPIENTS || DEFAULT_RECIPIENTS;
  const recipients = recipientsCsv
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean)
    .map((address) => ({ address }));

  const emailMessage = {
    senderAddress: process.env.AZURE_SENDER_ADDRESS || DEFAULT_SENDER,
    content: {
      subject: `[${params.severity}] Missing Activity Alert - ${params.subjectDateText}`,
      plainText: params.plainTextBody,
      html: params.htmlBody,
    },
    recipients: {
      to: recipients,
    },
  };

  const poller = await emailClient.beginSend(emailMessage);
  await poller.pollUntilDone();
}
