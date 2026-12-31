'use client';

import { useEffect, useRef, useState } from 'react';
import { listenOnce, ListenError, type ListenFailure } from '@/lib/speech-recognition';

/**
 * Nghe liên tục cho kiểu Nói của Mưa từ: gọi `listenOnce` lặp lại khi đang chơi, mỗi lần nghe được
 * thì đưa mọi câu nhận dạng (câu chắc nhất trước) cho trò chơi. Im lặng thì nghe tiếp. Lỗi tạm
 * (mạng chập chờn, bộ nhận tự ngắt) thì nghỉ một nhịp rồi nghe lại; bị chặn micro, trình duyệt không
 * hỗ trợ hoặc lỗi liên tiếp nhiều lần thì dừng và báo lỗi để người học chuyển sang kiểu Gõ.
 */
/** Số lần lỗi tạm liên tiếp trước khi bỏ cuộc. */
const MAX_FAILURES_IN_A_ROW = 3;
const RETRY_DELAY_MS = 400;

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

export function useSpeechInput({
  active,
  lang,
  onTranscripts,
}: {
  active: boolean;
  lang: string;
  onTranscripts: (transcripts: string[]) => void;
}) {
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [error, setError] = useState<ListenFailure | null>(null);
  const handler = useRef(onTranscripts);
  useEffect(() => {
    handler.current = onTranscripts;
  }, [onTranscripts]);

  useEffect(() => {
    if (!active || error) return;
    const controller = new AbortController();
    let stopped = false;
    let failures = 0;
    const run = async () => {
      while (!stopped) {
        setListening(true);
        try {
          const transcripts = await listenOnce(lang, { signal: controller.signal });
          failures = 0;
          setHeard(transcripts[0] ?? '');
          handler.current(transcripts);
        } catch (caught) {
          const reason = caught instanceof ListenError ? caught.reason : 'failed';
          if (reason === 'aborted') break;
          if (reason === 'no-speech') {
            failures = 0;
            continue;
          }
          failures += 1;
          if (reason !== 'failed' || failures >= MAX_FAILURES_IN_A_ROW) {
            setError(reason);
            break;
          }
          await pause(RETRY_DELAY_MS, controller.signal);
        }
      }
      setListening(false);
    };
    void run();
    return () => {
      stopped = true;
      controller.abort();
    };
  }, [active, error, lang]);

  return { listening: active && listening, heard, error };
}
