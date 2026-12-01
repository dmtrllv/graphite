import type { Scheduler } from "../scheduler";

export class SubsystemContext {
	public readonly scheduler: Scheduler;

	public constructor(scheduler: Scheduler) {
		this.scheduler = scheduler;
	}
}