import { sync } from "@graphite/reactive";

@sync("app.settings")
export class Settings {
	@sync.serializable(Boolean)
	public accessor openLastProject: boolean = false;

	@sync.serializable(Boolean)
	public accessor autoHideMenu: boolean = false;
}