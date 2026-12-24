use std::sync::Arc;

use anyhow::Result;
use engine::subsystem::{SubSystem, SubSystemContext};
use winit::{event_loop::OwnedDisplayHandle, window::Window};

use crate::buffers::BufferManager;

pub struct Gpu {
    pub instance: wgpu::Instance,
	pub adapter: wgpu::Adapter,
    pub device: wgpu::Device,
    pub queue: wgpu::Queue,
	pub buffers: BufferManager,
}

impl Gpu {
    pub async fn create(
        display: Arc<OwnedDisplayHandle>,
        window: Arc<Window>,
    ) -> Result<(Self, wgpu::Surface<'static>)> {
        let instance = wgpu::Instance::new(wgpu::InstanceDescriptor {
            backends: Default::default(),
            flags: Default::default(),
            memory_budget_thresholds: Default::default(),
            backend_options: Default::default(),
            display: Some(Box::new(display)),
        });

        let surface = instance.create_surface(window)?;

        let adapter = instance
            .request_adapter(&wgpu::RequestAdapterOptionsBase {
                power_preference: wgpu::PowerPreference::HighPerformance,
                force_fallback_adapter: false,
                compatible_surface: Some(&surface),
                apply_limit_buckets: false,
            })
            .await?;

        let (device, queue) = adapter
            .request_device(&wgpu::wgt::DeviceDescriptor {
                ..Default::default()
            })
            .await?;

        let gpu = Self {
            instance,
			adapter,
            device,
            queue,
			buffers: Default::default(),
        };

        Ok((gpu, surface))
    }
}

impl SubSystem for Gpu {
    fn init(&mut self, _ctx: &SubSystemContext) -> Result<()> {
        Ok(())
    }

    fn start(&mut self) -> Result<()> {
        Ok(())
    }

    fn stop(&mut self) -> Result<()> {
        Ok(())
    }
}
