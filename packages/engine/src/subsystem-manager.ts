import { Subsystem, SubsystemContext, type SubsystemType } from "@graphite/core";
import { assert, StateMachine, type InferStateMachine, type InferStateType } from "@graphite/utils";

type RegisteredSubsystem = {
	readonly subsystem: Subsystem;
	state: SubsystemState;
};

export const SubsystemState = StateMachine.create(
	"Registered",
	"Initializing",
	"Initialized",
	"Starting",
	"Running",
	"Stopping",
	"Stopped",
	"Disposing",
	"Disposed",
	"Error",
);

export type SubsystemState = InferStateMachine<typeof SubsystemState>;
export type SubsystemStateTypes = InferStateType<typeof SubsystemState>;

export class SubsystemManager {
	private readonly subsystems = new Map<SubsystemType, RegisteredSubsystem>();

	public register(subsystem: Subsystem) {
		assert(!this.subsystems.has(subsystem.type));
		this.subsystems.set(subsystem.type, { subsystem, state: new SubsystemState(SubsystemState.State.Registered) });
	}

	public get<T extends Subsystem>(type: SubsystemType): T {
		return assert.notNull(this.subsystems.get(type)).subsystem as T;
	}

	private async transition(from: SubsystemStateTypes, before: SubsystemStateTypes, to: SubsystemStateTypes, callback: (subsystem: Subsystem) => any): Promise<SubsystemError[]> {
		const errors: SubsystemError[] = [];
		await Promise.all(this.subsystems.values().map(async s => s.state.transition({
			from,
			before,
			to,
			error: SubsystemState.State.Error
		}, () => callback(s.subsystem))));
		return errors;
	}

	public async initialize(context: SubsystemContext) {
		return this.transition(
			SubsystemState.State.Registered,
			SubsystemState.State.Initializing,
			SubsystemState.State.Initialized,
			s => s.initialize(context)
		);
	}

	public async start() {
		return this.transition(
			SubsystemState.State.Initialized,
			SubsystemState.State.Starting,
			SubsystemState.State.Running,
			s => s.start()
		);
	}

	public async stop() {
		return this.transition(
			SubsystemState.State.Running,
			SubsystemState.State.Stopping,
			SubsystemState.State.Stopped,
			s => s.stop()
		);
	}

	public dispose() {
		return this.transition(
			SubsystemState.State.Running,
			SubsystemState.State.Stopping,
			SubsystemState.State.Stopped,
			s => s.stop()
		);
	}
}

export class SubsystemError {
	public readonly subsystem: Subsystem;
	public readonly error: any;

	public constructor(subsystem: Subsystem, error: any) {
		this.subsystem = subsystem;
		this.error = error;
	}
}
