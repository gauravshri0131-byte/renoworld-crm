import { SavedOutputRecord } from '../types';
import { RENOWORLD_COMPANY } from '../data/mockData';

/**
 * Converts a base64-encoded SavedOutputRecord into a browser File object
 * suitable for navigator.share({ files }) on phones & desktop share sheets.
 */
export function savedOutputToFile(output: SavedOutputRecord): File {
  const binary = atob(output.contentBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], output.fileName, { type: output.mimeType });
}

/**
 * Builds a complete RFC-2822 MIME .eml draft file with X-Unsent: 1
 * containing To, CC, Subject, Custom Body, AND all attached outputs encoded in Base64.
 * Opening this .eml file in Outlook, Apple Mail, or Thunderbird opens a ready-to-send
 * compose draft WITH ALL ATTACHMENTS PRE-ATTACHED.
 */
export function buildEmlDraftFile(params: {
  to: string;
  cc?: string;
  subject: string;
  body: string;
  attachments: SavedOutputRecord[];
}): { emlContent: string; fileName: string } {
  const boundary = `----=_RenoworldPart_${Date.now().toString(36)}`;
  const safeSubject = params.subject.replace(/[\r\n]+/g, ' ').trim();
  const safeTo = params.to.replace(/[\r\n]+/g, ' ').trim();
  const safeCc = (params.cc || '').replace(/[\r\n]+/g, ' ').trim();

  const headers: string[] = [
    'X-Unsent: 1',
    `From: ${RENOWORLD_COMPANY.name} <${RENOWORLD_COMPANY.email}>`,
    `To: ${safeTo}`,
  ];
  if (safeCc) headers.push(`Cc: ${safeCc}`);
  headers.push(
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    ''
  );

  // Part 1: Plain Text Custom Email Body (UTF-8)
  const parts: string[] = [
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    params.body,
    '',
  ];

  // Part 2..N: Each selected output attached in Base64 (wrapped at 76 chars per RFC 2045)
  params.attachments.forEach((att) => {
    const wrappedB64 = att.contentBase64.replace(/.{1,76}/g, '$&\r\n').trimEnd();
    parts.push(
      `--${boundary}`,
      `Content-Type: ${att.mimeType}; name="${att.fileName}"`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${att.fileName}"`,
      '',
      wrappedB64,
      ''
    );
  });

  parts.push(`--${boundary}--`, '');

  const emlContent = [...headers, ...parts].join('\r\n');
  const cleanName = safeSubject
    .slice(0, 40)
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_|_$/g, '');
  const fileName = `${cleanName || 'Renoworld_Output'}.eml`;

  return { emlContent, fileName };
}

export function downloadEmlDraft(params: {
  to: string;
  cc?: string;
  subject: string;
  body: string;
  attachments: SavedOutputRecord[];
}) {
  const { emlContent, fileName } = buildEmlDraftFile(params);
  const blob = new Blob([emlContent], { type: 'message/rfc822' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

export function buildMailtoUrl(params: {
  to: string;
  cc?: string;
  subject: string;
  body: string;
}): string {
  const query = new URLSearchParams();
  if (params.cc) query.set('cc', params.cc);
  query.set('subject', params.subject);
  query.set('body', params.body);
  return `mailto:${encodeURIComponent(params.to)}?${query.toString().replace(/\+/g, '%20')}`;
}

export function buildGmailComposeUrl(params: {
  to: string;
  cc?: string;
  subject: string;
  body: string;
}): string {
  const query = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: params.to,
    su: params.subject,
    body: params.body,
  });
  if (params.cc) query.set('cc', params.cc);
  return `https://mail.google.com/mail/?${query.toString()}`;
}

export function buildOutlookWebComposeUrl(params: {
  to: string;
  cc?: string;
  subject: string;
  body: string;
}): string {
  const query = new URLSearchParams({
    to: params.to,
    subject: params.subject,
    body: params.body,
  });
  if (params.cc) query.set('cc', params.cc);
  return `https://outlook.live.com/mail/0/deeplink/compose?${query.toString()}`;
}

export function canNativeShareFiles(files: File[]): boolean {
  if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare) {
    return false;
  }
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}
