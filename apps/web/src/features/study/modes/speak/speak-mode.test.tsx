import type { Question } from '@vocab/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeakModeView } from './speak-mode';

const question: Question = {
  id: 'c1',
  cardId: 'c1',
  mode: 'SPEAK',
  prompt: 'apple',
  expected: 'apple',
  hint: 'quả táo',
};

const aborted = { count: 0 };
const stopped = { count: 0 };

type Outcome = string[] | string | { interim: string[] } | { faint: string };

/**
 * Bộ nhận dạng giả: lần lượt trả các kết quả trong hàng đợi. Chuỗi là mã lỗi, mảng là kết quả cuối.
 * `hang`: micro mở mãi tới khi bị dừng hay huỷ. `{ interim }`: chỉ nghe được câu tạm rồi treo.
 */
function installRecognizer(outcomes: Outcome[]) {
  class FakeRecognition {
    lang = '';
    maxAlternatives = 1;
    interimResults = false;
    onresult:
      | ((event: {
          results: ({ transcript: string; confidence?: number }[] & { isFinal?: boolean })[];
        }) => void)
      | null = null;
    onerror: ((event: { error: string }) => void) | null = null;
    onend: (() => void) | null = null;
    onaudiostart: (() => void) | null = null;
    start() {
      const outcome = outcomes.shift() ?? 'no-speech';
      queueMicrotask(() => {
        this.onaudiostart?.();
        if (outcome === 'hang') return;
        if (typeof outcome === 'string') {
          this.onerror?.({ error: outcome });
        } else if (Array.isArray(outcome)) {
          this.onresult?.({ results: [outcome.map((transcript) => ({ transcript }))] });
        } else if ('faint' in outcome) {
          this.onresult?.({ results: [[{ transcript: outcome.faint, confidence: 0.2 }]] });
        } else {
          const result = Object.assign(
            outcome.interim.map((transcript) => ({ transcript })),
            { isFinal: false },
          );
          this.onresult?.({ results: [result] });
        }
      });
    }
    stop() {
      stopped.count += 1;
      queueMicrotask(() => this.onend?.());
    }
    abort() {
      aborted.count += 1;
    }
  }
  vi.stubGlobal('webkitSpeechRecognition', FakeRecognition);
}

function setup(overrides: Partial<Question> = {}) {
  const onAnswer = vi.fn();
  const onChecked = vi.fn();
  render(
    <SpeakModeView
      question={{ ...question, ...overrides }}
      languages={{ term: 'en', definition: 'vi' }}
      onAnswer={onAnswer}
      onChecked={onChecked}
    />,
  );
  return { onAnswer, onChecked };
}

