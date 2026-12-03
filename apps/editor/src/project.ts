import type { UUID } from "@graphite/utils";
import { assert, DateTime, recordOf, serializable } from "@graphite/utils";
import { observable } from "@graphite/reactive";
import { sync } from "./storage";
import { Engine } from "@graphite/engine";
import { Subsystem, SubsystemConfig } from "@graphite/core";
import { Renderer, RendererConfig } from "@graphite/renderer";
import { EditorSubsystem } from "./editor-subsystem";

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
	public readonly engine: Engine;

	@sync(ProjectSettings, project => `projects.${project.info.name}.settings`)
	public accessor settings: ProjectSettings = new ProjectSettings();

	public constructor(info: ProjectInfo) {
		this.info = info;
		this.engine = new Engine();
		for (const id in this.settings.subsystems) {
			const Type = assert.notNull(Subsystem.getById(id));
			const config = this.settings.subsystems[id]!;
			this.engine.register(Type, config);
		}
		this.engine.register(EditorSubsystem);
	}

	public async initialize() {
		await this.engine.initialize();
		await this.engine.start();
	}
	
	public async dispose() {
		await this.engine.stop();	
		await this.engine.dispose();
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
