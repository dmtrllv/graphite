import { StateMachine, type InferStateMachineTypes } from "@graphite/utils";

export const EngineState = StateMachine.create({
	constructed: {},
	initializing: {
		from: ["constructed"]
	},
	initialized: {
		from: ["initializing"]
	},
	starting: {
		from: ["initialized", "stopped"]
	},
	running: {
		from: ["starting"]
	},
	stopping: {
		from: ["initialized", "running"]
	},
	stopped: {
		from: ["stopping"]
	},
	disposing: {
		from: ["initialized", "initializing", "stopped", "stopping", "starting", "running", "stopped"]
	},
	disposed: {
		from: ["disposing"]
	},
	errored: {
		data: {
			errors: [] as any[]
		}
	}
});

export type EngineStateType = InferStateMachineTypes<typeof EngineState>;
