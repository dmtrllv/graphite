use glam::IVec3;

pub const CHUNK_SIZE: u32 = 16;

pub struct Chunk {
    pub position: IVec3,
    pub vertex_buffer: wgpu::Buffer,
    pub vertex_count: u32,
}

impl Chunk {
    pub fn new(device: &wgpu::Device, position: IVec3) -> Self {
        let vertex_buffer = device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("Chunk Vertex Buffer"),
            size: 1536 * std::mem::size_of::<Vertex>() as u64,
            usage: wgpu::BufferUsages::STORAGE | wgpu::BufferUsages::VERTEX,
            mapped_at_creation: false,
        });

        Self {
            position,
            vertex_buffer,
            vertex_count: 1536,
        }
    }
}

#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
pub struct Vertex {
    pub position: [f32; 3],
    pub color: u32,
}
