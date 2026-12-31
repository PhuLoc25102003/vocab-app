import { randomInt } from 'node:crypto';
import { JOIN_CODE_ALPHABET, JOIN_CODE_LENGTH } from '@vocab/shared';

/** 32^6 mã, trùng rất hiếm. Thử lại vài lần rồi báo lỗi thay vì lặp mãi. */
const JOIN_CODE_ATTEMPTS = 5;

export function generateJoinCode(): string {
  return Array.from(
    { length: JOIN_CODE_LENGTH },
    () => JOIN_CODE_ALPHABET[randomInt(JOIN_CODE_ALPHABET.length)],
  ).join('');
}

export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'P2002';
}

/** Ghi với mã mới, trùng mã thì thử mã khác. Chỉ dùng khi mã là khoá duy nhất có thể trùng. */
export async function withFreshJoinCode<T>(write: (joinCode: string) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await write(generateJoinCode());
    } catch (error) {
      if (!isUniqueViolation(error) || attempt >= JOIN_CODE_ATTEMPTS) {
        throw error;
      }
    }
  }
}
