use std::{any::TypeId, sync::Arc};

use anyhow::Result;
use engine::subsystem::{SubSystem, SubSystemContext};
use gpu::gpu::Gpu;
use winit::window::Window;

pub struct Renderer {
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
}

impl Renderer {
    const DEPENDENCIES: &'static [TypeId] = &[TypeId::of::<Gpu>()];

    pub fn new(gpu: &Gpu, surface: wgpu::Surface<'static>, window: Arc<Window>) -> Self {
        let size = window.inner_size();

        let capabilities = surface.get_capabilities(&gpu.adapter);

        let format = capabilities
            .formats
            .iter()
            .copied()
            .find(|format| {
                matches!(
                    format,
                    wgpu::TextureFormat::Bgra8UnormSrgb | wgpu::TextureFormat::Rgba8UnormSrgb
                )
            })
            .unwrap_or(capabilities.formats[0]);

        let config = wgpu::SurfaceConfiguration {
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            format,
            width: size.width.max(1),
            height: size.height.max(1),
            present_mode: wgpu::PresentMode::Fifo,
            alpha_mode: capabilities.alpha_modes[0],
            view_formats: vec![],
            desired_maximum_frame_latency: 2,
            color_space: wgpu::SurfaceColorSpace::Srgb,
        };

        surface.configure(&gpu.device, &config);

        Self { surface, config }
    }
}

impl SubSystem for Renderer {
    fn dependencies(&self) -> &'static [TypeId] {
        Self::DEPENDENCIES
    }

    fn init(&mut self, ctx: &SubSystemContext) -> Result<()> {
        Ok(())
    }

    fn start(&mut self) -> Result<()> {
        Ok(())
    }

    fn stop(&mut self) -> Result<()> {
        Ok(())
    }
}
