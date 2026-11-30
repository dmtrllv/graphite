import { observable } from "@reactive"
import { assert } from "@utils";
import { deserialize, serializable, type Deserializer, type SerializableType } from "@utils/serializable";

export * from "../utils/serializable";

export class Storage<T extends {}> {
	public readonly id: string;

	private readonly subStorages: Map<string, Storage<any>>;
	private readonly keys: Set<string>;
	private readonly keysId: string;
	private readonly subStoragesId: string;

	public constructor(id: string) {
		this.id = id;
		this.keysId = `${id}_KEYS`;
		this.subStoragesId = `${id}_SUB_STORAGES`;
		this.keys = new Set(JSON.parse(localStorage.getItem(this.keysId) || "[]"));

		const subStorageKeys: string[] = JSON.parse(localStorage.getItem(this.subStoragesId) || "[]");
		this.subStorages = new Map();
		subStorageKeys.forEach(storage => this.subStorages.set(storage, new Storage(`${id}.${storage}`)));
	}

	private syncSubStorages() {
		localStorage.setItem(this.subStoragesId, JSON.stringify(Array.from(this.subStorages.keys())));
	}

	private syncKeys() {
		localStorage.setItem(this.keysId, JSON.stringify(Array.from(this.keys)));
	}

	private addKey(key: string) {
		this.keys.add(key.toString());
		this.syncKeys();
	}

	private removeKey(key: string) {
		this.keys.delete(key.toString());
		this.syncKeys();
	}

	private clearKeys() {
		this.keys.clear();
		this.syncKeys();
	}

	public subStorage<T extends {}>(name: string): Storage<T> {
		if (!this.subStorages.has(name)) {
			this.subStorages.set(name, new Storage(`${this.id}.${name}`));
			this.syncSubStorages();
		}
		return this.subStorages.get(name) as Storage<T>;
	}

	public removeSubStorage(name: string) {
		const storage = this.subStorages.get(name);
		if (storage) {
			storage.clear(true);
			this.subStorages.delete(name);
			this.syncSubStorages();
		}
	}

	public get<K extends keyof T>(key: K): T[K] {
		const k = `${this.id}.${key.toString()}`;
		this.addKey(k);
		const val = assert.notNull(localStorage.getItem(k));
		return JSON.parse(val);
	}

	public getOr<K extends keyof T>(key: K, value: T[K]): T[K] {
		const k = `${this.id}.${key.toString()}`;
		this.addKey(k);
		const val = localStorage.getItem(k);
		if (val === null) {
			localStorage.setItem(k, JSON.stringify(value));
			return value;
		}
		return JSON.parse(val);
	}

	public getOrInsert<K extends keyof T>(key: K, insertCallback: (key: keyof T) => T[K]): T[K] {
		const k = `${this.id}.${key.toString()}`;
		this.addKey(k);
		const val = localStorage.getItem(k);
		if (val === null) {
			const val = insertCallback(key);
			localStorage.setItem(k, JSON.stringify(val));
			return val;
		}
		return JSON.parse(val);
	}

	public set<K extends keyof T>(key: K, value: T[K]): this {
		const k = `${this.id}.${key.toString()}`;
		this.addKey(k);
		localStorage.setItem(k, JSON.stringify(value));
		return this;
	}

	public delete(key: keyof T) {
		const k = `${this.id}.${key.toString()}`;
		this.removeKey(k);
		localStorage.removeItem(k);
	}

	public clear(recursive: boolean = false) {
		this.keys.forEach(key => localStorage.removeItem(key));
		this.clearKeys();
		if (recursive) {
			this.subStorages.forEach((s) => s.clear(true));
			this.subStorages.clear();
			this.syncSubStorages();
		}
	}
}

const STORAGE_ID = Symbol("STORAGE_ID");

type Instance<T> = T extends new (...args: any[]) => infer R ? R : never;
// TODO: fix deserializer
export function storage<T extends Function>(value: T, ctx: ClassDecoratorContext): void;
export function storage<T extends new (...args: any) => any>(id: string | ((item: Instance<T>) => string), deserializer?: Deserializer<T>): (value: T, ctx: ClassDecoratorContext) => void;
export function storage<T>(id: any, ctx?: any): any {
	if (ctx) {
		ctx!.metadata[STORAGE_ID] = () => (id as Function).name.toLowerCase();
		return observable(id! as any, ctx!);
	}

	return (value: T, ctx: ClassDecoratorContext) => {
		if (typeof id === "string")
			ctx.metadata[STORAGE_ID] = () => id;
		else
			ctx.metadata[STORAGE_ID] = (value: Instance<T>) => (id as Function)(value);
		return observable(value as any, ctx);
	};
}

const DEFAULT_VALUES = Symbol();

const getDefaultValues = (obj: any) => {
	if (!obj.constructor[DEFAULT_VALUES])
		obj.constructor[DEFAULT_VALUES] = {};
	return obj.constructor[DEFAULT_VALUES];
}

export const synced = <Class, T>(type: SerializableType<T>, id?: string | ((target: T) => string)) => (target: any, ctx: ClassAccessorDecoratorContext<Class, T>) => {
	serializable(type)(target, ctx);

	const fieldId = id || ctx.name.toString();

	const resolveId = (target: T) => {
		const storageId = ctx.metadata[STORAGE_ID] || (target as any).constructor.name.toLowerCase();
		const key = typeof fieldId === "function" ? fieldId(target) : fieldId;
		return `${storageId}.${key}`;
	};

	const accessor = observable(target, ctx) as any;

	ctx.addInitializer(function (this: any) {
		const defaultValues = getDefaultValues(this);

		if (ctx.name in this)
			defaultValues[ctx.name] = this[ctx.name];

		const item = localStorage.getItem(resolveId(this));

		if (item)
			this[ctx.name] = deserialize(type, JSON.parse(item));
	});

	return {
		...accessor,
		set(this: any, next: unknown) {
			localStorage.setItem(resolveId(this), JSON.stringify(next));
			accessor.set.call(this, next);
		}
	};
};

export const resetStorage = (obj: object) => {
	if (DEFAULT_VALUES in obj.constructor)
		Object.assign(obj, getDefaultValues(obj));
}