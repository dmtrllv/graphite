import type { ResourceLoader, ResourceLoaderType } from "./loader";

const RESOURCE_LOADER = Symbol();

export abstract class Resource<T extends ResourceLoader<any, any>> {
	declare private static [RESOURCE_LOADER]: ResourceLoaderType<any, any, any>;

	public static registerLoader(this: typeof Resource<any>, loader: ResourceLoaderType<any, any, any>) {
		if (!this[RESOURCE_LOADER])
			this[RESOURCE_LOADER] = loader;
	}

	public get loader(): ResourceLoaderType<T> {
		return (this.constructor as any)[RESOURCE_LOADER];
	}

	public get type(): ResourceType<this, T> {
		return this.constructor as ResourceType<this, T>;
	}

	public dispose(): void | Promise<void> { }
}

export interface ResourceType<T extends Resource<L>, L extends ResourceLoader<any, T>> {
	new(...args: any[]): T;
	registerLoader(loader: ResourceLoaderType<any, any, any>): void;
};