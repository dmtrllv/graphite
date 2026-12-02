import { serializable } from "@graphite/utils";
import { sync } from "./storage";
import { observable } from "@graphite/reactive";

@sync("app.settings")
export class Settings {
	@observable
	@serializable(Boolean)
	public accessor openLastProject: boolean = false;

	@observable
	@serializable(Boolean)
	public accessor autoHideMenu: boolean = false;
}