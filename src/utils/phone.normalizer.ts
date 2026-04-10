/**
 * Normaliza número de telefone para formato E.164.
 * Remove espaços, traços, parênteses e garante prefixo '+'.
 * Se não tiver DDI, assume Brasil (+55).
 */
export function normalizePhone(phone: string): string {
  let digits = phone.replace(/\D/g, '');

  // Remove zero inicial de discagem local
  if (digits.startsWith('0')) digits = digits.slice(1);

  // Adiciona DDI Brasil se não tiver
  if (!digits.startsWith('55') && digits.length <= 11) {
    digits = '55' + digits;
  }

  return '+' + digits;
}
