/**
 * One comparable key per phone number, however it was typed:
 * 08031234567, +234 803 123 4567, 2348031234567 and WhatsApp IDs all give 8031234567.
 * Returns null when there are too few digits to be a phone number, and for WhatsApp privacy
 * IDs ("35872338665643@lid"), whose digits are not a phone number.
 */
export function phoneKey(raw: string | null | undefined): string | null {
  if (String(raw ?? '').trim().endsWith('@lid')) return null;
  let digits = String(raw ?? '').split('@')[0].split(':')[0].replace(/\D/g, '');
  if (digits.startsWith('2340') && digits.length === 14) digits = `234${digits.slice(4)}`;
  if (digits.startsWith('234') && digits.length === 13) digits = digits.slice(3);
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  return digits.length >= 10 ? digits : null;
}

/** A real Nigerian mobile number, not a placeholder such as 0803 000 0000. */
export function isUsablePhone(raw: string | null | undefined): boolean {
  const key = phoneKey(raw);
  return key !== null && /^[789]\d{9}$/.test(key) && !/0{6,}/.test(key);
}

export function formatPhone(raw: string | null | undefined): string {
  const key = phoneKey(raw);
  if (!key) return '';
  return key.length === 10 ? `+234${key}` : `+${key}`;
}

export function whatsAppLink(raw: string | null | undefined): string {
  return `https://wa.me/${formatPhone(raw).replace('+', '')}`;
}
