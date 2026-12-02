import type { UUID } from "@graphite/utils";
import { arrayOf, DateTime, serializable } from "@graphite/utils";
import { observable } from "@graphite/reactive";
import { sync } from "./storage";
import { Engine } from "@graphite/engine";
import { Renderer } from "@graphite/renderer";

@observable
@serializable
export class ProjectSettings {
	@observable
	@serializable(String)
	public accessor test: string = "test";

	@observable
	@serializable(arrayOf(String))
	public accessor subsystems: string[] = [
		Renderer.getMeta().id
	];
}

@observable
export class Project {
	public readonly info: ProjectInfo;
	public readonly engine: Engine;

	@sync(ProjectSettings, project => `projects.${project.info.name}.settings`)
	public accessor settings: ProjectSettings = new ProjectSettings();

	public constructor(info: ProjectInfo) {
		this.info = info;
		this.engine = new Engine();
	}

	public initialize() {
		console.log(this.settings.subsystems);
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
