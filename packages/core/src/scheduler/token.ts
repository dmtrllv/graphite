const REGISTRY = new Map<string, ScheduleToken<any>>();

export class ScheduleToken<T extends string> {
	public static readonly create = <const T extends string>(name: T): ScheduleToken<T> => {
		if (!REGISTRY.has(name))
			REGISTRY.set(name, new ScheduleToken(name));
		return REGISTRY.get(name) as ScheduleToken<T>;
	}

	public readonly name: T;
	public readonly Pre: SubToken;
	public readonly Post: SubToken;

	private constructor(name: T) {
		this.name = name;
		this.Pre = { name: `post-${this.name}` };
		this.Post = { name: `post-${this.name}` };
	}
}

export type SubToken = {
	readonly name: string;
};

export const Schedule = {
	Initialize: ScheduleToken.create("initialize"),
	Start: ScheduleToken.create("start"),
	Update: ScheduleToken.create("update"),
	Render: ScheduleToken.create("render"),
	Dispose: ScheduleToken.create("dispose"),
} as const;