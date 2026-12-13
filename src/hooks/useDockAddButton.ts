import { useEffect, useSyncExternalStore } from "react";

/**
 * Dock のすぐ上にある入力欄の開閉ボタン・入力欄と、表示中のリスト画面（買い物・なくなった）をつなぐ。
 * ボタンと入力欄の置き場所は App 側にあり、追加の処理は各画面にあるので、画面が自分の処理と開閉の状態を登録しておく
 */
interface DockAddHandler {
  /** Dock の上の入力欄が開いているか */
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

let handler: DockAddHandler | null = null;
/** メモ画面で押されたときに、移動先の画面が開いたらすぐ追加を始めるための印 */
let pending = false;
/** Dock の上で入力欄を入れる場所（App 側で置き、リスト画面からポータルで入れる） */
let slot: HTMLElement | null = null;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((l) => l());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getIsOpen = () => handler?.isOpen ?? false;
const getSlot = () => slot;

/** リスト画面で呼び、開閉ボタンが押されたときの処理と、入力欄の開閉状態を登録する */
export function useDockAddHandler({ isOpen, open, close }: DockAddHandler) {
  useEffect(() => {
    const current = { isOpen, open, close };
    handler = current;
    notify();
    if (pending) {
      pending = false;
      if (!isOpen) open();
    }
    return () => {
      if (handler === current) {
        handler = null;
        notify();
      }
    };
  }, [isOpen, open, close]);
}

/** Dock の上の入力欄が開いているか */
export function useDockAddIsOpen() {
  return useSyncExternalStore(subscribe, getIsOpen);
}

/** App 側で、入力欄を入れる場所の要素を登録する（ref に渡す） */
export function setDockInputSlot(el: HTMLElement | null) {
  if (slot === el) return;
  slot = el;
  notify();
}

/** リスト画面側で、入力欄を入れる場所を受け取る */
export function useDockInputSlot() {
  return useSyncExternalStore(subscribe, getSlot);
}

/** 開閉ボタンから呼ぶ。開いていれば閉じ、閉じていれば開く。登録済みの画面がなければ、次に開いた画面で開く */
export function toggleDockAdd() {
  if (!handler) {
    pending = true;
    return;
  }
  if (handler.isOpen) handler.close();
  else handler.open();
}
