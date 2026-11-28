const SCHEMA = Symbol();
const DESERIALIZER = Symbol();

type Schema = Record<string | symbol, SerializableType<any>>;

const getSchema = (ctx: ClassDecoratorContext | ClassFieldDecoratorContext | ClassAccessorDecoratorContext) => {
	if (!ctx.metadata[SCHEMA])
		ctx.metadata[SCHEMA] = {};
	return ctx.metadata[SCHEMA] as Schema;
};

const createDeserializer = <T extends new (...args: any) => any>(type: T, schema: Schema): Deserializer<T> => (data) => {
	const deserialized: any = { ...data };

	for (const k of Reflect.ownKeys(schema))
		deserialized[k] = deserialize(schema[k]!, data[k]);

	return Object.assign(new type(), deserialized);
};

const serialize = (obj: any, schema: any) => {
	const data: any = {};
	for (const k in schema)
		data[k] = obj[k];
	return data;
}

export function serializable<Class, T>(type: SerializableType<T>): (target: any, ctx: ClassFieldDecoratorContext<Class, T> | ClassAccessorDecoratorContext<Class, T>) => any;
export function serializable<T extends new (...args: any) => any>(deserializer: Deserializer<T>): (target: T, ctx: ClassDecoratorContext<T>) => any;
export function serializable<T extends new (...args: any) => any>(target: T, ctx: ClassDecoratorContext<T>): any;
export function serializable(deserializer: any, ctx?: any): any {
	if (!ctx) {
		return (target: any, ctx: ClassDecoratorContext | ClassFieldDecoratorContext | ClassAccessorDecoratorContext) => {
			if (ctx.kind === "class") {
				target[DESERIALIZER] = deserializer;
				ctx.addInitializer(function (this: any) {
					Object.assign(this.prototype, { toJSON: function (this: any) { return serialize(this, getSchema(ctx)); } })
				})
			} else {
				getSchema(ctx)[ctx.name!] = deserializer;
			}
		}
	} else {
		if (ctx.kind === "class") {
			const schema = getSchema(ctx);
			deserializer[DESERIALIZER] = createDeserializer(deserializer, schema);
			ctx.addInitializer(function (this: any) {
				Object.assign(this.prototype, { toJSON: function (this: any) { return serialize(this, schema); } })
			})
		} else {
			getSchema(ctx)[ctx.name!] = deserializer;
		}
	}
}

export const deserialize = <T, Args extends any[]>(type: SerializableType<T>, data: SerializedData<T>, ...args: Args): T => {
	if (ARRAY_TYPE in type)
		return (data as any).map((item: any) => deserialize(type[ARRAY_TYPE], item));

	if (DESERIALIZER in type)
		return (type[DESERIALIZER] as any)(data, ...args);

	switch (type) {
		case String:
		case Number:
		case Boolean:
			return data as any;
	}

	return Object.assign(new (type as any)(...args), data);
};

export type Deserializer<T extends new (...args: any) => any, Args extends any[] = []> = (data: SerializedData<InstanceType<T>>, ...args: Args) => any;

type ToJSONObj<T> = {
	toJSON(): T;
}

type FunctionKeys<T> = {
	[K in keyof T]: T[K] extends ((...args: any) => any) | (new (...args: any) => any) ? K : never;
}[keyof T];

export type SerializedData<T> =
	T extends number | string | boolean ? T :
	T extends Array<infer U> | ReadonlyArray<infer U> ? SerializedData<U>[] :
	T extends ToJSONObj<infer U> ? SerializedData<U> : {
		[K in Exclude<keyof T, FunctionKeys<T>>]: SerializedData<T[K]>;
	};

const ARRAY_TYPE = Symbol();

export type ArrayType<T> = {
	readonly [ARRAY_TYPE]: SerializableType<T>;
}

export const arrayOf = <T>(type: SerializableType<T>): ArrayType<T> => ({
	[ARRAY_TYPE]: type
});

export type SerializableType<T> =
	T extends number ? NumberConstructor :
	T extends string ? StringConstructor :
	T extends boolean ? BooleanConstructor :
	T extends Array<infer U> | ReadonlyArray<infer U> ? ArrayType<U> :
	T extends {} ? new (...args: any[]) => T :
	never;