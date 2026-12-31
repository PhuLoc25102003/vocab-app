interface PasteHintProps {
  keyboard: string;
  touch: string;
}

/** Hướng dẫn dán ảnh: máy tính nhắc Ctrl+V, màn hình cảm ứng có lời riêng. */
export function PasteHint({ keyboard, touch }: PasteHintProps) {
  return (
    <>
      <span className="pointer-coarse:hidden">{keyboard}</span>
      <span className="hidden pointer-coarse:inline">{touch}</span>
    </>
  );
}
