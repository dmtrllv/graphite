import { computed, observable } from "@reactive";
import { Project, ProjectInfo } from "./project";
import { Graphite } from "@graphite";
import type { App } from "./app";
import { arrayOf, synced } from "./storage";
import { GraphEditorWindow } from "@editor/graph/editor-view";

@observable
export class ProjectManager {
	public readonly app: App;

	@synced(arrayOf(ProjectInfo))
	public accessor projects: Readonly<ProjectInfo>[] = [];

	@observable
	private accessor _activeProject: Project | null = null;

	@computed
	public get loadedProject() {
		return this._activeProject;
	}

	@computed
	public get isLoading() {
		return this._activeProject === null;
	}

	public constructor(app: App) {
		this.app = app;
	}

	public save() {

	}

	public saveAs(_name: string) {

	}

	public async load(name: string): Promise<Project | null> {
		const info = this.projects.find(p => p.name === name);
		if (!info)
			return null;
		const graphs = await Graphite.init(name);
		const project = new Project(info, graphs);
		this.app.windowManager.closeAll(true);
		this._activeProject = project;
		document.title = `${name} - Graphite`;
		this.app.editor.openGraph(project.graphs.world);
		return project;
	}

	public async create(name: string, load: boolean = true): Promise<boolean> {
		if (this.projects.find(p => p.name === name))
			return false;

		this.projects = [ProjectInfo.create(name), ...this.projects];

		if (load)
			return this.load(name).then(r => !!r);

		return true;
	}
}