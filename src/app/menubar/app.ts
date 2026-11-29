import { Menubar, MenuItem, MenuSeparator } from "./menubar";
import { ProjectManagerWindow, SaveProjectWindow } from "../windows";
import { RecentProjectMenuItem } from "./recent-projects";
import { SettingsWindow } from "../windows/settings";
import type { App } from "../app";

export const createAppMenubar = ({ projectManager, windowManager, actions, editor }: App) => new Menubar([
	new MenuItem("File", [
		new MenuItem("New Project", () => { }),
		MenuSeparator,
		new MenuItem("Save", () => projectManager.save()),
		new MenuItem("Save As", () => windowManager.open(SaveProjectWindow, {})),
		MenuSeparator,
		new MenuItem("Open", () => windowManager.open(ProjectManagerWindow, {})),
		new RecentProjectMenuItem(projectManager),
		MenuSeparator,
		new MenuItem("Preferences", () => windowManager.open(SettingsWindow, { tab: "Preferences" })),
		new MenuItem("Settings", () => windowManager.open(SettingsWindow, { tab: "App" }))
	]),
	new MenuItem("Edit", [
		new MenuItem("Undo", () => actions.undo()),
		new MenuItem("Redo", () => actions.redo()),
	]),
	new MenuItem("View", [
		new MenuItem("World Graph", () => {
			projectManager.loadedProject && editor.openGraph(projectManager.loadedProject.graphs.world);
		}),
	]),
]);