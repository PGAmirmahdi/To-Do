export const faNumber = new Intl.NumberFormat('fa-IR');
export const timeLabel = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran',
});

export function latinDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) % 16));
}

export function normalizeMobile(value: string) {
  return latinDigits(value).replace(/[\s-]/g, '').replace(/^(?:\+98|0098|98)(?=9\d{9}$)/, '0');
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'درخواست انجام نشد. دوباره تلاش کنید.';
}
