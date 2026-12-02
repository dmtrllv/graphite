import { OpenProjectSettingsAction } from "../../actions";
import type { App } from "../../app";
import type { ProjectManager } from "../../project-manager";
import { MenuItem } from "../menubar";
import { computed, observable } from "@graphite/reactive";
import type { ActionType } from "../../actions";


@observable
export class WithActiveProject extends MenuItem<App> {
	private readonly projectManager: ProjectManager;

	@computed
	public override get disabled() {
		return this.projectManager.activeProject === null;
	}

	public constructor(projectManager: ProjectManager, title: string, action: ActionType<App>) {
		super(title, action);
		this.projectManager = projectManager;
	}
}