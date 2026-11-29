import { assert } from "@utils";
import { createContext, createElement, useContext } from "react";
import { createRoot } from "react-dom/client";
import { ProjectManagerWindow } from "./windows";
import { createAppMenubar } from "./menubar/app";
import { MenuBarView } from "./menubar/menubar-view";
import { Workspace } from "./layout/workspace";
import { Layout, WindowManager } from "./layout";
import type { Menubar } from "./menubar/menubar";
import type { ProjectInfo } from "./project";
import { ActionManager } from "./actions";
import { ProjectManager } from "./project-manager";
import { Settings } from "./settings";
import { Editor } from "@editor/editor";
import { useObservable } from "@reactive";

import "./app.scss";

const AppContext = createContext<App | null>(null);

export const useApp = () => assert.notNull(useContext(AppContext));

export class App {
	public static readonly run = (root: HTMLElement) => {
		const app = new App();
		createRoot(root).render(createElement(() => app.render()));
	};

	public readonly menubar: Menubar;

	public readonly settings = new Settings()
	public readonly layout = new Layout(null);
	public readonly windowManager = new WindowManager(this);

	public readonly actions = new ActionManager(this);
	public readonly projectManager = new ProjectManager(this);
	public readonly editor = new Editor(this);

	private constructor() {
		this.menubar = createAppMenubar(this);

		if (this.settings.openLastProject) {
			const firstProject = this.projectManager.projects[0];
			if (firstProject) {
				this.projectManager.load(firstProject.id);
				return;
			}
		}

		this.windowManager.open(ProjectManagerWindow, {});
	}

	private readonly render = () => {
		useObservable(this.settings);
		return (
			<AppContext value={this}>
				<div className="app">
					<MenuBarView menubar={this.menubar} autoHide={this.settings.autoHideMenu} />
					<div className="editor">
						<Workspace app={this} />
					</div>
				</div>
			</AppContext>
		);
	}
}

export type AppStorage = {
	readonly savedProjects: ProjectInfo[];
};