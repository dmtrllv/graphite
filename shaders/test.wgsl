struct VertexOut {
	@builtin(position) pos: vec4f,
	@location(0) color: vec4f,
}

@vertex
fn vs_main(@builtin(vertex_index) vertex_index: u32) -> VertexOut {
    var positions = array<vec2f, 3>(
        vec2f(0.0, 0.5),
        vec2f(-0.5, -0.5),
        vec2f(0.5, -0.5)
    );

	var colors = array<vec4f,3>(
		vec4f(1.0, 0.0, 0.0, 1.0),
		vec4f(0.0, 1.0, 0.0, 1.0),
		vec4f(0.0, 0.0, 1.0, 1.0),
	);

    return VertexOut(vec4f(positions[vertex_index], 0.0, 1.0), colors[vertex_index]);
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4f {
    return in.color;
}
