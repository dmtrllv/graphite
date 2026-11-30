import { Action } from "../../actions";
import { App } from "../../app";
import { ProjectManagerWindow, SaveProjectWindow } from "../../windows";

@Action.register(() => App, "save", { shortcut: ["Ctrl", "s"] })
export class SaveProjectAction extends Action<App> {
	public override exec(): void {
		this.target.projectManager.save();
	}
}

@Action.register(() => App, "save_as", { shortcut: ["Ctrl", "Shift", "s"] })
export class SaveProjectAsAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(SaveProjectWindow, {  });
	}
}

@Action.register(() => App, "open_project", { shortcut: ["Ctrl", "o"] })
export class OpenProjectAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(ProjectManagerWindow, {  });
	}
}

@Action.register(() => App, "new_project", { shortcut: ["Ctrl", "Shift", "n"] })
export class NewProjectAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(ProjectManagerWindow, { openSidebar: true });
	}
}

