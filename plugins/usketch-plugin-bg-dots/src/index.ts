export const PLUGIN_NAME = "usketch-plugin-bg-dots" as const;
export { renderDotsExportBackground } from "./export-background.js";
export {
	createDotsBgPlugin,
	DOTS_STYLE_TARGET,
	type DotsBgApi,
	type DotsBgPluginOptions,
	dotsBgService,
} from "./plugin.js";
