struct Test {
	a: array<f32, 10>,
}

struct CameraUniforms {
	view: mat4x4<f32>,
	projection: mat4x4f,
	viewProjection: mat4x4f,
};

// todo 
//@bind(renderer.frame.camera)
@group(0) @binding(0)
var<uniform> camera: CameraUniforms;

@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
	var positions = array<vec3f, 4>(
		vec3f(-1, 1, 0.0),
		vec3f(-1, -1, 0.0),
		vec3f(1, 1, 0.0),
		vec3f(1, -1, 0.0),
	);
	return camera.viewProjection * vec4f(positions[index], 1.0);
}

@fragment
fn fragmentMain() -> @location(0) vec4f {
	return vec4f(0.7, 0.6, 0.5, 1.0);
}