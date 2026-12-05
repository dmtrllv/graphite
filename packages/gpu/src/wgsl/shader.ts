import { Resource, ResourceLoader } from "@graphite/core";
import { Gpu } from "../gpu";
import type { GpuShaderDescription } from "./description";

class GpuShaderLoader extends ResourceLoader<Gpu, GpuShader> {
	private readonly shaders = new Map<string, GpuShader>();

	public override load(description: GpuShaderDescription) {
		if (!this.shaders.has(description.id)) {
			if (!description.source)
				throw new Error(`Shader is not loaded and no source is provided!`);
			const module = this.manager.device.createShaderModule({ code: description.source });
			const shader = new GpuShader(description.id, module, description);
			this.shaders.set(description.id, shader);
		}
		return this.shaders.get(description.id)!;
	}

	public override unload(resource: GpuShader) {
		this.shaders.delete(resource.id);
	}
}

@Gpu.register(GpuShaderLoader)
export class GpuShader extends Resource<GpuShaderLoader> {
	public readonly id: string;
	public readonly module: GPUShaderModule;
	public readonly description: GpuShaderDescription;

	public constructor(id: string, module: GPUShaderModule, description: GpuShaderDescription) {
		super();
		this.id = id;
		this.module = module;
		this.description = description;
	}
}
