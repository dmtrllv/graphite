use wgpu::util::DeviceExt;

use crate::generation::block::BlockRegistry;

pub struct BlockDefinitionBuffers {
    definitions: wgpu::Buffer,
    palette: wgpu::Buffer,
    pub colors: wgpu::Buffer,
}

impl BlockDefinitionBuffers {
    pub fn new(device: &wgpu::Device, registry: &BlockRegistry) -> Self {
        let mut definitions = Vec::new();
        let mut palette = Vec::new();

        for block in &registry.blocks {
            let offset = palette.len();

            palette.extend(block.palette.iter().map(|id| id.0 as u32));

            definitions.push(BlockDefinition {
                palette_offset: offset as u32,
                palette_length: block.palette.len() as u32,
            });
        }

        let definitions = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("Block Definitions"),
            contents: bytemuck::cast_slice(&definitions),
            usage: wgpu::BufferUsages::STORAGE,
        });

        let palette = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("Block Palette"),
            contents: bytemuck::cast_slice(&palette),
            usage: wgpu::BufferUsages::STORAGE,
        });

        let colors = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("Block Colors"),
            contents: bytemuck::cast_slice(&registry.colors),
            usage: wgpu::BufferUsages::STORAGE,
        });

        Self {
            definitions,
            palette,
            colors,
        }
    }

    pub fn bind_group_entries(&self) -> [wgpu::BindGroupEntry<'_>; 3] {
        [
            wgpu::BindGroupEntry {
                binding: 0,
                resource: self.definitions.as_entire_binding(),
            },
            wgpu::BindGroupEntry {
                binding: 1,
                resource: self.palette.as_entire_binding(),
            },
            wgpu::BindGroupEntry {
                binding: 2,
                resource: self.colors.as_entire_binding(),
            },
        ]
    }
}

#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
pub struct BlockDefinition {
    pub palette_offset: u32,
    pub palette_length: u32,
}
