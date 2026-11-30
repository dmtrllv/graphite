export class Res<T extends any> {
	public readonly type: ResourceType<T>;

	public constructor(type: ResourceType<T>) {
		this.type = type;
	}
}

export type ResourceType<T> = new () => T;
