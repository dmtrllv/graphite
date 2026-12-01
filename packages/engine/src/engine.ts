import { SubsystemManager } from "./subsystem-manager";

export class Engine {
	public readonly subsystems = new SubsystemManager();

	public constructor() {}
}