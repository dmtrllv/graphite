export abstract class ResourceManager {
	public initialize() { }
	public start(): void | Promise<void> { }
	public stop(): void | Promise<void> { }
	public dispose(): void | Promise<void> { }
}

export type ResourceManagerType<T extends ResourceManager> = new () => T;