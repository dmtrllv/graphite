import { observable } from "@graphite/reactive";
import { assert, serializable, type SerializedType } from "@graphite/utils";

const META = Symbol();

export class SubsystemConfig {
	declare private static readonly [META]?: Record<string, ConfigOption<any, any>>;

	public static readonly register = <T extends SubsystemConfig>(_options: ConfigInfo = {}) => (target: SubsystemConfigType<T>, ctx: ClassDecoratorContext) => {
		(target as any)[META] = ctx.metadata[META];
		return observable(serializable(target, ctx as any), ctx);
	}

	public static readonly config = <Class, T extends SubsystemConfigValue>(type: SerializedType<T>, options: Omit<ConfigOptions<T>, "type">) => (target: any, ctx: ClassAccessorDecoratorContext<Class, T>) => {
		const metadata = ctx.metadata as any;
		if (!metadata[META])
			metadata[META] = {};

		metadata[META][ctx.name] = {
			type,
			...options
		}
		serializable(type)(target, ctx);
		return observable(target, ctx) as any;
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