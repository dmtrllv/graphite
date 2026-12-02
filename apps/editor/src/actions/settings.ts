import { Action } from ".";
import { App } from "../app";
import { ProjectSettingsWindow, SettingsWindow } from "../windows/settings";

@Action.register(() => App, "app_settings", { shortcut: ["Ctrl", "Comma"] })
export class OpenSettingsAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(SettingsWindow, { tab: "App" });
	}
}

@Action.register(() => App, "preferences", { shortcut: ["Ctrl", "Shift", "Comma"] })
export class OpenPreferencesAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(SettingsWindow, { tab: "Preferences" });
	}
}

@Action.register(() => App, "project-settings", { shortcut: ["Ctrl", "Shift", "Alt", "Comma"] })
export class OpenProjectSettingsAction extends Action<App> {
	public override exec(): void {
		if (this.target.projectManager.activeProject !== null)
			this.target.windowManager.open(ProjectSettingsWindow, {});
	}
}

