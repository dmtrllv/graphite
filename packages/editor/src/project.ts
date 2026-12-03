import type { UUID } from "@graphite/utils";
import { DateTime, recordOf, serializable } from "@graphite/utils";
import { observable, sync } from "@graphite/reactive";
import { Subsystem, SubsystemConfig } from "@graphite/core";
import { Renderer, RendererConfig } from "@graphite/renderer";

@observable
@serializable
export class ProjectSettings {
	@observable
	@serializable(recordOf(id => Subsystem.getById(id)!.getMeta().config))
	public accessor subsystems: Record<string, SubsystemConfig> = {
		[Renderer.getMeta().id]: RendererConfig.create()
	};
}

@observable
export class Project {
	public readonly info: ProjectInfo;
	
	@sync(ProjectSettings, project => `projects.${project.info.name}.settings`)
	public accessor settings: ProjectSettings = new ProjectSettings();

	public constructor(info: ProjectInfo) {
		this.info = info;
	}
}

@observable
@serializable
export class ProjectInfo {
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

	public constructor(name: string = "", id: UUID = crypto.randomUUID(), created: DateTime = new DateTime(), saved: DateTime = created) {
		this.id = id;
		this.name = name;
		this.created = created;
		this.saved = saved;
	}
};
