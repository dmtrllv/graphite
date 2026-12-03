import { ResourceLoader } from "@graphite/core";
import type { Gpu } from "./gpu";
import { GpuShader } from "./shader";

export class GpuShaderLoader extends ResourceLoader<Gpu, GpuShader> {
	private readonly shaders = new Map<string, GpuShader>();

	override load(id: string, source?: string) {
		if (!this.shaders.has(id)) {
			if (!source)
				throw new Error(`Shader is not loaded an no source is provided!`);
			const module = this.manager.device.createShaderModule({ code: source });
			const shader = new GpuShader(id, module);
			this.shaders.set(id, shader);
		}
		return this.shaders.get(id)!;
	}

	public override unload(resource: GpuShader) {
		this.shaders.delete(resource.id);
	}
}
