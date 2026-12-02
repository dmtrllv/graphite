import { observable, subscribe } from "@graphite/reactive"
import { assert, deserialize, serializable, serialize, toSnakeCase, type SerializableType } from "@graphite/utils";

export { arrayOf } from "@graphite/utils"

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

//const STORAGE_ID = Symbol("STORAGE_ID");

//type Instance<T> = T extends new (...args: any[]) => infer R ? R : never;

//export const storage = <T extends new (...args: any) => any>(id: string | ((item: Instance<T>) => string)) => (target: T, ctx: ClassDecoratorContext) => {
//	ctx.metadata[STORAGE_ID] = id;
//	return observable(target, ctx);
//}

//const DEFAULT_VALUES = Symbol();
//const INIT_KEYS = Symbol();

//const getDefaultValues = (obj: any) => {
//	if (!obj.constructor[DEFAULT_VALUES])
//		obj.constructor[DEFAULT_VALUES] = {};
//	return obj.constructor[DEFAULT_VALUES];
//}

//export const synced = <Class, T>(type: SerializableType<T>, id?: string | ((target: Class) => string)) => (target: any, ctx: ClassAccessorDecoratorContext<Class, T>) => {
//	serializable(type)(target, ctx);

//	const fieldId = id || ctx.name.toString();

//	const resolveId = (target: Class) => {
//		const storageIdFn = ctx.metadata[STORAGE_ID] as any;
//		let storageId = toSnakeCase((target as any).constructor.name as string);
//		if (typeof storageIdFn === "string") {
//			storageId = storageIdFn;
//		} else if (typeof storageIdFn === "function") {
//			storageId = storageIdFn(target);
//		}
//		const key = typeof fieldId === "function" ? fieldId(target) : fieldId;
//		console.log("resolved id", storageId, key);
//		return `${storageId}.${key}`;
//	};

//	const accessor = observable(target, ctx) as any;

//	return {
//		get(this) {
//			if (!(INIT_KEYS in this))
//				this[INIT_KEYS] = new Set();

//			if (!this[INIT_KEYS].has(ctx.name)) {
//				this[INIT_KEYS].add(ctx.name);
//				const defaultValues = getDefaultValues(this);
//				if (ctx.name in this && !(ctx.name in defaultValues))
//					defaultValues[ctx.name] = this[ctx.name];

//				const item = localStorage.getItem(resolveId(this));

//				if (item)
//					this[ctx.name] = deserialize(type, JSON.parse(item));
//			}
//			return accessor.get.call(this);
//		},
//		set(this: any, next: unknown) {
//			localStorage.setItem(resolveId(this), JSON.stringify(next));
//			accessor.set.call(this, next);
//		}
//	} as any;
//};

//export const resetStorage = (obj: object) => {
//	if (DEFAULT_VALUES in obj.constructor)
//		Object.assign(obj, getDefaultValues(obj));
//}

const SYNCED_STATUS = Symbol();
const ID_MAP = Symbol();

export const sync: SyncDecorator = <Target>(idOrType: string | IdResolver<Target> | SerializableType<Target>, propId?: string | IdResolver<Target>) => (target: any, ctx: DecoratorContext) => {
	if (ctx.kind === "class") {
		const id = (idOrType ? typeof idOrType === "string" ? () => idOrType : idOrType : () => toSnakeCase(target.name)) as IdResolver<any>;
		
		const Class = class extends observable(serializable(target, ctx), ctx) {
			constructor(...args: any[]) {
				super(...args);
				const storageId = id(this);
				const json = localStorage.getItem(storageId);

				if (json !== null) {
					const obj = deserialize(Class, JSON.parse(json)) as any;
					subscribe(obj, { recursive: true }, () => {
						const json = serialize(obj);
						localStorage.setItem(storageId, JSON.stringify(json));
					});
					return obj;
				} else {
					subscribe(this, { recursive: true }, () => {
						localStorage.setItem(storageId, JSON.stringify(this));
					});
				}
			}
		};
		return observable(Class, ctx);
	}

	ctx.addInitializer(function (this: any) {
		if (!(SYNCED_STATUS in this))
			this[SYNCED_STATUS] = {};

		if (!(ID_MAP in this))
			this[ID_MAP] = {};

		this[ID_MAP][ctx.name] = propId ? typeof propId === "string" ? () => propId : propId : () => ctx.name;
	});


	const wrapped = observable(target, ctx as any);

	return {
		get(this: any) {
			const id = this[ID_MAP][ctx.name](this);
			if (!(ctx.name in this[SYNCED_STATUS])) {
				this[SYNCED_STATUS][ctx.name] = true;

				const json = localStorage.getItem(id);

				if (json !== null)
					wrapped.set.call(this, deserialize(idOrType as any, JSON.parse(json)));

				subscribe(this, { recursive: true }, (e) => {
					if (e.key.split(".")[0]! === ctx.name) {
						localStorage.setItem(id, JSON.stringify(this[ctx.name]));
					}
				});
			}
			return wrapped.get.call(this);
		},
		set(this: any, next: any) {
			wrapped.set.call(this, next);
		}
	}
};

export type IdResolver<T> = (item: T) => string;

interface SyncDecorator {
	<Target>(id: string | IdResolver<Target>): (target: Target, ctx: ClassDecoratorContext) => any;
	<Class, Target>(type: SerializableType<Target>, id?: string | IdResolver<Class>): (target: ClassAccessorDecoratorTarget<Class, Target>, ctx: ClassAccessorDecoratorContext) => any;
}