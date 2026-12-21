struct Camera {
    view_proj: mat4x4<f32>,
}

@group(0) @binding(0)
var<uniform> camera: Camera;

struct VertexInput {
    @location(0) position: vec3f,
    @location(1) color: u32,
};

struct VertexOut {
    @builtin(position) pos: vec4f,
    @location(0) @interpolate(flat) color_index: u32,
};

@group(1) @binding(0)
var<storage, read> colors: array<u32>;

@vertex
fn vs_main(in: VertexInput) -> VertexOut {
    var out: VertexOut;
    out.pos = camera.view_proj * vec4f(in.position, 1.0);
    out.color_index = in.color;
    return out;
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4f {
    let color = colors[in.color_index];

    return vec4f(
        f32((color >> 24u) & 0xffu) / 255.0,
        f32((color >> 16u) & 0xffu) / 255.0,
        f32((color >> 8u) & 0xffu) / 255.0,
        f32(color & 0xffu) / 255.0
    );
}