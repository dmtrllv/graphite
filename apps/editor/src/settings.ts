import { storage, synced } from "./storage";

@storage("app.settings")
export class Settings {
	@synced(Boolean)
	public accessor openLastProject: boolean = false;

	@synced(Boolean)
	public accessor autoHideMenu: boolean = false;
}