//import { memo, useState } from "react";
//import { mapChildren } from "@utils";
//import type { ProjectManager, Settings } from "@editor";
//import { useObservable, useSubscribe } from "@reactive";
//import { Toggle } from "../../inputs/toggle";
//import { useEditor } from "../editor";

import { observable } from "@reactive";
import { Window } from "../layout";

//import "./styles/settings.scss";

//const Preferences = ({ settings }: { settings: Settings }) => {
//	const preferences = useObservable(settings.preferences);
//	const editor = useEditor();

//	useSubscribe(settings.preferences, () => {
//		const p = editor.projectManager.activeProject;
//		editor.settings.saveProjectSettings(p.info.name, p.settings);
//	});

//	return (
//		<>
//			<div className="input-field">
//				<Toggle label="Auto hide menubar" value={preferences.autoHideMenu} onChange={v => preferences.autoHideMenu = v} />
//			</div>
//			<div className="input-field">
//				<label>Accent color:</label>
//				<input type="color" value={preferences.accentColor} onChange={(e) => preferences.accentColor = e.target.value} />
//			</div>
//		</>
//	);
//};

//const Graph = ({ settings }: { settings: Settings }) => {
//	const graph = useObservable(settings.graph);
//	const editor = useEditor();

//	useSubscribe(graph, () => {
//		const p = editor.projectManager.activeProject;
//		editor.settings.saveProjectSettings(p.info.name, p.settings);
//	});

//	return (
//		<>
//			<div className="input-field">
//				<label>Line Width:</label>
//				<input value={graph.lineWidth} onChange={(e) => graph.lineWidth = +e.target.value} />
//			</div>
//			<div className="input-field">
//				<label>Curve:</label>
//				<input type="range" min={0} max={1} step={0.05} value={graph.curve} onChange={(e) => graph.curve = +e.target.value} />
//			</div>
//			<div className="input-field">
//				<label>Scalar color:</label>
//				<input type="color" value={graph.scalarColor} onChange={(e) => graph.scalarColor = e.target.value} />
//			</div>
//			<div className="input-field">
//				<label>Vector color:</label>
//				<input type="color" value={graph.vectorColor} onChange={(e) => graph.vectorColor = e.target.value} />
//			</div>
//		</>
//	);
//};

//const Keyboard = ({ settings }: { settings: Settings }) => {
//	const editor = useEditor();
//	const appSettings = useObservable(settings.app);

//	useSubscribe(appSettings, () => {
//		editor.settings.saveAppSettings();
//	}, { recursive: true });

//	return (
//		<>
//			<div className="input-field">
//				<Toggle label="Open last project" value={appSettings.openLastProjectOnStartup} onChange={v => appSettings.openLastProjectOnStartup = v} />
//			</div>
//		</>
//	);
//};

//const App = ({ settings }: { settings: Settings }) => {
//	const editor = useEditor();
//	const appSettings = useObservable(settings.app);

//	useSubscribe(appSettings, () => {
//		editor.settings.saveAppSettings();
//	}, { recursive: true });

//	return (
//		<>
//			<div className="input-field">
//				<Toggle label="Open last project" value={appSettings.openLastProjectOnStartup} onChange={v => appSettings.openLastProjectOnStartup = v} />
//			</div>
//		</>
//	);
//};

//const SETTINGS = {
//	Preferences,
//	Graph,
//	Keyboard,
//	App,
//} as const;

//export const SettingsView = memo(({ projectManager }: { projectManager: ProjectManager }) => {
//	const manager = useObservable(projectManager, { recursive: true });
//	const settings = manager.activeProject.settings;

//	const [active, setActive] = useState<keyof typeof SETTINGS>("Preferences");

//	const Component = SETTINGS[active];

//	return (
//		<div className="settings-view">
//			<div className="tabs">
//				{mapChildren(SETTINGS, (name) => (
//					<div key={name} className={`title ${active === name ? "active" : ""}`} onClick={() => setActive(name)}>
//						{name}
//					</div>
//				))}
//			</div>
//			<div className="tab">
//				<Component settings={settings} />
//			</div>
//		</div>
//	);
//});

@observable
export class SettingsWindow extends Window {
	@observable
	public override accessor title: string = "Settings";

	protected override render() {
		console.log(this.app.settings);
		return null;
	}
}