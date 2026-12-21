struct BlockDefinition {
    palette_offset: u32,
    palette_length: u32,
}

struct Vertex {
    position: vec3f,
    color: u32,
}

@group(0) @binding(0)
var<storage, read> block_definitions: array<BlockDefinition>;

@group(0) @binding(1)
var<storage, read> palette: array<u32>;

@group(0) @binding(2)
var<storage, read> colors: array<u32>;

@group(0) @binding(3)
var<storage, read_write> vertices: array<Vertex>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
    let x = id.x % 16u;
    let z = id.x / 16u;

    if z >= 16u {
        return;
    }

    let block = block_definitions[0];

    let color_index = palette[block.palette_offset];
    let color = color_index;

    let output_index = id.x * 6u;

    let x0 = f32(x);
    let x1 = x0 + 1.0;
    let z0 = f32(z);
    let z1 = z0 + 1.0;

    write_quad(
        output_index,
        vec3f(x0, 1.0, z0),
        vec3f(x1, 1.0, z0),
        vec3f(x1, 1.0, z1),
        vec3f(x0, 1.0, z1),
        color,
    );
}

fn write_quad(index: u32, a: vec3f, b: vec3f, c: vec3f, d: vec3f, color: u32) {
    vertices[index + 0u] = Vertex(a, color);
    vertices[index + 1u] = Vertex(b, color);
    vertices[index + 2u] = Vertex(c, color);

    vertices[index + 3u] = Vertex(a, color);
    vertices[index + 4u] = Vertex(c, color);
    vertices[index + 5u] = Vertex(d, color);
}
