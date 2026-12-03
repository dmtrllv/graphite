import { computed, observable } from "@graphite/reactive";
import { Project, ProjectInfo } from "./project";
import type { App } from "./app";
import { arrayOf, sync } from "./storage";
import type { UUID } from "@graphite/utils";
import { ProjectManagerWindow } from "./windows";
import { SceneViewportWindow } from "./windows/scene-viewport";

@observable
export class ProjectManager {
	public readonly app: App;

	@sync(arrayOf(ProjectInfo), "app.saved_projects")
	private accessor _savedProjects: Readonly<ProjectInfo>[] = [];
	
	@sync(String, "app.last_active_project")
	private accessor _lastActiveProject: UUID | null = null;
	
	public get lastActiveProject() {
		return this._lastActiveProject;
	};

	public get projects(): Readonly<ProjectInfo>[] {
		return [...this._savedProjects];
	}

	@observable
	private accessor _activeProject: Project | null = null;

	@computed
	public get activeProject() {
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
		const info = this._savedProjects.find(p => p.id === id);

		if (!info)
			return null;

		if (info.id === this._activeProject?.info.id)
			return this._activeProject;

		this.app.windowManager.closeAll(true);

		if (this._activeProject)
			await this._activeProject.dispose();

		const project = new Project(info);

		const projects = [...this._savedProjects];
		const index = projects.indexOf(info);
		projects.splice(index, 1);
		this._savedProjects = [info, ...projects];
		this._lastActiveProject = info.id;

		this._activeProject = project;

		document.title = `${info.name} - Graphite`;

		await project.initialize();

		this.app.windowManager.open(SceneViewportWindow, { project, docked: true });

		return project;
	}

	public close() {
		if (this.activeProject) {
			this.app.windowManager.closeAll(true);
			this.activeProject.dispose();
			this._activeProject = null;
			this._lastActiveProject = null;
			this.app.windowManager.open(ProjectManagerWindow, {});
		}
	}

	public async create(name: string, load: boolean = true): Promise<boolean> {
		if (this._savedProjects.find(p => p.name === name))
			return false;

		const info = new ProjectInfo(name);
		this._savedProjects = [info, ...this._savedProjects];

		if (load)
			return this.load(info.id).then(r => !!r);

		return true;
	}

	public async delete(id: UUID) {
		const project = this._savedProjects.find(p => p.id === id);

		if (!project)
			return false;

		if (!await this.app.windowManager.confirm(`Are you sure you want to delete ${project.name}?`))
			return false;

		const index = this._savedProjects.indexOf(project);

		if (index > -1) {
			const projects = [...this._savedProjects];
			projects.splice(index, 1);
			this._savedProjects = projects;

			if (this._activeProject?.info === project)
				this.close();

			return true;
		}

		return false;
	}
}