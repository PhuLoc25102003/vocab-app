import { describe, expect, it } from 'vitest';
import { joinPath, readJoinCode } from './join-request';

describe('readJoinCode', () => {
  it('lấy mã trong link mời, mã gõ tay giữ nguyên', () => {
    expect(readJoinCode(`https://nhotu.vn${joinPath('ABC234')}`)).toBe('ABC234');
    expect(readJoinCode('Vào lớp nhé: nhotu.vn/join/abc234?fbclid=x')).toBe('ABC234');
    expect(readJoinCode(' abc234 ')).toBe(' abc234 ');
    expect(readJoinCode('https://nhotu.vn/join/ABC2345')).toBe('https://nhotu.vn/join/ABC2345');
  });
});
