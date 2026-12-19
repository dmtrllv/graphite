struct Camera {
    view_proj: mat4x4<f32>,
}

@group(0) @binding(0)
var<uniform> camera: Camera;

struct VertexOut {
    @builtin(position) pos: vec4f,
    @location(0) color: vec4f,
}

@vertex
fn vs_main(@builtin(vertex_index) vertex_index: u32) -> VertexOut {
    var positions = array<vec3f, 3>(
        vec3f(0.0, 0.5, -2.0),
        vec3f(-0.5, -0.5, -2.0),
        vec3f(0.5, -0.5, -2.0)
    );

    var colors = array<vec4f, 3>(
        vec4f(1.0, 0.0, 0.0, 1.0),
        vec4f(0.0, 1.0, 0.0, 1.0),
        vec4f(0.0, 0.0, 1.0, 1.0),
    );

    return VertexOut(
        camera.view_proj * vec4f(positions[vertex_index], 1.0),
        colors[vertex_index]
    );
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4f {
    return in.color;
}
