export class Res<T extends any> {
	public constructor() {

	}
}

export interface ResourceType<T extends Res<any>> {
	new(): T;
};
