import { computed, observable, sync } from "@graphite/reactive";
import { Editor, Project, ProjectInfo, SceneViewport } from "@graphite/editor";
import type { App } from "./app";
import { arrayOf, type UUID } from "@graphite/utils";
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
	private accessor _activeProject: LoadedProject | null = null;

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

	public save() {
		if (!this._activeProject)
			return false;

		return false;
	}

	public saveAs(_name: string): boolean {
		if (!this._activeProject)
			return false;

		return false;
	}

	public async open(id: UUID): Promise<LoadedProject | null> {
		const info = this._savedProjects.find(p => p.id === id);

		if (!info)
			return null;

		if (info.id === this._activeProject?.project.info.id)
			return this._activeProject;

		this.app.windowManager.closeAll(true);

		const prevEditor = this._activeProject?.editor;
		if (prevEditor)
			prevEditor.stop().then(() => prevEditor.dispose())

		const project = new Project(info);

		const projects = [...this._savedProjects];
		const index = projects.indexOf(info);
		projects.splice(index, 1);
		this._savedProjects = [info, ...projects];
		this._lastActiveProject = info.id;

		document.title = `Loading ${info.name}...`;

		this._activeProject = {
			project,
			editor: new Editor(project)
		};

		await this._activeProject.editor.initialize();

		document.title = `${info.name} - Graphite`;

		this._activeProject.editor.start();

		const viewport = this._activeProject.editor.engine.getSubsystem(SceneViewport);
		this.app.windowManager.open(SceneViewportWindow, { viewport, docked: true });


		return this._activeProject;
	}

	public close() {
		const project = this._activeProject;
		if (project) {
			this.app.windowManager.closeAll(true);

			const editor = project.editor;
			if (editor)
				editor.stop().then(() => editor.dispose())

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
			return this.open(info.id).then(r => !!r);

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

			if (this._activeProject?.project.info.id === project.id)
				this.close();

			return true;
		}

		return false;
	}
}

export type LoadedProject = {
	readonly project: Project;
	readonly editor: Editor;
};