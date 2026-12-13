import { useState, useCallback } from "react";
import type { GroceryItem } from "../types";
import { useGrocery } from "../context/GroceryContext";
import { guessCategory } from "../utils/autoCategory";

/** 追加できなかったときのエラー。action があれば、エラーの横にボタンとして出す */
export interface AddError {
  message: string;
  action?: { label: string; run: () => void };
}

interface UseEditingNewItemOptions {
  addItem: (name: string, category?: string, ...rest: (string | undefined)[]) => number;
  /** Extra args to pass after category when adding */
  extraAddArgs?: (string | undefined)[];
  /** Items in the current list, to check for same-list duplicates */
  currentItems?: GroceryItem[];
  /** Items in the OTHER list, to check for duplicates */
  otherItems?: GroceryItem[];
  /** Move an item from the other list to this list */
  moveFromOther?: (id: number) => void;
  /** Show toast notification */
  showToast?: (message: string, icon: string) => void;
  /** 選択中のタブ（店・保管場所）に表示されるアイテムか。省略時はすべて表示されている扱い */
  isInCurrentTab?: (item: GroceryItem) => boolean;
  /** アイテムがどのタブにあるか（「🛒 スーパー」など） */
  describeTab?: (item: GroceryItem) => string;
  /** アイテムを選択中のタブに移す */
  moveToCurrentTab?: (item: GroceryItem) => void;
  /** 移すボタンの文言（「ホームセンターに移動」など） */
  moveToCurrentTabLabel?: string;
}

export function useEditingNewItem({
  addItem,
  extraAddArgs = [],
  currentItems,
  otherItems,
  moveFromOther,
  showToast,
  isInCurrentTab,
  describeTab,
  moveToCurrentTab,
  moveToCurrentTabLabel = "ここに移動",
}: UseEditingNewItemOptions) {
  const { categories } = useGrocery();
  const [editingNewCategory, setEditingNewCategory] = useState<string | null>(null);
  /**
   * Dock の上の入力欄を開いているか。こちらはカテゴリ未指定で、閉じるボタンを押すまで開いたままにし、
   * 続けて何個でも追加できるようにする
   */
  const [atDock, setAtDock] = useState(false);

  /** カテゴリの＋から、リストの中に入力欄を開く */
  const handleAdd = useCallback(
    (category: string) => {
      // リストの中で入力中なら何もしない。Dock の上の入力欄が開いていれば、そちらを閉じてリストの中に移る
      if (editingNewCategory !== null && !atDock) return;
      setAtDock(false);
      setEditingNewCategory(category);
    },
    [editingNewCategory, atDock],
  );

  /** Dock の上の入力欄を開く。リストの中で入力中なら、そちらはやめる */
  const openAtDock = useCallback(() => {
    setAtDock(true);
    setEditingNewCategory("");
  }, []);

  /** 追加し終えたとき。Dock の上の入力欄は開いたままにする */
  const finish = useCallback(() => {
    if (!atDock) setEditingNewCategory(null);
  }, [atDock]);

  const handleEditComplete = useCallback(
    (name: string): AddError | null => {
      // Check if an item with the same name already exists in the current list
      const duplicate = currentItems?.find((item) => item.name.toLowerCase() === name.toLowerCase());
      if (duplicate) {
        // 別のタブにあって今のタブでは見えていないなら、どこにあるかを出して移せるようにする
        if (isInCurrentTab && !isInCurrentTab(duplicate) && describeTab && moveToCurrentTab) {
          return {
            message: `${describeTab(duplicate)}にあります`,
            action: {
              label: moveToCurrentTabLabel,
              run: () => {
                moveToCurrentTab(duplicate);
                finish();
              },
            },
          };
        }
        const message = "既にリストに存在するアイテム";
        showToast?.(message, "mdi:alert-circle-outline");
        return { message };
      }
      // Check if an item with the same name exists in the other list
      if (otherItems && moveFromOther) {
        const existing = otherItems.find((item) => item.name.toLowerCase() === name.toLowerCase());
        if (existing) {
          moveFromOther(existing.id);
          finish();
          return null;
        }
      }
      // カテゴリ未指定（その他／Dock の上の入力欄）のときだけ、名前から自動設定する
      const category = editingNewCategory || guessCategory(name, categories);
      addItem(name, category, ...extraAddArgs);
      finish();
      return null;
    },
    [
      addItem,
      editingNewCategory,
      extraAddArgs,
      currentItems,
      otherItems,
      moveFromOther,
      showToast,
      categories,
      isInCurrentTab,
      describeTab,
      moveToCurrentTab,
      moveToCurrentTabLabel,
      finish,
    ],
  );

  const handleEditCancel = useCallback(() => {
    setEditingNewCategory(null);
  }, []);

  const editingAtDock = editingNewCategory !== null && atDock;

  return { editingNewCategory, editingAtDock, handleAdd, openAtDock, handleEditComplete, handleEditCancel };
}
