import { Resource, ResourceLoader } from "@graphite/core";
import { Gpu } from "../gpu";
import { parseWgslSource, type ParsedGpuShaderDescription } from ".";

class GpuShaderDescriptionLoader extends ResourceLoader<Gpu, GpuShaderDescription> {
	private readonly shaders = new Map<string, GpuShaderDescription>();

	public override load(id: string, source: string) {
		if (!this.shaders.has(id)) 
			this.shaders.set(id, new GpuShaderDescription(id, source, parseWgslSource(source)));
		return this.shaders.get(id)!;
	}

	public override unload(resource: GpuShaderDescription) {
		this.shaders.delete(resource.id);
	}
}

@Gpu.register(GpuShaderDescriptionLoader)
export class GpuShaderDescription extends Resource<GpuShaderDescriptionLoader> {
	public readonly id: string;
	public readonly source: string;
	public readonly description: ParsedGpuShaderDescription;

	public constructor(id: string, source: string, description: ParsedGpuShaderDescription) {
		super();
		this.id = id;
		this.source = source;
		this.description = description;
	}
}
