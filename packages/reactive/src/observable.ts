import { markObservableContainer, setChild, trackDependency, isObservableInstance, syncChildren } from "./state";
import { createEvent, dispatchBeforeChange, dispatchChange, dispatchDependency, ensureState, markObservableClass, } from "./state";

const RAW_TO_PROXY = new WeakMap<object, object>();
const PROXY_TO_RAW = new WeakMap<object, object>();
const ITERATE = Symbol();

const isPlainObject = (value: object): boolean => {
	const prototype = Object.getPrototypeOf(value);

	return prototype === Object.prototype || prototype === null;
};

const isArrayIndex = (key: PropertyKey): boolean => {
	if (typeof key !== "string")
		return false;

	const index = Number(key);

	return Number.isInteger(index) && index >= 0 && index < 4294967295 && String(index) === key;
};

const wrapObject = <T extends object>(target: T): T => {
	const proxy = new Proxy(target, {
		get(target, key, receiver) {
			trackDependency(proxy, key);

			return Reflect.get(target, key, receiver);
		},
		set(target, key, next) {
			const hadValue = Object.prototype.hasOwnProperty.call(target, key);
			const previous = Reflect.get(target, key, target);

			if (hadValue && Object.is(previous, next))
				return true;

			const previousLength = Array.isArray(target) ? target.length : 0;
			const event = createEvent(key, previous, next);

			if (!dispatchBeforeChange(proxy, event))
				return false;

			const result = Reflect.set(target, key, next, target);

			if (!result)
				return false;

			setChild(proxy, key, Reflect.get(target, key, target));
			dispatchChange(proxy, event);

			if (!hadValue)
				dispatchDependency(proxy, ITERATE);

			if (Array.isArray(target) && isArrayIndex(key) && target.length !== previousLength)
				dispatchDependency(proxy, "length");

			return true;
		},
		defineProperty(target, key, descriptor) {
			const hadValue = Object.prototype.hasOwnProperty.call(target, key);
			const previous = Reflect.get(target, key, target);
			const next = "value" in descriptor ? descriptor.value : undefined;

			if (hadValue && "value" in descriptor && Object.is(previous, next))
				return Reflect.defineProperty(target, key, descriptor);

			const event = createEvent(key, previous, next);

			if (!dispatchBeforeChange(proxy, event))
				return false;

			const result = Reflect.defineProperty(target, key, descriptor);

			if (!result)
				return false;

			setChild(proxy, key, Reflect.get(target, key, target));
			dispatchChange(proxy, event);

			if (!hadValue)
				dispatchDependency(proxy, ITERATE);

			return true;
		},
		deleteProperty(target, key) {
			if (!Object.prototype.hasOwnProperty.call(target, key))
				return true;

			const previous = Reflect.get(target, key, target);
			const event = createEvent(key, previous, undefined);

			if (!dispatchBeforeChange(proxy, event))
				return false;

			const result = Reflect.deleteProperty(target, key);

			if (!result)
				return false;

			setChild(proxy, key, undefined);
			dispatchChange(proxy, event);
			dispatchDependency(proxy, ITERATE);

			return true;
		},
		ownKeys(target) {
			trackDependency(proxy, ITERATE);

			return Reflect.ownKeys(target);
		}
	});

	return proxy;
};

const wrapMap = <K, V>(target: Map<K, V>): Map<K, V> => {
	const methods = new Map<PropertyKey, Function>();

	const getMethod = (key: PropertyKey, create: () => Function): Function => {
		let method = methods.get(key);

		if (!method) {
			method = create();
			methods.set(key, method);
		}

		return method;
	};

	const proxy = new Proxy(target, {
		get(target, key) {
			if (key === "size") {
				trackDependency(proxy, "size");

				return target.size;
			}

			if (key === "get")
				return getMethod(key, () => (entry: K) => {
					trackDependency(proxy, entry);

					return target.get(entry);
				});

			if (key === "has")
				return getMethod(key, () => (entry: K) => {
					trackDependency(proxy, entry);

					return target.has(entry);
				});

			if (key === "set")
				return getMethod(key, () => (entry: K, next: V) => {
					const hadValue = target.has(entry);
					const previous = target.get(entry);

					if (hadValue && Object.is(previous, next))
						return proxy;

					const event = createEvent(entry, previous, next);

					if (!dispatchBeforeChange(proxy, event))
						return proxy;

					target.set(entry, next);
					setChild(proxy, entry, next);
					dispatchChange(proxy, event);
					dispatchDependency(proxy, ITERATE);

					if (!hadValue)
						dispatchDependency(proxy, "size");

					return proxy;
				});

			if (key === "delete")
				return getMethod(key, () => (entry: K) => {
					if (!target.has(entry))
						return false;

					const previous = target.get(entry);
					const event = createEvent(entry, previous, undefined);

					if (!dispatchBeforeChange(proxy, event))
						return false;

					const result = target.delete(entry);

					if (result) {
						setChild(proxy, entry, undefined);
						dispatchChange(proxy, event);
						dispatchDependency(proxy, ITERATE);
						dispatchDependency(proxy, "size");
					}

					return result;
				});

			if (key === "clear")
				return getMethod(key, () => () => {
					if (!target.size)
						return;

					const event = createEvent(undefined, target.size, 0);

					if (!dispatchBeforeChange(proxy, event))
						return;

					target.clear();
					syncChildren(proxy, []);
					dispatchChange(proxy, event);
					dispatchDependency(proxy, ITERATE);
					dispatchDependency(proxy, "size");
				});

			if (key === "forEach")
				return getMethod(key, () => (callback: (value: V, key: K, map: Map<K, V>) => void, thisArg?: unknown) => {
					trackDependency(proxy, ITERATE);

					target.forEach((value, entry) => callback.call(thisArg, value, entry, proxy));
				});

			if (key === "keys" || key === "values" || key === "entries" || key === Symbol.iterator)
				trackDependency(proxy, ITERATE);

			const value = Reflect.get(target, key, target);

			return typeof value === "function" ? getMethod(key, () => value.bind(target)) : value;
		}
	});

	return proxy;
};

