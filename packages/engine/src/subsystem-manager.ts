import { ResourceManager, Subsystem, SubsystemConfig, SubsystemContext, type ISubsystem, type ResourceManagerType, type SubsystemConfigProps, type SubsystemDependencies, type SubsystemType } from "@graphite/core";
import { assert, capitalize } from "@graphite/utils";
import { Engine } from "./engine";

export class SubsystemManager {
	private readonly subsystems = new Map<SubsystemType, Subsystem<any> | null>();
	private readonly registeredSubsystems = new Map<SubsystemType, SubsystemConfig | SubsystemConfigProps<any>>();

	private async forwardCall<K extends keyof ISubsystem>(key: K, ...args: ISubsystem[K] extends (...args: infer Args) => any ? Args : []): Promise<void> {
		const errors: any[] = []
		await Promise.all(this.subsystems.entries().map(async ([type, subsystem]) => {
			if (subsystem === null) {
				errors.push(new Error(`Subsystem ${type.getMeta().name} is not configured!`))
				return
			}
			try {
				const k = key === "initialize" ? "initialing" : (key + "ing");
				Engine.LOG_ENABLED && console.log(`${capitalize(k)} subsystem ${subsystem.type.getMeta().name}`);
				return await (subsystem as any)[key](...args);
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
		assert(!this.registeredSubsystems.has(subsystem));
		this.registeredSubsystems.set(subsystem, config);
	}

	public get<T extends Subsystem<any>>(type: SubsystemType): T {
		return assert.notNull(this.subsystems.get(type)) as T;
	}

	public initialize(ctx: SubsystemContext) {
		for (const [type] of this.registeredSubsystems)
			this.subsystems.set(type, this.createSubsystem(ctx, type));
		
		return this.forwardCall("initialize", ctx);
	}

	private createSubsystem(ctx: SubsystemContext, type: SubsystemType): Subsystem<any> {
		if (this.subsystems.has(type))
			return this.subsystems.get(type)!;
		
		const seen = new Set<SubsystemType | ResourceManagerType<any>>();

		const hasCycle = (deps: Readonly<SubsystemDependencies>) => {
			for (const t in deps) {
				const depType = deps[t]!;

				if (seen.has(depType))
					return false;

				if (depType === type)
					return true;

				if (depType.prototype instanceof Subsystem) {
					const meta = (depType as SubsystemType).getMeta();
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
				dependencies[dep] = this.createSubsystem(ctx, depType as SubsystemType);
			} else {
				dependencies[dep] = ctx.resources.get(depType as ResourceManagerType<any>);
			}
		}
		const config = assert.notNull(this.registeredSubsystems.get(type));
		const c = config instanceof SubsystemConfig ? config : meta.config.create(config);
		return new type(c, dependencies);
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

export type InferSubsystemDependencies<T extends Subsystem<any>> = Pick<T, SubsystemDependencyKeys<T>>;

type SubsystemDependencyKeys<T extends Subsystem<any>> = {
	[K in keyof T]: T[K] extends Subsystem<any> | ResourceManager ? K : never
}[keyof T];