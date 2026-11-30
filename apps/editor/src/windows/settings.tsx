import { mapChildren } from "@graphite/utils";
import { observable } from "@graphite/reactive";
import { Window } from "../layout";
import type { Settings } from "../settings";
import { Toggle } from "../ui/inputs";

import "./styles/settings.scss";

const Preferences = ({ }: { settings: Settings }) => {
	return (
		<>
			<div className="input-field">

			</div>
		</>
	);
};

const Graph = ({ }: { settings: Settings }) => {
	

	return (
		<>
			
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
	Graph,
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