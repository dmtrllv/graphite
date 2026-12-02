import { SubsystemManager } from "./subsystem-manager";
import { EngineScheduler } from "./scheduler";
import { Subsystem, SubsystemConfig, SubsystemContext, type SubsystemConfigProps, type SubsystemType } from "@graphite/core";
import { EngineState, type EngineStateType } from "./state";
import { assert } from "@graphite/utils";
import { ResourceManagers } from "./resource-managers";

export class Engine {
	public static readonly LOG_ENABLED: boolean = false;

	private readonly state = new EngineState("constructed");

	private readonly resources = new ResourceManagers();
	private readonly scheduler = new EngineScheduler();
	private readonly subsystems = new SubsystemManager();

	public get errors(): any[] {
		if (this.state.is("errored")) {
			return this.state.errors;
		}
		return [];
	}

	public constructor() {
		
	}

	private readonly transition = async <T>(start: EngineStateType, end: EngineStateType, callback: () => any): Promise<T> => {
		try {
			this.state.transition(start);
			const result = await callback();
			this.state.transition(end);
			return result;
		} catch (e) {
			if (!this.state.is("errored"))
				this.state.transition("errored", { errors: [e] });
			throw e;
		}
	}

	public register<T extends Subsystem<Config> = Subsystem<any>, Config extends SubsystemConfig = any>(subsystem: SubsystemType<T, Config>, config: Config | SubsystemConfigProps<Config> = {}) {
		assert(this.state.is("constructed"));
		const meta = subsystem.getMeta();
		meta.resources?.forEach(type => this.resources.register(type));
		Engine.LOG_ENABLED && console.log(`Registered subsysten ${meta.name}`);
		this.subsystems.register(subsystem, config);
	}

	public async initialize() {
		return this.transition("initializing", "initialized", async () => {
			await this.resources.initialize();
			await this.subsystems.initialize(new SubsystemContext(this.scheduler, this.resources));
		});
	}

	public async start() {
		return this.transition("starting", "running", async () => {
			await this.resources.start();
			await this.subsystems.start();
		});
	}

	public async stop() {
		return this.transition("stopping", "stopped", async () => {
			await this.resources.stop();
			await this.subsystems.stop()
		});
	}

	public dispose() {
		return this.transition("disposing", "disposed", async () => {
			await this.resources.dispose();
			await this.subsystems.dispose();
		});
	}
}