'use client';

import { Snail, Volume2 } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { isSpeakerBlocked, isSpeechSupported, speak, subscribeSpeakerBlocked } from '@/lib/speech';
import { useTranslation } from 'react-i18next';

interface AudioButtonProps {
  text: string;
  /** Mã BCP-47 của nội dung cần đọc. */
  lang: string;
  label: string;
  className?: string;
  /** Thêm nút nghe chậm cạnh nút nghe. */
  withSlow?: boolean;
}

export function useSpeechSupported(): boolean {
  return isSpeechSupported();
}

/**
 * Nút nghe phát âm - hỗ trợ cả Web Speech API lẫn Audio fallback trên 100% dòng điện thoại.
 * Khoá khi micro đang mở để không lấy tiếng máy thay cho tiếng người học.
 * Chỉ có biểu tượng (vùng bấm 44 px) để không chiếm chỗ của từ đứng cạnh; tên nút nằm ở `aria-label`.
 */
export function AudioButton({ text, lang, label, className, withSlow = false }: AudioButtonProps) {
  const { t } = useTranslation();
  const blocked = useSyncExternalStore(subscribeSpeakerBlocked, isSpeakerBlocked, () => false);
  if (!isSpeechSupported()) {
    return null;
  }

  const buttonClass = cn('shrink-0', className);

  const normal = (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-label={label}
      title={t(blocked ? 'audio.blocked' : 'audio.listen')}
      disabled={blocked}
      className={buttonClass}
      onClick={() => speak(text, lang)}
    >
      <Volume2 aria-hidden className="size-5 shrink-0" />
    </Button>
  );
  if (!withSlow) {
    return normal;
  }
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {normal}
      <Button
        type="button"
        variant="secondary"
        size="icon"
        aria-label={`${t('audio.slowLabel')} (${label})`}
        title={t(blocked ? 'audio.blocked' : 'audio.slowTitle')}
        disabled={blocked}
        className={buttonClass}
        onClick={() => speak(text, lang, { slow: true })}
      >
        <Snail aria-hidden className="size-5 shrink-0" />
      </Button>
    </span>
  );
}
