export class StateMachine<T extends States<T>> {
	public static readonly create = <const T extends States<T>>(states: T): StateMachineType<T> => class extends StateMachine<T> {
		public constructor(init: keyof T) {
			super(states, init)
			return new Proxy(new StateMachine(states, init), {
				get: (target, p, receiver) => {
					if (p in target)
						return Reflect.get(target, p, receiver);

					return target.states[target.key]?.data?.[p];
				},
				set: (target, p, value, receiver) => {
					if (p in target)
						return Reflect.set(target, p, value, receiver);

					const data = target.states[target.key]?.data;

					if (!data)
						throw new Error(`State ${target.key.toString()} has no data`);

					data[p] = value;
					return true;
				}
			});
		}
	} as any;

	readonly states: T;

	private key: keyof T;

	private constructor(states: T, init: keyof T) {
		this.key = init;
		this.states = states;
	}

	public transition<K extends keyof T, Target extends TransitionTarget<T, K>>(this: StateMachineInstance<T, K>, target: Target, data: Partial<Widen<StateData<T, Target>>> = {}): StateMachineInstance<T, Target> {
		const targetState = this.states[target] as State<any, T, any>;

		if (targetState.from && !targetState.from.includes(this.key))
			throw new StateMachineError(`Invalid state transition ${this.key.toString()} -> ${target as any}`);

		this.key = target;

		const d = this.states[this.key]?.data || {};
		this.states[this.key].data = { ...d, ...data };

		return this as StateMachineInstance<T, Target>;
	}

	public is<Target extends keyof T>(...states: Target[]): this is StateMachineInstance<T, Target> {
		return states.includes(this.key as any);
	}

	public isNot<Target extends keyof T>(...states: Target[]): this is StateMachineInstance<T, Exclude<keyof T, Target>> {
		return !this.is(...states);
	}
}

export class StateMachineError extends Error {}

type Widen<T> =
	T extends number ? number :
	T extends boolean ? boolean :
	T extends string ? string :
	T extends ReadonlyArray<infer U> ? Array<Widen<U>> :
	T extends {} ? { [K in keyof T]: Widen<T[K]> } :
	unknown;

type StateData<T extends States<T>, K extends keyof T> = [T[K]["data"]] extends [never] ? {} : T[K]["data"];

type TargetKeys<T extends States<T>, K extends keyof T> = T[K]["from"] extends readonly (keyof T)[] ? T[K]["from"][number] : never;

type TransitionTargetVal<T extends States<T>, K extends keyof T> = Exclude<{
	[Target in keyof T]: K extends TargetKeys<T, Target> ? Target : never
}[keyof T], K>;

type TransitionTarget<T extends States<T>, K extends keyof T, V = TransitionTargetVal<T, K>> = [V] extends [never] ? keyof T : V;

declare const STATE: unique symbol;

export type StateMachineInstance<T extends States<T>, K extends keyof T> = StateMachine<T> & StateData<T, K> & { [STATE]: K; };

export type StateMachineInstances<T extends States<T>> = { [K in keyof T]: StateMachineInstance<T, K> }[keyof T];

export interface StateMachineType<S extends States<S>> {
	new <K extends keyof S>(init: K): StateMachineInstances<S>;
}

export type State<Type, S extends States<S>, Data extends {}> = {
	readonly from?: readonly Exclude<keyof S, Type>[];
	readonly data?: Data;
}

export type States<T extends States<T>> = {
	readonly [K in keyof T]: State<K, T, any>;
}

export type InferStateMachineTypes<T> = T extends StateMachineType<infer S> ? keyof S : never;
