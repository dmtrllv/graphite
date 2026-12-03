import type { ResourceLoader, ResourceLoaderType } from "./loader";

declare const RESOURCE_LOADER: unique symbol;

export abstract class Resource<T extends ResourceLoader<any, any>> {
	declare private static readonly [RESOURCE_LOADER]: ResourceLoaderType<any, any, any>;

	public get loader(): ResourceLoaderType<T> {
		return (this.constructor as typeof Resource<any>)[RESOURCE_LOADER];
	}

	public dispose(): void | Promise<void> { }
}

export type ResourceType<T extends Resource<L>, L extends ResourceLoader<any, T>> = new (...args: any[]) => T;