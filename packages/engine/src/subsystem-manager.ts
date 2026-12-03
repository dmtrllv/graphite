import { Subsystem, SubsystemConfig, SubsystemContext, type ISubsystem, type SubsystemConfigProps, type SubsystemType } from "@graphite/core";
import { assert, capitalize } from "@graphite/utils";
import { Engine } from "./engine";

export class SubsystemManager {
	private readonly subsystems = new Map<SubsystemType, Subsystem<any>>();

	private async forwardCall<K extends keyof ISubsystem>(key: K, ...args: ISubsystem[K] extends (...args: infer Args) => any ? Args : []): Promise<void> {
		const errors: any[] = []
		await Promise.all(this.subsystems.values().map(async (s) => {
			try {
				const k = key === "initialize" ? "initialing" : (key + "ing");
				Engine.LOG_ENABLED && console.log(`${capitalize(k)} subsystem ${s.type.getMeta().name}`);
				return await (s as any)[key](...args);
			} catch (e) {
				errors.push(e);
				return;
			}
		}));
		if (errors.length > 0) {
			errors.forEach(e => console.error(e));
			throw new Error("Subsystem Error see above", { cause: errors });
		}
	}

	public register<T extends Subsystem<Config> = Subsystem<any>, Config extends SubsystemConfig = any>(subsystem: SubsystemType<T, Config>, config: Config | SubsystemConfigProps<Config> = {}) {
		assert(!this.subsystems.has(subsystem));
		this.subsystems.set(subsystem, new subsystem(config instanceof SubsystemConfig ? config : subsystem.getMeta().config.create(config)));
	}

	public get<T extends Subsystem>(type: SubsystemType): T {
		return assert.notNull(this.tryGet(type)) as T;
	}

	public tryGet<T extends Subsystem>(type: SubsystemType): T | null {
		return this.subsystems.get(type) as T || null;
	}

	public initialize(ctx: SubsystemContext) {
		return this.forwardCall("initialize", ctx);
	}

	public start() {
		return this.forwardCall("start");
	}

	public stop() {
		return this.forwardCall("stop");
	}

	public dispose() {
		return this.forwardCall("dispose");
	}
}