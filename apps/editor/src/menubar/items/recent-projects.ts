import type { App } from "../../app";
import type { ProjectManager } from "../../project-manager";
import { MenuItem, type MenuItemChild } from "../menubar";
import { computed, observable } from "@graphite/reactive";

@observable
export class RecentProjectMenuItem extends MenuItem<App> {
	private readonly projectManager: ProjectManager;

	@computed
	public override get children(): MenuItemChild<App>[] {
		return this.projectManager.projects.map(project => new MenuItem(project.name, () => this.projectManager.load(project.id)));
	}

	public constructor(projectManager: ProjectManager) {
		super("Open Recent", []);
		this.projectManager = projectManager;
	}
}