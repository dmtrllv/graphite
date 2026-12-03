import { SceneViewport } from "@graphite/editor";
import { Action } from ".";
import { App } from "../app";
import { ProjectManagerWindow, SaveProjectWindow } from "../windows";
import { SceneViewportWindow } from "../windows/scene-viewport";

@Action.register(() => App, "save", { shortcut: ["Ctrl", "s"] })
export class SaveProjectAction extends Action<App> {
	public override exec(): void {
		this.target.projectManager.save();
	}
}

@Action.register(() => App, "save_as", { shortcut: ["Ctrl", "Shift", "s"] })
export class SaveProjectAsAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(SaveProjectWindow, {});
	}
}

@Action.register(() => App, "open_project", { shortcut: ["Ctrl", "o"] })
export class OpenProjectAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(ProjectManagerWindow, {});
	}
}

@Action.register(() => App, "new_project", { shortcut: ["Ctrl", "Shift", "n"] })
export class NewProjectAction extends Action<App> {
	public override exec(): void {
		this.target.windowManager.open(ProjectManagerWindow, { openSidebar: true });
	}
}
@Action.register(() => App, "close_project")
export class CloseProjectAction extends Action<App> {
	public override exec(): void {
		this.target.projectManager.close();
	}
}

@Action.register(() => App, "open_scene_view")
export class OpenSceneViewPortWindow extends Action<App> {
	public override exec(): void {
		const project = this.target.projectManager.activeProject;
		if (project !== null) {
			const viewport = project.editor.engine.getSubsystem(SceneViewport);
			this.target.windowManager.open(SceneViewportWindow, { viewport, docked: true });
		}
	}
}

