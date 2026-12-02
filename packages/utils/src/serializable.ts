import { assert } from "./assert";

const ARRAY_TYPE = Symbol();
const RECORD_TYPE = Symbol();
const SCHEMA = Symbol();
const DESERIALIZER = Symbol();

export type RecordDeserializer<T> = (key: string) => SerializedType<T>;

export type ArrayType<T> = {
	readonly [ARRAY_TYPE]: T;
}

const isArrayType = (object: object): object is ArrayType<any> => ARRAY_TYPE in object;

export const arrayOf = <T extends SerializedType<any>>(type: T): ArrayType<T> => ({ [ARRAY_TYPE]: type });

export type RecordType<T> = {
	readonly [RECORD_TYPE]: RecordDeserializer<T>;
}

export const recordOf = <T>(type: RecordDeserializer<T>): RecordType<T> => ({ [RECORD_TYPE]: type });

const isRecordType = (object: object): object is RecordType<any> => RECORD_TYPE in object;

const getSchema = (ctx: PropertyDecoratorContext<any, any> | ClassDecoratorContext): Schema => {
	if (!ctx.metadata[SCHEMA])
		ctx.metadata[SCHEMA] = {};
	return ctx.metadata[SCHEMA] as Schema;
};

export const serializable = ((target: any, ctx?: ClassDecoratorContext) => {
	if (ctx) {
		assert(ctx.kind === "class");
		target[SCHEMA] = ctx.metadata[SCHEMA] || {};
		return target;
	}

	return (t: any, ctx: PropertyDecoratorContext<any, any>) => {
		getSchema(ctx)[ctx.name] = target;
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

export function deserialize<T extends ArrayType<U>, U>(type: T, data: object): DeserializedType<T>;
export function deserialize<T extends new (...args: Args) => any, Args extends any[]>(type: T, data: object, ...args: Args): DeserializedType<T>;
export function deserialize(type: any, data: any, ...args: any[]) {
	if (isArrayType(type)) {
		if (!Array.isArray(data))
			throw new Error(`Expected an array!`);
		return data.map(r => deserialize(type[ARRAY_TYPE], r));
	}

	if(isRecordType(type)) {
		const deserializer = type[RECORD_TYPE];
		const record: Record<string, any> = {};
		for(const k in data) {
			record[k] = deserialize(deserializer(k) as any, data[k]);
		}
		return record;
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
		return Object.assign(new type(...args), data);

	const instance = new type(...args);

	for (const k in schema)
		instance[k] = deserialize(schema[k], data[k]);

	return instance;
};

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
	<Class>(type: RecordType<any>): (target: any, ctx: PropertyDecoratorContext<Class, Record<string, any>>) => any;
	<Class, Target>(type: SerializedType<Target>): (target: any, ctx: PropertyDecoratorContext<Class, Target>) => any;
}

type Schema = Record<string | symbol, SerializedType<any>>;