import { createEnum, Err, Ok, Result, type Enum, type EnumValue } from "@graphite/utils";

export class StateMachine<T extends readonly string[]> {
	public static readonly create = <T extends readonly string[]>(...states: T): StateMachineType<T> => {
		return class extends StateMachine<T> {
			public static override readonly State = createEnum(...states);
		} as any;
	}

	declare public static readonly State: Enum<any>;

	public state: EnumValue<T>;

	private constructor(start: EnumValue<T>) {
		this.state = start;
	}

	public async transition<U>({ from, before, to, error }: StateTransition<T>, callback: () => U | Promise<U>): Promise<Result<U, TransitionError>> {
		const fromArr = !Array.isArray(from) ? [from] : from;

		if (!fromArr.find(state => state === this.state))
			return Err(new TransitionError(`State is not one of ${fromArr.join(", ")}`));

		if (before)
			this.state = before;

		try {
			const result = await callback();
			this.state = to;
			return Ok(result);
		} catch (e) {
			if (error)
				this.state = error;
			return Err(new TransitionError("Error", e));
		}
	}
}

export class TransitionError extends Error {
	public originalError: any;

	public constructor(message: string, error?: any) {
		super(message);
		this.originalError = error;
	}
}

export type StateTransition<T extends readonly string[]> = {
	readonly from: EnumValue<T> | EnumValue<T>[];
	readonly before?: EnumValue<T>;
	readonly to: EnumValue<T>;
	readonly error?: EnumValue<T>;
}

export interface StateMachineType<T extends readonly string[]> {
	new(start: EnumValue<T>): StateMachine<T>;
	readonly State: Enum<T>;
}

export type InferStateMachine<T> = T extends StateMachineType<any> ? InstanceType<T> : never;
export type InferStateType<T> = T extends StateMachineType<infer U> ? EnumValue<U> : never;