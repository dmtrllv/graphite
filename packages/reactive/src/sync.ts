import { deserialize, serializable, serialize, toSnakeCase, type PropertyDecoratorContext, type RecordType, type SerializedType } from "@graphite/utils";
import { observable } from "./observable";
import { subscribe } from "./subscribe";

const SYNCED_STATUS = Symbol();
const ID_MAP = Symbol();

export const sync: SyncDecorator = Object.assign(<Target>(idOrType: string | SyncIdResolver<Target> | SerializedType<Target>, propId?: string | SyncIdResolver<Target>) => (target: any, ctx: DecoratorContext) => {
	if (ctx.kind === "class") {
		const id = (idOrType ? typeof idOrType === "string" ? () => idOrType : idOrType : () => toSnakeCase(target.name)) as SyncIdResolver<any>;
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


				const json = localStorage.getItem(id);
				if (json !== null) {
					const data = deserialize(idOrType as any, JSON.parse(json));
					wrapped.set.call(this, data);
				} else {
					localStorage.setItem(id, JSON.stringify(serialize(wrapped.get.call(this))));
				}

				this[SYNCED_STATUS][ctx.name] = id;

				subscribe(this, { recursive: true }, (e) => {
					if (e.path[0] === ctx.name)
						localStorage.setItem(id, JSON.stringify(serialize(wrapped.get.call(this))));
				});
			}

			return wrapped.get.call(this);
		},
		set(this: any, next: any) {
			wrapped.set.call(this, next);
		}
	}
}, {
	serializable: (type: any) => (target: any, ctx: any) => serializable(type)(observable(target, ctx), ctx)
});

export type SyncIdResolver<T> = (item: T) => string;

interface SyncDecorator {
	<Target>(id: string | SyncIdResolver<Target>): (target: Target, ctx: ClassDecoratorContext) => any;
	<Class, Target>(type: SerializedType<Target>, id?: string | SyncIdResolver<Class>): (target: ClassAccessorDecoratorTarget<Class, Target | null>, ctx: ClassAccessorDecoratorContext) => any;
	serializable: SerializableDecorator;
}

interface SerializableDecorator {
	<Class>(type: RecordType<any>): (target: any, ctx: PropertyDecoratorContext<Class, Record<string, any> | null>) => any;
	<Class, Target>(type: SerializedType<Target>): (target: any, ctx: PropertyDecoratorContext<Class, Target | null>) => any;
}
