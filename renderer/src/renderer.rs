use anyhow::Result;
use engine::subsystem::{SubSystem, SubSystemContext};

pub struct Renderer {
    surface: wgpu::Surface<'static>
}

impl Renderer {
	pub fn new(surface: wgpu::Surface<'static>) -> Self {
		Self {
			surface,
		}
	}
}

impl SubSystem for Renderer {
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
