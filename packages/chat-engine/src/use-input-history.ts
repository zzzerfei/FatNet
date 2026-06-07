import { useState, useCallback, useRef, useEffect } from 'react';

interface InputHistoryState {
  stack: string[];
  currentIndex: number;
  canUndo: boolean;
  canRedo: boolean;
}

const MAX_HISTORY = 20;

/**
 * 输入框 undo/redo 历史管理
 * - pushState(text): 记录新状态
 * - undo(): 回退到上一个状态
 * - redo(): 前进到下一个状态
 * - clear(): 清空历史
 * - undo 后做新操作 → 清空 redo 栈
 */
export function useInputHistory(initialText: string = '') {
  const [state, setState] = useState<InputHistoryState>({
    stack: [initialText],
    currentIndex: 0,
    canUndo: false,
    canRedo: false,
  });

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 截断栈，确保不超过 MAX_HISTORY
  const trimStack = useCallback((stack: string[], index: number) => {
    let trimmed = stack;
    let adjustedIndex = index;
    // 丢弃旧记录：保留 index 附近的最近条目
    while (trimmed.length > MAX_HISTORY) {
      if (adjustedIndex > 0) {
        trimmed = trimmed.slice(1);
        adjustedIndex--;
      } else {
        trimmed = trimmed.slice(0, -1);
      }
    }
    return { stack: trimmed, index: adjustedIndex };
  }, []);

  const pushState = useCallback((text: string) => {
    setState((prev) => {
      // 同文本不重复记录
      if (prev.stack[prev.currentIndex] === text) return prev;

      // 截断 redo 栈（当前位置之后的内容丢弃）
      const newStack = prev.stack.slice(0, prev.currentIndex + 1);
      newStack.push(text);

      const { stack, index } = trimStack(newStack, newStack.length - 1);
      return {
        stack,
        currentIndex: index,
        canUndo: index > 0,
        canRedo: false,
      };
    });
  }, [trimStack]);

  // 带 debounce 的 push（用于手动输入）
  const pushStateDebounced = useCallback((text: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      pushState(text);
    }, 500);
  }, [pushState]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const undo = useCallback((): string | null => {
    let result: string | null = null;
    setState((prev) => {
      if (prev.currentIndex <= 0) return prev;
      const newIndex = prev.currentIndex - 1;
      result = prev.stack[newIndex];
      return {
        stack: prev.stack,
        currentIndex: newIndex,
        canUndo: newIndex > 0,
        canRedo: true,
      };
    });
    return result;
  }, []);

  const redo = useCallback((): string | null => {
    let result: string | null = null;
    setState((prev) => {
      if (prev.currentIndex >= prev.stack.length - 1) return prev;
      const newIndex = prev.currentIndex + 1;
      result = prev.stack[newIndex];
      return {
        stack: prev.stack,
        currentIndex: newIndex,
        canUndo: true,
        canRedo: newIndex < prev.stack.length - 1,
      };
    });
    return result;
  }, []);

  const clear = useCallback(() => {
    setState({
      stack: [''],
      currentIndex: 0,
      canUndo: false,
      canRedo: false,
    });
  }, []);

  const currentText = state.stack[state.currentIndex];

  return {
    currentText,
    canUndo: state.canUndo,
    canRedo: state.canRedo,
    pushState,
    pushStateDebounced,
    undo,
    redo,
    clear,
  };
}
