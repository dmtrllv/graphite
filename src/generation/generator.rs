use crate::generation::{
    block::BlockRegistry, block_buffer::BlockDefinitionBuffers, chunk::Chunk, pipeline::Pipeline,
};

pub struct Generator {
    block_definitions: BlockDefinitionBuffers,
    pipeline: Pipeline,
}

impl Generator {
    pub fn new(device: &wgpu::Device, registry: &BlockRegistry) -> Self {
        Self {
            block_definitions: BlockDefinitionBuffers::new(device, registry),
            pipeline: Pipeline::new(device),
        }
    }

    pub fn generate_chunk(&self, device: &wgpu::Device, queue: &wgpu::Queue, chunk: &mut Chunk) {
        let entries: [wgpu::BindGroupEntry<'_>; 4] = std::array::from_fn(|i| {
            if i < 3 {
                self.block_definitions.bind_group_entries()[i].clone()
            } else {
                wgpu::BindGroupEntry {
                    binding: 3,
                    resource: chunk.vertex_buffer.as_entire_binding(),
                }
            }
        });

        let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("Chunk Generator Bind Group"),
            layout: &self.pipeline.bind_group_layout,
            entries: &entries,
        });

        let mut encoder = device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("Chunk Generation"),
        });

        {
            let mut pass = encoder.begin_compute_pass(&wgpu::ComputePassDescriptor {
                label: Some("Chunk Generation"),
                timestamp_writes: None,
            });

            pass.set_pipeline(&self.pipeline.pipeline);
            pass.set_bind_group(0, &bind_group, &[]);
            pass.dispatch_workgroups(4, 1, 1);
        }

        queue.submit(Some(encoder.finish()));
    }
}
