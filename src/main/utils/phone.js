/**
 * Normalize Pakistani phone numbers and detect WhatsApp-capable mobile numbers.
 */
function splitPhones(raw) {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(/[;,/|\n]+/)
    .map((p) => p.trim())
    .filter((p) => p.replace(/\D/g, '').length >= 7);
}

function normalizePakistanPhone(raw) {
  if (!raw || typeof raw !== 'string') {
    return {
      raw: '',
      display: '',
      digits: '',
      waNumber: '',
      isMobile: false
    };
  }

  const first = splitPhones(raw)[0] || raw.trim();
  let digits = first.replace(/\D/g, '');

  if (digits.startsWith('0092')) {
    digits = digits.slice(2); // -> 92...
  } else if (digits.startsWith('0') && digits.length >= 10 && digits.length <= 11) {
    digits = '92' + digits.slice(1);
  } else if (digits.startsWith('3') && digits.length === 10) {
    digits = '92' + digits;
  }

  const isMobile = /^923\d{9}$/.test(digits);
  let display = first;

  if (isMobile) {
    display = `+${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  } else if (/^92\d{8,10}$/.test(digits)) {
    display = `+${digits.slice(0, 2)} ${digits.slice(2)}`;
  }

  return {
    raw: first,
    display,
    digits,
    waNumber: isMobile ? digits : '',
    isMobile
  };
}

function buildWhatsAppUrl(phoneRaw, messageText = '') {
  const info = normalizePakistanPhone(phoneRaw);
  const target = info.waNumber || info.digits;
  if (!target) return '';
  const encoded = encodeURIComponent(messageText || '');
  return encoded ? `https://wa.me/${target}?text=${encoded}` : `https://wa.me/${target}`;
}

function calculateOpportunityScore(lead) {
  let score = 0;
  if (lead.phoneDigits) score += 35;
  if (lead.isMobile) score += 20;
  if (!lead.website) score += 35;
  if (lead.address) score += 5;
  if (lead.rating && lead.rating >= 4) score += 5;
  return Math.min(100, score);
}

module.exports = {
  splitPhones,
  normalizePakistanPhone,
  buildWhatsAppUrl,
  calculateOpportunityScore
};
