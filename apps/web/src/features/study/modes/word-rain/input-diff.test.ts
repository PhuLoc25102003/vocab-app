import { describe, expect, it } from 'vitest';
import type { RainEvent } from './engine';
import { foldText, readInputChange, wordEnded } from './input-diff';

describe('readInputChange', () => {
  it('lấy các chữ mới gõ thêm ở cuối', () => {
    expect(readInputChange('ap', 'apple')).toEqual({
      kind: 'type',
      chars: ['p', 'l', 'e'],
      fed: 'apple',
    });
  });

  it('bỏ dấu và hoa thường trước khi so', () => {
    expect(foldText('Đường')).toBe('duong');
    expect(readInputChange('', 'Á')).toEqual({ kind: 'type', chars: ['a'], fed: 'a' });
  });

  it('Telex dựng lại chữ (aa thành â) thì không bắn thêm', () => {
    expect(readInputChange('a', 'â')).toEqual({ kind: 'type', chars: [], fed: 'a' });
    expect(readInputChange('nu', 'nư')).toEqual({ kind: 'type', chars: [], fed: 'nu' });
  });

  it('nhận ra khi xoá bớt chữ', () => {
    expect(readInputChange('cat', 'ca')).toEqual({ kind: 'delete', fed: 'ca' });
  });

  it('chữ bị thay ở giữa thì chỉ cập nhật mốc', () => {
    expect(readInputChange('teh', 'the')).toEqual({ kind: 'rewrite', fed: 'the' });
  });
});

describe('wordEnded', () => {
  const state = (lockedKey: number | null, events: RainEvent[] = []) => ({ lockedKey, events });

  it('xong một từ (bắn hạ hoặc trúng boss) thì phải xoá ô gõ', () => {
    const destroy: RainEvent = { type: 'destroy', key: 1, boss: false, points: 10 };
    expect(wordEnded(state(1), state(null, [destroy]))).toBe(true);
    expect(wordEnded(state(1), state(1, [{ type: 'hit', key: 1 }]))).toBe(true);
  });

  it('mục tiêu đang khoá rơi xuống đất hoặc bị bỏ khoá thì cũng xoá', () => {
    expect(wordEnded(state(1), state(null, [{ type: 'miss', key: 1 }]))).toBe(true);
    expect(wordEnded(state(1), state(null))).toBe(true);
  });

  it('đang gõ dở hoặc chưa khoá thì giữ nguyên', () => {
    expect(wordEnded(state(1), state(1, [{ type: 'shot', key: 1 }]))).toBe(false);
    expect(wordEnded(state(null), state(null, [{ type: 'wrong' }]))).toBe(false);
  });
});
