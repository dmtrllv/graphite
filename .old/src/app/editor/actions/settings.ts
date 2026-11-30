import { Action } from "../../actions";
import { App } from "../../app";
import { SettingsWindow } from "../../windows/settings";

@Action.register(() => App, "new_project", { shortcut: ["Ctrl", "Comma"] })
export class OpenSettingsAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(SettingsWindow, { tab: "App" });
	}
}

@Action.register(() => App, "new_project", { shortcut: ["Ctrl", "Shift", "Comma"] })
export class OpenPreferencesAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(SettingsWindow, { tab: "Preferences" });
	}
}

