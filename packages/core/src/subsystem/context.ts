import type { ResourceManagerMap } from "../resource";
import type { Scheduler } from "../scheduler";

export class SubsystemContext {
	public readonly scheduler: Scheduler;
	public readonly resources: ResourceManagerMap;

	public constructor(scheduler: Scheduler, resources: ResourceManagerMap) {
		this.scheduler = scheduler;
		this.resources = resources;
	}
}