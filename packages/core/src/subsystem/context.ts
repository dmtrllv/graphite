import type { ResourceManagerMap } from "../resource";
import type { Scheduler } from "../scheduler";
import type { Subsystem, SubsystemType } from "./subsystem";

export class SubsystemContext {
	public readonly subsystems: SubsystemMap;
	public readonly scheduler: Scheduler;
	public readonly resources: ResourceManagerMap;
	
	public constructor(subsystems: SubsystemMap, scheduler: Scheduler, resources: ResourceManagerMap) {
		this.subsystems = subsystems
		this.scheduler = scheduler;
		this.resources = resources;
	}
}

export interface SubsystemMap {
	get<T extends Subsystem<any>>(type: SubsystemType<T, any>): T;
};