const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

const SCALES = ["", "Thousand", "Million", "Billion"];

function chunkToWords(num: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(num / 100);
  const rem = num % 100;
  if (hundreds > 0) {
    parts.push(`${ONES[hundreds]} Hundred`);
  }
  if (rem >= 20) {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    parts.push(o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t]);
  } else if (rem > 0) {
    parts.push(ONES[rem]);
  }
  return parts.join(" ");
}

/**
 * Convert a monetary amount to formal English words for Philippine invoices
 * (e.g. 29100 -> "Twenty Nine Thousand One Hundred Pesos Only").
 */
export function amountToWords(amount: number, currency = "PHP"): string {
  if (!Number.isFinite(amount) || amount < 0) return "";
  const rounded = Math.round(amount * 100);
  const whole = Math.floor(rounded / 100);
  const cents = rounded % 100;

  const unitLabel = currency.toUpperCase() === "PHP" ? "Pesos" : currency.toUpperCase() === "USD" ? "Dollars" : currency.toUpperCase();

  let wholeWords = "Zero";
  if (whole > 0) {
    const chunks: string[] = [];
    let n = whole;
    let scaleIdx = 0;
    while (n > 0 && scaleIdx < SCALES.length) {
      const chunk = n % 1000;
      if (chunk > 0) {
        const text = chunkToWords(chunk);
        chunks.unshift(SCALES[scaleIdx] ? `${text} ${SCALES[scaleIdx]}` : text);
      }
      n = Math.floor(n / 1000);
      scaleIdx++;
    }
    wholeWords = chunks.join(" ");
  }

  if (cents > 0) {
    return `${wholeWords} ${unitLabel} and ${String(cents).padStart(2, "0")}/100 Only`;
  }
  return `${wholeWords} ${unitLabel} Only`;
}
