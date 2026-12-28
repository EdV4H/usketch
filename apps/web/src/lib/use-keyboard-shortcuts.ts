import type { AppInstance } from "@edv4h/usketch-core";
import { useEffect } from "react";

const PRESENTATION_PLUGIN_ID = "presentation";

/**
 * ツールショートカットとキーボードショートカット（どちらも app.keymap に登録済み）を
 * 処理するhook。
 * app.tsx と community.tsx で共通利用。
 * `presenting=true`（発表モード中）は、発表のキー（次へ・終了など）だけを通す。
 */
export function useKeyboardShortcuts(app: AppInstance | null, presenting = false) {
	useEffect(() => {
		if (!app) return;

		const handleKeyDown = (e: KeyboardEvent) => {
			const tag = (e.target as HTMLElement)?.tagName;
			const isInput =
				tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;

			// Escape はテキスト入力中でも通す（入力欄からblurしてツールをselectに戻す）
			if (e.key === "Escape" && isInput) {
				(e.target as HTMLElement)?.blur();
				if (presenting) return;
				app.shortcuts.handleKeyDown(e);
				return;
			}

			// テキスト入力中はそれ以外のショートカットを無視
			if (isInput) {
				return;
			}
			if (presenting && app.keymap.resolve(e)?.pluginId !== PRESENTATION_PLUGIN_ID) return;
			// ツールのショートカット（ToolDefinition.shortcut）もキーマップに入っているので、
			// 同じキーの重なりは keymap が when / priority / プラグイン順で 1 つに決める。
			app.shortcuts.handleKeyDown(e);
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [app, presenting]);
}
