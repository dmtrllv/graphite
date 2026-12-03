import type { ResourceManager, ResourceManagerType, ResourceManagerMap } from "@graphite/core";
import { assert, capitalize } from "@graphite/utils";
import { Engine } from "./engine";

export class ResourceManagers implements ResourceManagerMap {
	private readonly resourceManagers = new Map<ResourceManagerType<any>, ResourceManager>();

	private async forwardCall<K extends keyof ResourceManager>(key: K, ...args: ResourceManager[K] extends (...args: infer Args) => any ? Args : []): Promise<void> {
		const errors: any[] = []
		await Promise.all(this.resourceManagers.values().map(async (s) => {
			try {
				const k = key === "initialize" ? "initialing" : (key + "ing");
				Engine.LOG_ENABLED && console.log(`${capitalize(k)} resource manager ${s.constructor.name}`);
				return await (s as any)[key](...args);
			} catch (e) {
				errors.push(e);
				return;
			}
		}));
		if (errors.length > 0)
			throw new Error(undefined, { cause: errors });
	}

	public register<T extends ResourceManager>(type: ResourceManagerType<T>): T {
		if (!this.resourceManagers.has(type)) {
			Engine.LOG_ENABLED && console.log(`Registered resource manager ${type.name}`);
			this.resourceManagers.set(type, new type());
		}
		return this.resourceManagers.get(type)! as T;
	}

	public get<T extends ResourceManager>(type: ResourceManagerType<T>): T {
		return assert.notNull(this.resourceManagers.get(type)) as T;
	}

	public initialize() {
		return this.forwardCall("initialize");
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