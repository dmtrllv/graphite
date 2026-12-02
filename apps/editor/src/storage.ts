import { observable, subscribe } from "@graphite/reactive";
import { assert, deserialize, serializable, serialize, toSnakeCase, type SerializedType } from "@graphite/utils";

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

const SYNCED_STATUS = Symbol();
const ID_MAP = Symbol();

export const sync: SyncDecorator = <Target>(idOrType: string | IdResolver<Target> | SerializedType<Target>, propId?: string | IdResolver<Target>) => (target: any, ctx: DecoratorContext) => {
	if (ctx.kind === "class") {
		const id = (idOrType ? typeof idOrType === "string" ? () => idOrType : idOrType : () => toSnakeCase(target.name)) as IdResolver<any>;
		let restoring = false;
		target = serializable(target, ctx) as any;
		const Class = class extends target {
			constructor(...args: any[]) {
				super(...args);
				if (restoring)
					return;

				const storageId = id(this);
				const json = localStorage.getItem(storageId);

				if (json !== null) {
					restoring = true;
					try {
						const obj = deserialize(Class, JSON.parse(json)) as any;
						subscribe(obj, { recursive: true }, () => {
							localStorage.setItem(storageId, JSON.stringify(serialize(obj)));
						});
						return obj;
					} finally {
						restoring = false;
					}
				} else {
					localStorage.setItem(storageId, JSON.stringify(serialize(this)));
					subscribe(this, { recursive: true }, () => {
						localStorage.setItem(storageId, JSON.stringify(serialize(this)));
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
			if (!(ctx.name in this[SYNCED_STATUS])) {
				const id = this[ID_MAP][ctx.name](this);

				console.log("sync resolver", {
					name: this.info?.name,
					info: this.info,
					id
				});

				const json = localStorage.getItem(id);

				if (json !== null) {
					const data = deserialize(idOrType as any, JSON.parse(json));
					wrapped.set.call(this, data);
				} else {
					localStorage.setItem(id, JSON.stringify(serialize(wrapped.get.call(this))));
				}

				this[SYNCED_STATUS][ctx.name] = id;

				subscribe(this, { recursive: true }, (e) => {
					if (e.paths.some(path => path.split(".")[0] === String(ctx.name)))
						localStorage.setItem(id, JSON.stringify(serialize(wrapped.get.call(this))));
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
	<Class, Target>(type: SerializedType<Target>, id?: string | IdResolver<Class>): (target: ClassAccessorDecoratorTarget<Class, Target>, ctx: ClassAccessorDecoratorContext) => any;
}