const wrapSet = <T>(target: Set<T>): Set<T> => {
	const methods = new Map<PropertyKey, Function>();

	const getMethod = (key: PropertyKey, create: () => Function): Function => {
		let method = methods.get(key);

		if (!method) {
			method = create();
			methods.set(key, method);
		}

		return method;
	};

	const proxy = new Proxy(target, {
		get(target, key) {
			if (key === "size") {
				trackDependency(proxy, "size");

				return target.size;
			}

			if (key === "has")
				return getMethod(key, () => (value: T) => {
					trackDependency(proxy, value);

					return target.has(value);
				});

			if (key === "add")
				return getMethod(key, () => (value: T) => {
					if (target.has(value))
						return proxy;

					const event = createEvent(value, undefined, value);

					if (!dispatchBeforeChange(proxy, event))
						return proxy;

					target.add(value);
					setChild(proxy, value, value);
					dispatchChange(proxy, event);
					dispatchDependency(proxy, ITERATE);
					dispatchDependency(proxy, "size");

					return proxy;
				});

			if (key === "delete")
				return getMethod(key, () => (value: T) => {
					if (!target.has(value))
						return false;

					const event = createEvent(value, value, undefined);

					if (!dispatchBeforeChange(proxy, event))
						return false;

					const result = target.delete(value);

					if (result) {
						setChild(proxy, value, undefined);
						dispatchChange(proxy, event);
						dispatchDependency(proxy, ITERATE);
						dispatchDependency(proxy, "size");
					}

					return result;
				});

			if (key === "clear")
				return getMethod(key, () => () => {
					if (!target.size)
						return;

					const event = createEvent(undefined, target.size, 0);

					if (!dispatchBeforeChange(proxy, event))
						return;

					target.clear();
					syncChildren(proxy, []);
					dispatchChange(proxy, event);
					dispatchDependency(proxy, ITERATE);
					dispatchDependency(proxy, "size");
				});

			if (key === "forEach")
				return getMethod(key, () => (callback: (value: T, key: T, set: Set<T>) => void, thisArg?: unknown) => {
					trackDependency(proxy, ITERATE);

					target.forEach(value => callback.call(thisArg, value, value, proxy));
				});

			if (key === "keys" || key === "values" || key === "entries" || key === Symbol.iterator)
				trackDependency(proxy, ITERATE);

			const value = Reflect.get(target, key, target);

			return typeof value === "function" ? getMethod(key, () => value.bind(target)) : value;
		}
	});

	return proxy;
};

const wrapValue = <T>(value: T): T => {
	if (!value || typeof value !== "object" || isObservableInstance(value))
		return value;

	const existing = RAW_TO_PROXY.get(value);

	if (existing)
		return existing as T;

	if (PROXY_TO_RAW.has(value))
		return value;

	let proxy: object;

	if (Array.isArray(value))
		proxy = wrapObject(value);
	else if (value instanceof Map)
		proxy = wrapMap(value);
	else if (value instanceof Set)
		proxy = wrapSet(value);
	else if (isPlainObject(value))
		proxy = wrapObject(value);
	else
		return value;

	RAW_TO_PROXY.set(value, proxy);
	PROXY_TO_RAW.set(proxy, value);
	markObservableContainer(proxy);

	if (proxy instanceof Map)
		syncChildren(proxy, proxy.entries());
	else if (proxy instanceof Set)
		syncChildren(proxy, Array.from(proxy, value => [value, value] as const));
	else
		syncChildren(proxy, Reflect.ownKeys(proxy).map(key => [key, Reflect.get(proxy, key)] as const));

	return proxy as T;
};

export function observable<T extends abstract new (...args: any[]) => any>(value: T, context: ClassDecoratorContext): T;
export function observable<This, Value>(value: ClassAccessorDecoratorTarget<This, Value>, context: ClassAccessorDecoratorContext<This, Value>): ClassAccessorDecoratorResult<This, Value>;
export function observable(value: any, context: ClassDecoratorContext | ClassAccessorDecoratorContext): any {
	if (context.kind === "class") {
		markObservableClass(value);
		return value;
	}

	const key = String(context.name);

	context.addInitializer(function (this: any) {
		ensureState(this);

		const initial = value.get.call(this);
		const wrapped = wrapValue(initial);

		if (wrapped !== initial)
			value.set.call(this, wrapped);

		setChild(this, key, wrapped);
	});

	return {
		get(this: object) {
			trackDependency(this, key);

			return value.get.call(this);
		},
		set(this: object, next: unknown) {
			const previous = value.get.call(this);
			const wrapped = wrapValue(next);

			if (Object.is(previous, wrapped))
				return;

			const event = createEvent(key, previous, wrapped);

			if (!dispatchBeforeChange(this, event))
				return;

			value.set.call(this, wrapped);
			setChild(this, key, wrapped);
			dispatchChange(this, event);
		}
	};
}
