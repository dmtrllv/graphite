import { Subsystem, type SubsystemType } from "@graphite/core";
import { assert } from "@graphite/utils";

export class SubsystemManager {
	private readonly subsystems = new Map<SubsystemType, Subsystem>();

	public register(subsystem: Subsystem) {
		assert(!this.subsystems.has(subsystem.type));
		this.subsystems.set(subsystem.type, subsystem);
	}

	public get<T extends Subsystem>(type: SubsystemType): T {
		return assert.notNull(this.subsystems.get(type)) as T;
	}

	public initialize() {
		
	}

	public dispose() {

	}

}