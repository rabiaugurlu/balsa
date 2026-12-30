/** 32 becomes "$32", 25.5 becomes "$25.50", 1152 becomes "$1,152". */
export function usd(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });
}
