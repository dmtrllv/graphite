export interface ObservableEvent {
	key: unknown;
	path: readonly unknown[];
	oldValue: unknown;
	newValue: unknown;
}

export type ObservableSubscriber = (event: ObservableEvent) => void;
export type ObservableInterceptor = (event: ObservableEvent) => boolean | void;

type ObservableMutation = {
	key: unknown;
	oldValue: unknown;
	newValue: unknown;
};

type SubscriberRegistration = {
	callback: ObservableSubscriber;
	recursive: boolean;
};

type InterceptorRegistration = {
	callback: ObservableInterceptor;
	recursive: boolean;
};

type ParentLink = {
	parent: object;
	child: object;
	segment: unknown;
};

type ObservableState = {
	subscribers: Set<SubscriberRegistration>;
	interceptors: Set<InterceptorRegistration>;
	parents: Set<ParentLink>;
	children: Map<unknown, ParentLink>;
	propertyListeners: Map<unknown, Set<() => void>>;
	version: number;
};

type DependencyCollection = {
	dependencies: Map<object, Set<unknown>>;
};

const STATES = new WeakMap<object, ObservableState>();
const OBSERVABLE_CLASSES = new WeakSet<Function>();
const OBSERVABLE_CONTAINERS = new WeakSet<object>();
const TRACKERS: DependencyCollection[] = [];

const createState = (): ObservableState => ({
	subscribers: new Set(),
	interceptors: new Set(),
	parents: new Set(),
	children: new Map(),
	propertyListeners: new Map(),
	version: 0
});

export const markObservableClass = (type: Function): void => {
	OBSERVABLE_CLASSES.add(type);
};

export const isObservableInstance = (value: unknown): boolean => {
	if (!value || typeof value !== "object")
		return false;

	const prototype = Object.getPrototypeOf(value);

	return !!prototype && OBSERVABLE_CLASSES.has(prototype.constructor);
};

const isObservableTarget = (value: unknown): boolean => isObservableInstance(value) || (!!value && typeof value === "object" && OBSERVABLE_CONTAINERS.has(value));

export const markObservableContainer = (target: object): void => {
	OBSERVABLE_CONTAINERS.add(target);
	ensureState(target);
};

export const ensureState = (target: object): ObservableState => {
	if (!isObservableTarget(target))
		throw new TypeError(`${(target as any).constructor?.name ?? "Object"} is not observable!`);

	let state = STATES.get(target);

	if (!state) {
		state = createState();
		STATES.set(target, state);
	}

	return state;
};

export const getState = (target: object): ObservableState => {
	const state = STATES.get(target);

	if (!state)
		return ensureState(target);

	return state;
};

export const getVersion = (target: object): number => getState(target).version;

export const createEvent = (key: unknown, oldValue: unknown, newValue: unknown): ObservableMutation => ({
	key,
	oldValue,
	newValue
});

const visitRoutes = (source: object, event: ObservableMutation, callback: (target: object, state: ObservableState, path: unknown[]) => boolean | void): boolean => {
	const path: unknown[] = [event.key];
	const ancestors = new Set<object>([source]);

	const visit = (target: object): boolean => {
		const state = getState(target);

		if (callback(target, state, path) === false)
			return false;

		for (const link of [...state.parents]) {
			if (ancestors.has(link.parent))
				continue;

			ancestors.add(link.parent);
			path.push(link.segment);

			const result = visit(link.parent);

			path.pop();
			ancestors.delete(link.parent);

			if (!result)
				return false;
		}

		return true;
	};

	return visit(source);
};

export const dispatchBeforeChange = (source: object, event: ObservableMutation): boolean => visitRoutes(source, event, (target, state, path) => {
	let scopedEvent: ObservableEvent | undefined;

	for (const registration of [...state.interceptors]) {
		if (target !== source && !registration.recursive)
			continue;

		scopedEvent ??= Object.freeze({
			key: event.key,
			path: Object.freeze([...path].reverse()),
			oldValue: event.oldValue,
			newValue: event.newValue
		});

		if (registration.callback(scopedEvent) === false)
			return false;
	}

	return true;
});

export const dispatchChange = (source: object, event: ObservableMutation): void => {
	const propertyListeners = getState(source).propertyListeners.get(event.key);

	if (propertyListeners) {
		for (const listener of [...propertyListeners])
			listener();
	}

	visitRoutes(source, event, (target, state, path) => {
		state.version++;

		let scopedEvent: ObservableEvent | undefined;

		for (const registration of [...state.subscribers]) {
			if (target !== source && !registration.recursive)
				continue;

			scopedEvent ??= Object.freeze({
				key: event.key,
				path: Object.freeze([...path].reverse()),
				oldValue: event.oldValue,
				newValue: event.newValue
			});

			registration.callback(scopedEvent);
		}
	});
};

export const dispatchDependency = (target: object, key: unknown): void => {
	const listeners = getState(target).propertyListeners.get(key);

	if (!listeners)
		return;

	for (const listener of [...listeners])
		listener();
};

export const setChild = (parent: object, segment: any, value: any): void => {
	const state = ensureState(parent);
	const previous = state.children.get(segment);

	if (previous?.child === value)
		return;

	if (previous) {
		getState(previous.child).parents.delete(previous);
		state.children.delete(segment);
	}

	if (!isObservableTarget(value))
		return;

	const link: ParentLink = { parent, child: value, segment };

	state.children.set(segment, link);
	ensureState(value).parents.add(link);
};

export const removeChild = (parent: object, segment: unknown): void => {
	const state = ensureState(parent);
	const previous = state.children.get(segment);

	if (!previous)
		return;

	getState(previous.child).parents.delete(previous);
	state.children.delete(segment);
};

export const syncChildren = (parent: object, entries: Iterable<readonly [unknown, unknown]>): void => {
	const state = ensureState(parent);

	for (const link of state.children.values())
		getState(link.child).parents.delete(link);

	state.children.clear();

	for (const [segment, value] of entries)
		setChild(parent, segment, value);
};

export const registerSubscriber = (target: object, callback: ObservableSubscriber, recursive = false): (() => void) => {
	const registration: SubscriberRegistration = { callback, recursive };

	getState(target).subscribers.add(registration);

	return () => getState(target).subscribers.delete(registration);
};

export const registerInterceptor = (target: object, callback: ObservableInterceptor, recursive = false): (() => void) => {
	const registration: InterceptorRegistration = { callback, recursive };

	getState(target).interceptors.add(registration);

	return () => getState(target).interceptors.delete(registration);
};

export const subscribeProperty = (target: object, key: unknown, callback: () => void): (() => void) => {
	const state = getState(target);
	let listeners = state.propertyListeners.get(key);

	if (!listeners) {
		listeners = new Set();
		state.propertyListeners.set(key, listeners);
	}

	listeners.add(callback);

	return () => {
		listeners!.delete(callback);

		if (!listeners!.size)
			state.propertyListeners.delete(key);
	};
};

export const trackDependency = (target: object, key: unknown): void => {
	const tracker = TRACKERS.at(-1);

	if (!tracker)
		return;

	let keys = tracker.dependencies.get(target);

	if (!keys) {
		keys = new Set();
		tracker.dependencies.set(target, keys);
	}

	keys.add(key);
};

export const collectDependencies = <T>(callback: () => T): { value: T; dependencies: Map<object, Set<unknown>>; } => {
	const tracker: DependencyCollection = { dependencies: new Map() };

	TRACKERS.push(tracker);

	try {
		return {
			value: callback(),
			dependencies: tracker.dependencies
		};
	} finally {
		TRACKERS.pop();
	}
};
