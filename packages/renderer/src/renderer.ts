import { Schedule, Subsystem, SubsystemContext } from "@graphite/core";
import { RendererConfig } from "./config";
import { Gpu } from "@graphite/gpu";
import { Resources } from "@graphite/resources";

@Subsystem.register({
	id: "graphite.renderer",
	name: "Graphite Renderer",
	config: RendererConfig,
	requires: [Gpu, Resources]
})
export class Renderer extends Subsystem<RendererConfig> {
	public override initialize(ctx: SubsystemContext) {
		ctx.scheduler.register(Schedule.Render, this.render)
	}

	private readonly render = () => {
		console.log("render");
	}
}