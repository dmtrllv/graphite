import { Engine } from "@graphite/engine";
import type { Project } from "./project";
import { SceneViewport } from "./subsystems";
import { AssetsManager } from "./assets";

export class Editor {
	public readonly project: Project;
	public readonly engine: Engine;

	public constructor(project: Project) {
		this.project = project;
		this.engine = new Engine({
			subsystems: [SceneViewport],
			resources: [AssetsManager]
		});
	}

	public async initialize() {
		await this.engine.initialize();
	}

	public async start() {
		await this.engine.start();
	}

	public async stop() {
		await this.engine.stop();
	}

	public async dispose() {
		await this.engine.dispose();
	}
}