describe('SpeakModeView', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lần nói đầu sai thì cho thử lại, điểm vẫn tính theo lần đầu', async () => {
    installRecognizer([['apples'], ['an apple', 'apple']]);
    const { onAnswer, onChecked } = setup();
    expect(screen.getByText('quả táo')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByText(/Chưa đúng/)).toHaveTextContent('Chưa đúng. Bạn nói: apples');
    expect(onChecked).toHaveBeenCalledWith(expect.objectContaining({ value: 'apples' }));

    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText(/Chính xác/)).toHaveTextContent('Bạn nói: an apple');
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Câu tiếp theo' }));
    expect(onAnswer).toHaveBeenCalledOnce();
    expect(onAnswer.mock.calls[0]?.[0]).toMatchObject({ questionId: 'c1', value: 'apples' });
  });

  it('đang nghe thì hiện micro và chữ báo, bấm Dừng quay về chờ nói không báo lỗi', async () => {
    stopped.count = 0;
    installRecognizer(['hang']);
    const { onChecked } = setup();

    const mic = screen.getByRole('button', { name: 'Bấm để nói' });
    await userEvent.click(mic);

    expect(await screen.findByText('Đang nghe… hãy đọc to từ')).toBeInTheDocument();
    // Vẫn là nút đó, chỉ đổi tên, nên focus bàn phím không bị mất.
    expect(screen.getByRole('button', { name: 'Dừng nghe' })).toBe(mic);
    expect(mic).toHaveFocus();

    await userEvent.click(mic);

    expect(await screen.findByRole('button', { name: 'Bấm để nói' })).toBe(mic);
    expect(screen.queryByText('Đang nghe… hãy đọc to từ')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(stopped.count).toBe(1);
    expect(onChecked).not.toHaveBeenCalled();
  });

  it('nói xong rồi bấm Dừng thì vẫn chấm câu đã nghe được', async () => {
    installRecognizer([{ interim: ['apple'] }]);
    const { onChecked } = setup();

    const mic = screen.getByRole('button', { name: 'Bấm để nói' });
    await userEvent.click(mic);
    await screen.findByText('Đang nghe: apple');
    await userEvent.click(mic);

    expect(await screen.findByText(/Chính xác/)).toHaveTextContent('Bạn nói: apple');
    expect(onChecked).toHaveBeenCalledWith(expect.objectContaining({ value: 'apple' }));
  });

  it('micro đang mở thì khoá loa, nói xong mở lại', async () => {
    installRecognizer(['hang']);
    setup();
    const sample = screen.getByRole('button', { name: 'Nghe mẫu' });
    expect(sample).toBeEnabled();

    const mic = screen.getByRole('button', { name: 'Bấm để nói' });
    await userEvent.click(mic);
    expect(sample).toBeDisabled();

    await userEvent.click(mic);
    await screen.findByRole('button', { name: 'Bấm để nói' });
    expect(sample).toBeEnabled();
  });

  it('không nghe thấy gì hai lần liền thì chỉ cách kiểm tra micro', async () => {
    installRecognizer(['no-speech', 'no-speech']);
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa nghe thấy gì');
    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByText(/ngắt tai nghe Bluetooth/)).toBeInTheDocument();
  });

  it('chỉ lệch b và p thì cho nói lại, chưa chấm sai', async () => {
    installRecognizer([['bear']]);
    const { onChecked } = setup({ prompt: 'pear', expected: 'pear' });
    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByText(/Máy nghe chưa rõ/)).toHaveTextContent('bear');
    expect(onChecked).not.toHaveBeenCalled();
  });

  it('rời câu khi micro đang mở thì tắt micro', async () => {
    aborted.count = 0;
    installRecognizer(['hang']);
    const onAnswer = vi.fn();
    const { unmount } = render(
      <SpeakModeView
        question={question}
        languages={{ term: 'en', definition: 'vi' }}
        onAnswer={onAnswer}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    unmount();

    expect(aborted.count).toBe(1);
  });

  it('báo khi bị từ chối micro và cho bỏ qua với đáp án rỗng', async () => {
    installRecognizer(['not-allowed']);
    const { onAnswer } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('chưa cho phép dùng micro');

    await userEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }));
    expect(onAnswer.mock.calls[0]?.[0]).toMatchObject({ questionId: 'c1', value: '' });
  });

  it('trình duyệt không hỗ trợ vẫn hiện nút micro cảnh báo, bấm vào mở modal thông báo trình duyệt', async () => {
    // Mock HTMLDialogElement methods in jsdom
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();

    setup();

    // Nút micro vẫn hiện diện cho người dùng thấy có tính năng luyện nói
    const unsupportedBtn = screen.getByRole('button', { name: /Trình duyệt chưa hỗ trợ/i });
    expect(unsupportedBtn).toBeInTheDocument();
    expect(
      screen.getByText(/Trình duyệt chưa hỗ trợ nói - Bấm xem hướng dẫn/i),
    ).toBeInTheDocument();

    await userEvent.click(unsupportedBtn);
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
  });

  it('nhận diện chính xác khi có dấu chấm câu tự động hoặc mạo từ', async () => {
    installRecognizer([['Apple.']]);
    const { onChecked } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByText(/Chính xác/)).toHaveTextContent('Bạn nói: Apple.');
    expect(onChecked).toHaveBeenCalledWith(expect.objectContaining({ value: 'Apple.' }));
  });

  it('từ đang học chỉ nằm ở phương án sau thì cho nói lại 2 lần, rồi mới chấm sai', async () => {
    installRecognizer([
      ['apples', 'apple'],
      ['apples', 'apple'],
      ['apples', 'apple'],
    ]);
    const { onChecked } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByText(/Máy nghe chưa rõ/)).toHaveTextContent('apples');
    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    await screen.findByText(/Máy nghe chưa rõ/);
    expect(screen.queryByText(/Chưa đúng|Chính xác/)).not.toBeInTheDocument();
    expect(onChecked).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByText(/Chưa đúng/)).toHaveTextContent('Chưa đúng. Bạn nói: apples');
    expect(onChecked).toHaveBeenCalledWith(expect.objectContaining({ value: 'apples' }));
  });

  it('nghe lại rõ thì tính đúng ngay ở lần chấm đầu', async () => {
    installRecognizer([['apples', 'apple'], ['apple']]);
    const { onChecked } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    await screen.findByText(/Máy nghe chưa rõ/);
    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));

    expect(await screen.findByText(/Chính xác/)).toBeInTheDocument();
    expect(screen.queryByText(/Máy nghe chưa rõ/)).not.toBeInTheDocument();
    expect(onChecked).toHaveBeenCalledOnce();
    expect(onChecked).toHaveBeenCalledWith(expect.objectContaining({ value: 'apple' }));
  });

  it('từ đang học là phương án thứ hai và không sai âm cuối thì tính đúng', async () => {
    installRecognizer([['ample', 'apple']]);
    const { onChecked } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));

    expect(await screen.findByText(/Chính xác/)).toHaveTextContent('Bạn nói: apple');
    expect(onChecked).toHaveBeenCalledWith(expect.objectContaining({ value: 'apple' }));
  });

  it('máy báo độ chắc thấp (nói nhỏ) thì chưa chấm sai', async () => {
    installRecognizer([{ faint: 'up' }]);
    const { onChecked } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));

    expect(await screen.findByText(/Máy nghe chưa rõ/)).toHaveTextContent('up');
    expect(onChecked).not.toHaveBeenCalled();
  });

  it('đọc sai thì chỉ ra chỗ sai, tô âm cuối bị thiếu và gợi ý cách đọc', async () => {
    installRecognizer([['mout']]);
    setup({ prompt: 'mouth', expected: 'mouth', phonetic: '/maʊθ/' });

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    const panel = await screen.findByRole('region', { name: 'Chỗ cần sửa' });
    expect(panel).toHaveTextContent('Thiếu âm cuối “th”');
    expect(panel).toHaveTextContent('/θ/: đặt đầu lưỡi giữa hai hàm răng');
    expect(panel.querySelector('mark')).toHaveTextContent('th');
  });

  it('đọc đúng mà máy ghi từ đồng âm thì hiện từ đang học và giải thích', async () => {
    installRecognizer([['to']]);
    setup({ prompt: 'two', expected: 'two' });

    await userEvent.click(screen.getByRole('button', { name: 'Bấm để nói' }));
    expect(await screen.findByText(/Chính xác/)).toHaveTextContent('Chính xác. Bạn nói: two');
    expect(
      screen.getByText('Máy ghi là “to”, đọc giống “two” nên vẫn tính đúng.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Chỗ cần sửa' })).not.toBeInTheDocument();
  });

  it('hiện phiên âm dưới từ khi thẻ có phiên âm', () => {
    render(
      <SpeakModeView
        question={{ ...question, phonetic: '/ˈæp.əl/' }}
        languages={{ term: 'en', definition: 'vi' }}
        onAnswer={vi.fn()}
      />,
    );

    expect(screen.getByText('/ˈæp.əl/')).toBeInTheDocument();
  });
});
