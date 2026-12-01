export const toMinor = (value: string): bigint => {
  const [whole, fraction = ""] = value.split(".");
  return BigInt((whole || "0") + fraction.padEnd(2, "0").slice(0, 2));
};

export const signedMinor = (direction: string, amount: string): bigint => {
  const minor = toMinor(amount);
  return direction === "out" ? -minor : minor;
};

export const formatMinor = (value: bigint): string => {
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString().padStart(3, "0");
  return `${negative ? "-" : ""}₱${digits.slice(0, -2)}.${digits.slice(-2)}`;
};

export const toPlain = (value: bigint): string => {
  const digits = value.toString().padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
};
