import { Schedule, Subsystem, SubsystemContext } from "@graphite/core";
import { RendererConfig } from "./config";

@Subsystem.register({
	id: "graphite.renderer",
	name: "Graphite Renderer",
	config: RendererConfig
})
export class Renderer extends Subsystem<RendererConfig> {
	public override initialize(ctx: SubsystemContext) {
		ctx.scheduler.register(Schedule.Render, this.render)
	}

	private readonly render = () => {
		console.log("render");
	}
}