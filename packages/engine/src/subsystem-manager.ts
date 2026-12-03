import { ResourceManager, Subsystem, SubsystemConfig, SubsystemContext, type ISubsystem, type ResourceManagerType, type SubsystemConfigProps, type SubsystemDependencies, type SubsystemType } from "@graphite/core";
import { assert, capitalize } from "@graphite/utils";
import { Engine } from "./engine";

export class SubsystemManager {
	private readonly subsystems = new Map<SubsystemType<any, any>, Subsystem<any> | null>();
	private readonly registeredSubsystems = new Map<SubsystemType<any, any>, SubsystemConfig | SubsystemConfigProps<any> | null>();
	private readonly registeredSubsystemsOrder = new Set<SubsystemType<any, any>>();

	private async forwardCall<K extends keyof ISubsystem>(reverse: boolean, key: K, ...args: ISubsystem[K] extends (...args: infer Args) => any ? Args : []): Promise<void> {
		const entries = Array.from(this.subsystems.entries());
		if (reverse)
			entries.reverse();

		for (const [type, subsystem] of entries) {
			if (subsystem === null)
				throw new Error(`Subsystem ${type.getMeta().name} is not configured!`);

			const k = key === "initialize" ? "initialing" : (key + "ing");
			Engine.LOG_ENABLED && console.log(`${capitalize(k)} subsystem ${subsystem.type.getMeta().name}`);
			await (subsystem as any)[key](...args);
		}
	}

	public register<T extends Subsystem<Config> = Subsystem<any>, Config extends SubsystemConfig = any>(subsystem: SubsystemType<T, Config>, config: Config | SubsystemConfigProps<Config> | null = null): boolean {
		const foundConfig = this.registeredSubsystems.get(subsystem);

		if (foundConfig) {
			if (config) {
				console.warn(`Cannot register subsystem ${subsystem.getMeta().name} multiple times!`);
				return false;
			}
			return true;
		}

		if (!this.registeredSubsystemsOrder.has(subsystem)) {
			Engine.LOG_ENABLED && console.log(`Registered subsysten ${subsystem.getMeta().name}`);
			this.registeredSubsystemsOrder.add(subsystem);
		}

		this.registeredSubsystems.set(subsystem, config);

		return true;
	}

	public get<T extends Subsystem<any>>(type: SubsystemType<any, any>): T {
		return assert.notNull(this.subsystems.get(type)) as T;
	}

	public initialize(ctx: SubsystemContext) {
		for (const type of this.registeredSubsystemsOrder)
			this.subsystems.set(type, this.createSubsystem(ctx, type));
		return this.forwardCall(false, "initialize", ctx);
	}

	private createSubsystem(ctx: SubsystemContext, type: SubsystemType<any, any>): Subsystem<any> {
		if (this.subsystems.has(type))
			return this.subsystems.get(type)!;

		const seen = new Set<SubsystemType<any, any> | ResourceManagerType<any>>();

		const hasCycle = (deps: Readonly<SubsystemDependencies>) => {
			for (const t in deps) {
				const depType = deps[t]!;

				if (seen.has(depType))
					return false;

				if (depType === type)
					return true;

				if (depType.prototype instanceof Subsystem) {
					const meta = (depType as SubsystemType<any, any>).getMeta();
					return hasCycle(meta.dependencies);
				}

				seen.add(depType);
			}
			return false;
		}

		const meta = type.getMeta();

		if (hasCycle(meta.dependencies)) {
			throw new Error(`Subsystem cycle detected!`);
		}

		const dependencies: Record<string | symbol, any> = {};
		for (const dep in meta.dependencies) {
			const depType = meta.dependencies[dep]!;
			if (depType.prototype instanceof Subsystem) {
				dependencies[dep] = this.createSubsystem(ctx, depType as SubsystemType<any, any>);
			} else {
				dependencies[dep] = ctx.resources.get(depType as ResourceManagerType<any>);
			}
		}
		const config = this.registeredSubsystems.get(type) || {};
		const c = config instanceof SubsystemConfig ? config : meta.config.create(config);

		return type.create(c, dependencies);
	}

	public start() {
		return this.forwardCall(false, "start");
	}

	public stop() {
		return this.forwardCall(true, "stop");
	}

	public dispose() {
		return this.forwardCall(true, "dispose");
	}
}

export type InferSubsystemDependencies<T extends Subsystem<any>> = Pick<T, SubsystemDependencyKeys<T>>;

type SubsystemDependencyKeys<T extends Subsystem<any>> = {
	[K in keyof T]: T[K] extends Subsystem<any> | ResourceManager ? K : never
}[keyof T];