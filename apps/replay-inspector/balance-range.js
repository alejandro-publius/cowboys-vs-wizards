export const DEALS = 16;
export const MAX_SEED = 0xffffffff;

export function readSeed(value, deals = 1) {
  const max = MAX_SEED - deals + 1;
  const seed = Number(value);
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(seed) || seed > max) {
    throw new RangeError(`Enter a whole starting seed from 0 to ${max}.`);
  }
  return seed;
}
