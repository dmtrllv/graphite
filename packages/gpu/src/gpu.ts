import { Subsystem } from "@graphite/core";
import { GpuConfig } from "./config";

@Subsystem.register({
	id: "graphite.gpu",
	name: "Graphite GPU",
	config: GpuConfig,
})
export class Gpu extends Subsystem<GpuConfig> {

}