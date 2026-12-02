import { config, SubsystemConfig } from "@graphite/core";

@SubsystemConfig.register()
export class RendererConfig extends SubsystemConfig {
	@config(Boolean, {
		label: "vsync"
	})
	public accessor vsync: boolean = false;
}