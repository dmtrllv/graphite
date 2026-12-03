import { assert } from "@graphite/utils";
import { createContext, createElement, useContext, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ProjectManagerWindow } from "./windows";
import { MenuBarView } from "./menubar/menubar-view";
import { Workspace } from "./layout/workspace";
import { Layout, WindowManager } from "./layout";
import { Menubar, MenuItem, MenuSeparator } from "./menubar/menubar";
import type { ProjectInfo } from "./project";
import { ActionManager, CloseProjectAction, OpenProjectSettingsAction, OpenSceneViewPortWindow } from "./actions";
import { ProjectManager } from "./project-manager";
import { Settings } from "./settings";
import { useEvent } from "./ui/hooks";
import { useObservable } from "@graphite/reactive";
import { ShortcutHandler } from "./actions/shortcut";
import { SaveProjectAction, SaveProjectAsAction, OpenProjectAction, OpenPreferencesAction, OpenSettingsAction, NewProjectAction } from "./actions";
import { WithActiveProject, RecentProjectMenuItem } from "./menubar/items";

import "./app.scss";

const AppContext = createContext<App | null>(null);

export const useApp = () => assert.notNull(useContext(AppContext));

export class App {
	public static readonly run = (root: HTMLElement) => {
		const app = new App();
		createRoot(root).render(createElement(() => app.render()));
	};

	public readonly menubar: Menubar<App>;

	public readonly settings = new Settings()
	public readonly layout = new Layout(null);
	public readonly windowManager = new WindowManager(this);

	public readonly actions = new ActionManager<App>(this, "app");
	private readonly shortcutHandler = new ShortcutHandler(this.actions);

	public readonly projectManager = new ProjectManager(this);

	public constructor() {
		this.menubar = this.createMenubar();

		if (this.settings.openLastProject && this.projectManager.lastActiveProject) {
			this.projectManager.load(this.projectManager.lastActiveProject);
			return;
		}

		this.windowManager.open(ProjectManagerWindow, {});
	}

	private createMenubar() {
		return new Menubar(this.actions, [
			new MenuItem("File", [
				new WithActiveProject(this.projectManager, "Save", SaveProjectAction),
				new WithActiveProject(this.projectManager, "Save as", SaveProjectAsAction),
				MenuSeparator,
				new MenuItem("Open", OpenProjectAction),
				new RecentProjectMenuItem(this.projectManager),
				new MenuItem("New Project", NewProjectAction),
				MenuSeparator,
				new MenuItem("Preferences", OpenPreferencesAction),
				new MenuItem("Settings", OpenSettingsAction),
				new WithActiveProject(this.projectManager, "Project Settings", OpenProjectSettingsAction),
				MenuSeparator,
				new WithActiveProject(this.projectManager, "Close", CloseProjectAction),
			]),
			new MenuItem("Edit", [
				new MenuItem("Undo", () => this.actions.undo()),
				new MenuItem("Redo", () => this.actions.redo()),
			]),
			new MenuItem("View", [
				new WithActiveProject(this.projectManager, "Scene View", OpenSceneViewPortWindow),
			]),
		])
	}

	private readonly render = () => {
		useObservable(this.settings);

		const fullscreenRef = useRef<HTMLDivElement>(null);

		const [isFullscreen, setFullscreen] = useState(false);

		useEvent("keydown", (e) => {
			if (e.key === "F11") {
				e.stopImmediatePropagation();
				e.preventDefault();
				if (document.fullscreenElement) {
					document.exitFullscreen();
				} else {
					fullscreenRef.current?.requestFullscreen();
				}
			}
		});

		useEffect(() => {
			const ref = fullscreenRef.current;

			if (!ref)
				return;

			const onFullscreenChange = () => {
				setFullscreen(!!document.fullscreenElement);
			};

			ref.addEventListener("fullscreenchange", onFullscreenChange);
			return () => ref.removeEventListener("fullscreenchange", onFullscreenChange);
		}, []);

		this.shortcutHandler.useEvents();

		return (
			<AppContext value={this}>
				<div className="app" ref={fullscreenRef}>
					<MenuBarView menubar={this.menubar} autoHide={this.settings.autoHideMenu || isFullscreen} />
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