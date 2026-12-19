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
    var positions = array<vec3f, 8>(
            vec3f(-0.5, -0.5, -3.0),
            vec3f(0.5, -0.5, -3.0),
            vec3f(0.5, 0.5, -3.0),
            vec3f(-0.5, 0.5, -3.0),
            vec3f(-0.5, -0.5, -2.0),
            vec3f(0.5, -0.5, -2.0),
            vec3f(0.5, 0.5, -2.0),
            vec3f(-0.5, 0.5, -2.0),
        );

    var colors = array<vec4f, 8>(
            vec4f(1.0, 0.0, 0.0, 1.0),
            vec4f(0.0, 1.0, 0.0, 1.0),
            vec4f(0.0, 0.0, 1.0, 1.0),
            vec4f(1.0, 1.0, 0.0, 1.0),
            vec4f(1.0, 0.0, 1.0, 1.0),
            vec4f(0.0, 1.0, 1.0, 1.0),
            vec4f(1.0, 0.5, 0.0, 1.0),
            vec4f(1.0, 1.0, 1.0, 1.0),
        );

    var indices = array<u32, 36>(
            // Front (+Z)
            0,
            1,
            2,
            0,
            2,
            3,
            // Back (-Z)
            5,
            4,
            7,
            5,
            7,
            6,
            // Left (-X)
            4,
            0,
            3,
            4,
            3,
            7,
            // Right (+X)
            1,
            5,
            6,
            1,
            6,
            2,
            // Top (+Y)
            3,
            2,
            6,
            3,
            6,
            7,
            // Bottom (-Y)
            4,
            5,
            1,
            4,
            1,
            0,
        );

    let index = indices[vertex_index];

    return VertexOut(camera.view_proj * vec4f(positions[index], 1.0), colors[index]);
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4f {
    return in.color;
}
