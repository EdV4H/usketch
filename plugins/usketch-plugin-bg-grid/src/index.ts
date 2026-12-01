export const PLUGIN_NAME = "usketch-plugin-bg-grid" as const;
export { renderGridExportBackground } from "./export-background.js";
export {
	createGridBgPlugin,
	GRID_STYLE_TARGET,
	type GridBgApi,
	type GridBgPluginOptions,
	gridBgService,
} from "./plugin.js";
