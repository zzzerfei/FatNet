import { useState, useEffect, useRef, memo } from 'react';

/**
 * 打字机文本组件
 *
 * 逐字显示文本，标点处停顿更久，随机思考停顿模拟真人打字效果。
 */

interface TypewriterTextProps {
  text: string;
  speed?: number;         // 每个字符的间隔（ms）
  punctuationPause?: number; // 标点停顿额外时间（ms）
  thinkChance?: number;   // 思考停顿概率（0-1）
  thinkPause?: number;    // 思考停顿时间（ms）
  className?: string;
  onComplete?: () => void;
}

function TypewriterTextBase({
  text,
  speed = 40,
  punctuationPause = 120,
  thinkChance = 0.06,
  thinkPause = 300,
  className,
  onComplete,
}: TypewriterTextProps) {
  const [displayed, setDisplayed] = useState('');
  const indexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    indexRef.current = 0;
    setDisplayed('');

    const tick = () => {
      if (indexRef.current >= text.length) {
        onCompleteRef.current?.();
        return;
      }

      const char = text[indexRef.current];
      indexRef.current += 1;
      setDisplayed(text.slice(0, indexRef.current));

      let delay = speed;
      // 标点停顿
      if ('，。！？、；：…—'.includes(char)) {
        delay += punctuationPause;
      }
      // 随机思考停顿
      if (Math.random() < thinkChance) {
        delay += thinkPause;
      }

      timerRef.current = setTimeout(tick, delay);
    };

    timerRef.current = setTimeout(tick, speed);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [text, speed, punctuationPause, thinkChance, thinkPause]);

  return (
    <span className={className}>
      {displayed}
      {displayed.length < text.length && <span className="chat-cursor" />}
    </span>
  );
}

export const TypewriterText = memo(TypewriterTextBase);
