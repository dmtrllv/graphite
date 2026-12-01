import { assert, serializable, type SerializableType } from "@graphite/utils";

const META = Symbol();

export class SubsystemConfig {
	declare private static readonly [META]?: Record<string, ConfigOption<any, any>>;

	public static readonly register = <T extends SubsystemConfig>(_options: ConfigInfo = {}) => (target: SubsystemConfigType<T>, ctx: ClassDecoratorContext) => {
		serializable(target, ctx as any);
		(target as any)[META] = ctx.metadata[META];
	}

	public static readonly config = <Class, T extends SubsystemConfigValue>(type: SerializableType<T>, options: Omit<ConfigOptions<T>, "type">) => (target: any, ctx: ClassFieldDecoratorContext<Class, T> | ClassAccessorDecoratorContext<Class, T>) => {
		const metadata = ctx.metadata as any;
		if (!metadata[META])
			metadata[META] = {};

		metadata[META][ctx.name] = {
			type,
			...options
		}
		serializable(type)(target, ctx as any);
	}

	public static create<T extends SubsystemConfig>(this: SubsystemConfigType<T>, config: Partial<Omit<T, "getMeta">> = {}): T {
		return Object.assign(new this(), config);
	}

	public static getMeta<T extends SubsystemConfig>(this: SubsystemConfigType<T>): SubsystemConfigMeta<T> {
		return assert.notNull((this as any)[META], `${this.name} is not registered!`);
	}

	public constructor() {}

	public getMeta(): SubsystemConfigMeta<this> {
		return (this.constructor as any)[META];
	}
}

export const config = SubsystemConfig.config;

export type SubsystemConfigProps<T extends SubsystemConfig> = Partial<Omit<T, "getMeta">>;

export interface SubsystemConfigType<T extends SubsystemConfig> {
	new(): T;
	create(data: SubsystemConfigProps<T>): T;
	getMeta(): SubsystemConfigMeta<T>;
};

export type SubsystemConfigValue = string | number | boolean;

type ConfigOption<T, Options extends {} = {}> = Options & {
	readonly type: T;
	readonly label: string;
	readonly description?: string;
}

export type StringConfigOptions = ConfigOption<{
	min?: number;
	max?: number;
	options?: string[];
}>;

export type NumberConfigOptions = ConfigOption<{
	min?: number;
	max?: number;
	step?: number;
	options?: number[];
}>;

export type BooleanConfigOptions = ConfigOption<{}>;

export type ConfigOptions<T extends SubsystemConfigValue> =
	T extends string ? StringConfigOptions :
	T extends number ? NumberConfigOptions :
	T extends boolean ? BooleanConfigOptions :
	never;

export type ConfigInfo = {
	description?: string;
};

export type SubsystemConfigMeta<T> = {
	readonly [K in keyof T]: ConfigOption<T[K]>;
}