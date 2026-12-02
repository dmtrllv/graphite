import { mapChildren } from "@graphite/utils";
import { observable, useObservable } from "@graphite/reactive";
import { Window } from "../layout";
import type { Settings } from "../settings";
import { NumberInput, Toggle } from "../ui/inputs";
import { useEffect } from "react";
import { Subsystem, type SubsystemConfig } from "@graphite/core";
import type { Project } from "../project";
import { TextInput } from "../ui/inputs/text";

import "./styles/settings.scss";

const Preferences = ({ }: { settings: Settings }) => {
	return (
		<>
			<div className="input-field">

			</div>
		</>
	);
};


const Keyboard = ({ }: { settings: Settings }) => {

	return (
		<>
			<div className="input-field">

			</div>
		</>
	);
};

const App = ({ settings }: { settings: Settings }) => {
	return (
		<>
			<div className="input-field">
				<Toggle label="Open last project" value={settings.openLastProject} onChange={v => settings.openLastProject = v} />
			</div>
			<div className="input-field">
				<Toggle label="Auto hide menubar" value={settings.autoHideMenu} onChange={v => settings.autoHideMenu = v} />
			</div>
		</>
	);
};

const SETTINGS = {
	Preferences,
	Keyboard,
	App,
} as const;

type SettingsWindowProps = { tab: keyof (typeof SETTINGS) };

@observable
export class SettingsWindow extends Window<SettingsWindowProps> {
	@observable
	public override accessor title: string = "Settings";

	protected override render({ tab }: SettingsWindowProps) {
		const Component = SETTINGS[tab!];

		this.useTitle(`Settings - ${tab}`);

		return (
			<div className="settings-view">
				<div className="tabs">
					{mapChildren(SETTINGS, (_, name) => (
						<div className={`title ${tab === name ? "active" : ""}`} onClick={() => this.setProps({ tab: name })}>
							{name}
						</div>
					))}
				</div>
				<div className="tab">
					<Component settings={this.app.settings} />
				</div>
			</div>
		);
	}
}

@observable
export class ProjectSettingsWindow extends Window<{}> {
	@observable
	public override accessor title: string = "Project Settings";

	protected override render({ }: {}) {
		useObservable(this.app.projectManager);

		useEffect(() => {
			if (this.app.projectManager.loadedProject === null)
				return this.close();
		}, [this.app.projectManager.loadedProject]);

		const project = this.app.projectManager.loadedProject;

		if (!project)
			return null;

		return (
			<div className="settings-view">
				<div className="tabs">
					<div className={`title active`} onClick={() => this.setProps({ tab: name })}>
						Subsystems
					</div>
				</div>
				<div className="tab">
					{mapChildren(project.settings.subsystems, (config, id) => <SubsystemSettings project={project} id={id} config={config} />)}
				</div>
			</div>
		);
	}
}

export const SubsystemSettings = ({ id, config, project }: { project: Project, config: SubsystemConfig, id: string }) => {
	useObservable(config, { recursive: true });
	const meta = Subsystem.getById(id)?.getMeta();
	const configMeta = meta?.config.getMeta() || {};
	console.log(configMeta);
	
	return (
		<div>
			<h3>{meta?.name}</h3>
			{mapChildren(configMeta, ({ label }, key) => {
				const val = config[key];

				//console.log(val, t, key)
				switch (typeof val) {
					case "string":
						return <TextInput value={val} label={label} onChange={v => config[key] = v as any} />;
					case "number":
						return <NumberInput value={val} label={label} onChange={v => config[key] = v as any} />;
					case "boolean":
						return <Toggle value={val} label={label} onChange={v => config[key] = v as any} />;
				}
				return null;
			})}
		</div>
	);
}