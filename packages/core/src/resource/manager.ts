import type { ResourceLoader, ResourceLoaderArgs, ResourceLoaderType } from "./loader";
import type { Resource, ResourceType } from "./resource";

export abstract class ResourceManager {
	private static readonly loaders = new Map<ResourceManagerType<any>, Map<ResourceType<any, any>, ResourceLoaderType<any, any>>>();

	public static register<L extends ResourceLoader<T, R>, T extends ResourceManager, R extends Resource<L>>(this: ResourceManagerType<T>, loaderType: ResourceLoaderType<L, T, R>) {
		return (resourceType: ResourceType<R, L>) => {
			if (!ResourceManager.loaders.has(this))
				ResourceManager.loaders.set(this, new Map());
			ResourceManager.loaders.get(this)!.set(resourceType, loaderType);
			resourceType.registerLoader(loaderType);
		};
	}

	private readonly loaders = new Map<ResourceType<any, any>, ResourceLoader<any, any>>();

	public constructor() {
		const ctor = this.constructor as ResourceManagerType<any>;
		ResourceManager.loaders.get(ctor)?.forEach((loader, resource) => {
			this.loaders.set(resource, new loader(this));
		});
	}

	public initialize() { }
	public start(): void | Promise<void> { }
	public stop(): void | Promise<void> { }

	public async dispose(): Promise<void> {
		await Promise.all(this.loaders.values().map(l => {
			try {
				l.dispose()
			} catch (e) {
				console.error(e);
			}
		}));
	}

	public load<T extends Resource<L>, L extends ResourceLoader<any, T>>(type: ResourceType<T, L>, ...args: ResourceLoadArgs<T>): T | Promise<T> {
		return this.loaders.get(type)?.load(...args);
	}

	public async destroy<T extends Resource<any>>(resource: T): Promise<void> {
		await this.loaders.get(resource.type)?.unload(resource);
		await resource.dispose();
	}
}

type ResourceLoadArgs<T> = T extends Resource<infer U> ? ResourceLoaderArgs<U> : never;

export type ResourceManagerType<T extends ResourceManager> = new () => T;