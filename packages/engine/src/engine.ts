import { SubsystemManager } from "./subsystem-manager";
import { EngineScheduler } from "./scheduler";
import { ResourceManager, Schedule, Subsystem, SubsystemConfig, SubsystemContext, type ResourceManagerType, type SubsystemConfigProps, type SubsystemType } from "@graphite/core";
import { EngineState, type EngineStateType } from "./state";
import { assert } from "@graphite/utils";
import { ResourceManagers } from "./resource-managers";
import { Time } from "./time";

export class Engine {
	public static readonly LOG_ENABLED: boolean = false;

	private readonly state = new EngineState("constructed");

	private readonly resources = new ResourceManagers();
	private readonly subsystems = new SubsystemManager();
	private readonly scheduler = new EngineScheduler();

	public get errors(): any[] {
		if (this.state.is("errored"))
			return this.state.errors;
		return [];
	}

	public constructor(config: EngineConfig = {}) {
		this.subsystems.register(Time);
		if(config.resources)
			this.registerResourceManagers(...config.resources);
		if(config.subsystems)
			config.subsystems.map(s => this.register(s));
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

	private registerSubsystemDependencies<T extends Subsystem<Config> = Subsystem<any>, Config extends SubsystemConfig = any>(subsystem: SubsystemType<T, Config>) {
		assert(this.state.is("constructed"));
		const meta = subsystem.getMeta();

		for (const dep in meta.dependencies) {
			const depType = meta.dependencies[dep]!;
			if (depType.prototype instanceof ResourceManager) {
				this.resources.register(depType as ResourceManagerType<any>);
			} else if (this.subsystems.register(depType as SubsystemType<any, any>)) {
				this.registerSubsystemDependencies(depType as SubsystemType<any, any>)
			}
		}
	}

	public register<T extends Subsystem<Config> = Subsystem<any>, Config extends SubsystemConfig = any>(subsystem: SubsystemType<T, Config>, config: Config | SubsystemConfigProps<Config> = {}) {
		assert(this.state.is("constructed"));
		this.registerSubsystemDependencies(subsystem);
		this.subsystems.register(subsystem, config);
	}

	public registerResourceManagers(...types: ResourceManagerType<any>[]) {
		types.map(t => this.resources.register(t));
	}

	public getSubsystem<T extends Subsystem<any>>(subsystem: SubsystemType<T, any>): T {
		return this.subsystems.get(subsystem);
	}

	public async initialize() {
		await this.transition("initializing", "initialized", async () => {
			await this.resources.initialize();
			await this.subsystems.initialize(new SubsystemContext(this.subsystems, this.scheduler, this.resources));
		});
		await this.scheduler.execute(Schedule.Initialize);
	}

	public async start() {
		await this.transition("starting", "running", async () => {
			await this.resources.start();
			await this.subsystems.start();
		});
		await this.scheduler.start();
	}

	public async stop() {
		await this.scheduler.stop();
		await this.transition("stopping", "stopped", async () => {
			await this.subsystems.stop()
			await this.resources.stop();
		});
	}

	public async dispose() {
		await this.scheduler.execute(Schedule.Dispose);
		await this.transition("disposing", "disposed", async () => {
			await this.subsystems.dispose();
			await this.resources.dispose();
		});
	}
}

export type EngineConfig = {
	subsystems?: SubsystemType<any, SubsystemConfig>[];
	resources?: ResourceManagerType<any>[];
};