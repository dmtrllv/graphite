import type { UUID } from "@graphite/utils";
import { DateTime, serializable } from "@graphite/utils";
import { observable } from "@graphite/reactive";
import { storage, synced } from "./storage";

@serializable
export class ProjectSettings {

}

@observable
@storage(project => project.info.name)
export class Project {
	public readonly info: ProjectInfo;
	//public readonly graphs: Graphite;
	
	@synced(ProjectSettings)
	public accessor settings: ProjectSettings;

	public constructor(info: ProjectInfo, graphs: any, settings: ProjectSettings = new ProjectSettings()) {
		this.info = info;
		this.settings = settings;
	}
}

@observable
@serializable
export class ProjectInfo {
	public static create(name: string) {
		const now = new DateTime();
		return new ProjectInfo(crypto.randomUUID(), name, now, now);
	}

	@serializable(String)
	public readonly id: UUID;

	@serializable(DateTime)
	public readonly created: DateTime;

	@observable
	@serializable(String)
	public accessor name: string;

	@observable
	@serializable(DateTime)
	public accessor saved: DateTime;

	public constructor(id: UUID, name: string, created: DateTime, saved: DateTime) {
		this.id = id;
		this.name = name;
		this.created = created;
		this.saved = saved;
	}
};
