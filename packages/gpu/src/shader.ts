import { Resource, ResourceLoader } from "@graphite/core";
import { Gpu } from "./gpu";
import { parseWgslSource, type GpuShaderDescription } from "./wgsl";

class GpuShaderLoader extends ResourceLoader<Gpu, GpuShader> {
	private readonly shaders = new Map<string, GpuShader>();

	override load(id: string, source?: string) {
		if (!this.shaders.has(id)) {
			if (!source)
				throw new Error(`Shader is not loaded an no source is provided!`);
			const description = parseWgslSource(source);
			console.log(description);
			const module = this.manager.device.createShaderModule({ code: source });
			const shader = new GpuShader(id, module, description);
			this.shaders.set(id, shader);
		}
		return this.shaders.get(id)!;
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
