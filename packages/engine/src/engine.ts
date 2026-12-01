import { StateMachine, type InferStateMachine, type InferStateType } from "@graphite/utils";
import { SubsystemManager } from "./subsystem-manager";
import { SubsystemContext } from "@graphite/core";
import { EngineScheduler } from "./scheduler";


export const EngineState = StateMachine.create(
	"Constructed",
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

export type EngineState = InferStateMachine<typeof EngineState>;
export type EngineStateTypes = InferStateType<typeof EngineState>;

export class Engine {
	private readonly state = new EngineState(EngineState.State.Constructed);

	private readonly scheduler = new EngineScheduler();
	public readonly subsystems = new SubsystemManager();

	public constructor() { }

	public async initialize() {
		this.state.transition({
			from: EngineState.State.Constructed,
			before: EngineState.State.Initializing,
			to: EngineState.State.Initialized,
		}, () => this.subsystems.initialize(new SubsystemContext(this.scheduler)));
	}

	public async start() {
		this.state.transition({
			from: EngineState.State.Initialized,
			before: EngineState.State.Starting,
			to: EngineState.State.Running,
		}, () => this.subsystems.start());
	}

	public async stop() {
		this.state.transition({
			from: EngineState.State.Running,
			before: EngineState.State.Stopping,
			to: EngineState.State.Stopped,
		}, () => this.subsystems.stop());
	}

	public dispose() {
		this.state.transition({
			from: EngineState.State.Running,
			before: EngineState.State.Stopping,
			to: EngineState.State.Stopped,
		}, () => this.subsystems.dispose());
	}
}