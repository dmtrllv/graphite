import { ArchManager } from "./arch";
import { Entity } from "./entity";
import { type System, type SystemType } from "./system";

export class Ecs {
	public static readonly create = () => new Ecs();

	private readonly systems: Map<SystemType<any>, System<any>>;

	private readonly archManager: ArchManager;

	private constructor() {
		this.systems = new Map();
		this.archManager = new ArchManager(this.systems);
	}

	public register(SystemType: SystemType<any>) {
		if (!this.systems.has(SystemType))
			this.systems.set(SystemType, new SystemType(SystemType.args));
		return this;
	}

	public entity(): Entity {
		return new Entity(this.archManager.root.alloc(), this.archManager.root);
	}

	public run() {

		return this;
	}
}