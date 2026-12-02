import { assert } from "./assert";

const ARRAY_TYPE = Symbol();
const SCHEMA = Symbol();
const DESERIALIZE_STACK: { type: any; data: any }[] = [];

const getSchema = (ctx: PropertyDecoratorContext<any, any> | ClassDecoratorContext): Schema => {
	if (!ctx.metadata[SCHEMA])
		ctx.metadata[SCHEMA] = {};
	return ctx.metadata[SCHEMA] as Schema;
};

export const serializable = ((target: any, ctx?: ClassDecoratorContext) => {
	if (ctx) {
		assert(ctx.kind === "class");
		target[SCHEMA] = ctx.metadata[SCHEMA] || {};
		//return class extends target {
		//	public constructor(...args: any[]) {
		//		super(...args);
		//		const entry = DESERIALIZE_STACK.at(-1);
		//		if (!entry)
		//			return;
		//		for (const name in entry.data) {
		//			const value = entry.data[name];
		//			delete entry.data[name];
		//			this[name] = deserialize(target, value);
		//		}
		//	}
		//};
		return target;
	}

	return (t: any, ctx: PropertyDecoratorContext<any, any>) => {
		getSchema(ctx)[ctx.name] = target;
		//ctx.addInitializer(function (this) {
		//	const entry = DESERIALIZE_STACK.at(-1);
		//	if (!entry || !Object.hasOwn(entry.data, ctx.name))
		//		return;

		//	const value = entry.data[ctx.name];
		//	delete entry.data[ctx.name];
		//	this[ctx.name] = deserialize(target, value);
		//});
		return t;
	}
}) as SerializableDecorator;

export const serialize = (object: any): any => {
	if (Array.isArray(object))
		return object.map(item => serialize(item));

	switch (typeof object) {
		case "string":
		case "number":
		case "bigint":
		case "boolean":
		case "symbol":
		case "undefined":
			return object;
		case "function":
			return undefined;
		case "object":
			if (object === null)
				return null;

			const serialized: any = {};
			const keys = Reflect.ownKeys(SCHEMA in object.constructor ? object.constructor[SCHEMA] : object);
			keys.forEach(k => {
				serialized[k] = serialize(object[k]);
			});
			return serialized;
	}
};

const isArrayType = (object: object): object is ArrayType<any> => ARRAY_TYPE in object;

export function deserialize<T extends ArrayType<U>, U>(type: T, data: object): DeserializedType<T>;
export function deserialize<T extends new (...args: Args) => any, Args extends any[]>(type: T, data: object, ...args: Args): DeserializedType<T>;
export function deserialize(type: any, data: any, ...args: any[]) {
	if (isArrayType(type)) {
		if (!Array.isArray(data))
			throw new Error(`Expected an array!`);
		return data.map(r => deserialize(type[ARRAY_TYPE], r));
	}

	switch (type) {
		case Boolean:
		case String:
		case Number:
			return data;
		case BigInt:
			return BigInt(data as any);
	}

	const schema = type[SCHEMA];
	if (!schema)
		return data;

	const deserialized = {} as any;
	const instance = new type(...args);
	for(const k in schema)
		instance[k] = deserialize(schema[k], data[k]);
	console.log(instance);
	return Object.assign(new type(), deserialized);
};

export const arrayOf = <T extends SerializedType<any>>(type: T): ArrayType<T> => ({ [ARRAY_TYPE]: type });

export type ArrayType<T> = {
	readonly [ARRAY_TYPE]: T;
}

export type SerializedType<T> =
	T extends string ? StringConstructor :
	T extends number ? NumberConstructor :
	T extends boolean ? BooleanConstructor :
	T extends bigint ? BigIntConstructor :
	T extends Array<infer U> | ReadonlyArray<infer U> ? ArrayType<SerializedType<U>> :
	T extends object ? (new () => T) :
	never;

type DeserializedType<T> =
	T extends string | StringConstructor ? string :
	T extends number | NumberConstructor ? number :
	T extends boolean | BooleanConstructor ? boolean :
	T extends bigint | BigIntConstructor ? bigint :
	T extends ArrayType<infer U> ? Array<DeserializedType<U>> :
	T extends (new () => infer U) ? U :
	never;

type PropertyDecoratorContext<Class, Target> = ClassFieldDecoratorContext<Class, Target> | ClassAccessorDecoratorContext<Class, Target>;

interface SerializableDecorator {
	<Class extends abstract new () => any>(target: Class, ctx: ClassDecoratorContext<Class>): any;
	<Class, Target>(type: SerializedType<Target>): (target: any, ctx: PropertyDecoratorContext<Class, Target>) => any;
}

type Schema = Record<string | symbol, SerializedType<any>>;