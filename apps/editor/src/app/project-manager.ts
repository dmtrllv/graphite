import { computed, observable } from "@reactive";
import { Project, ProjectInfo } from "./project";
import { Graphite } from "@graphite";
import type { App } from "./app";
import { arrayOf, synced } from "./storage";
import type { UUID } from "@utils";
import { ProjectManagerWindow } from "./windows";
import { GraphEditorWindow } from "@editor/graph/graph-editor-window";

@observable
export class ProjectManager {
	public readonly app: App;

	@synced(arrayOf(ProjectInfo))
	private accessor _projects: Readonly<ProjectInfo>[] = [];

	public get projects(): Readonly<ProjectInfo>[] {
		return [...this._projects];
	}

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

	public save(project: Project | null = this._activeProject) {
		if (!project)
			return false;

		return false;
	}

	public saveAs(_name: string, project: Project | null = this._activeProject): boolean {
		if (!project)
			return false;

		return false;
	}

	public async load(id: UUID): Promise<Project | null> {
		const info = this._projects.find(p => p.id === id);

		if (!info)
			return null;

		if (info.id === this._activeProject?.info.id)
			return this._activeProject;

		const graphs = await Graphite.init(info.name);
		const project = new Project(info, graphs);

		this.app.windowManager.closeAll(true);

		const projects = [...this._projects];
		const index = projects.indexOf(info);
		projects.splice(index, 1);
		this._projects = [info, ...projects];

		this._activeProject = project;

		document.title = `${info.name} - Graphite`;

		this.app.editor.openGraph(project.graphs.world);

		return project;
	}

	public async create(name: string, load: boolean = true): Promise<boolean> {
		if (this._projects.find(p => p.name === name))
			return false;

		const info = ProjectInfo.create(name);
		this._projects = [info, ...this._projects];

		if (load)
			return this.load(info.id).then(r => !!r);

		return true;
	}

	public async delete(id: UUID) {
		const project = this._projects.find(p => p.id === id);

		if (!project)
			return false;

		if (!await this.app.windowManager.confirm(`Are you sure you want to delete ${project.name}?`))
			return false;

		const index = this._projects.indexOf(project);

		if (index > -1) {
			const projects = [...this._projects];
			projects.splice(index, 1);
			this._projects = projects;

			if (this._activeProject?.info === project) {
				this._activeProject = null
				this.app.windowManager.closeAll(GraphEditorWindow, true);
				this.app.windowManager.open(ProjectManagerWindow, {});
			}

			return true;
		}

		return false;
	}
}