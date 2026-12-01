import { Subsystem } from "@graphite/core";
import { ResourcesConfig } from "./config";

@Subsystem.register({
	id: "graphite.resources",
	name: "Graphite Resources",
	config: ResourcesConfig,
})
export class Resources extends Subsystem<ResourcesConfig> {

}