import { ArchManager } from "./arch";
import { Entity } from "./entity";
import { Query } from "./query";
import { type System, type SystemType } from "./system";

export class Ecs {
	public static readonly create = () => new Ecs();

	private readonly systems: Map<SystemType<any>, System>;

	private readonly archManager: ArchManager;

	private constructor() {
		this.systems = new Map();
		this.archManager = new ArchManager(this.systems);
	}

	public register(SystemType: SystemType<any>) {
		if (!this.systems.has(SystemType))
			this.systems.set(SystemType, new SystemType(this.archManager, SystemType.args));
		return this;
	}

	public entity(): Entity {
		return new Entity(this.archManager.root.alloc(), this.archManager.root);
	}

	public runSystem(SystemType: SystemType<any>) {
		const system = this.systems.get(SystemType);
		if(system) {
			system.run(...system.args.map(arg => arg instanceof Query ? arg.entities() : arg));
		}
		return this;
	}

	public run() {

		return this;
	}
}