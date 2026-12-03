import type { ResourceManager } from "./manager";
import type { Resource } from "./resource";

export abstract class ResourceLoader<T extends ResourceManager, R extends Resource<any>> {
	protected readonly manager: T;

	public constructor(manager: T) {
		this.manager = manager;
	}

	public abstract load(...args: any[]): R | Promise<R>;
	public abstract unload(resource: R): void | Promise<void>;

	public dispose(): void | Promise<void> { }
}

export type ResourceLoaderType<L extends ResourceLoader<T, R>, T extends ResourceManager = ResourceManager, R extends Resource<L> = Resource<L>> = new (manager: T) => L;

export type ResourceLoaderArgs<T> = T extends ResourceLoader<any, any> ? Parameters<T["load"]> : never;