use anyhow::Result;
use engine::{engine::{EngineContext, EngineInitContext}, game::Game};
use gpu::gpu::Gpu;
use renderer::renderer::Renderer;

use crate::world::World;

pub struct GraphiteGame {
	world: World
}

impl GraphiteGame {
    pub fn new() -> Self {
        Self {
			world: World::new()
		}
    }
}

impl Game for GraphiteGame {
    async fn init(&mut self, mut ctx: EngineInitContext<'_>) -> Result<()> {
        let (gpu, surface) = Gpu::create(ctx.display.clone(), ctx.main_window.clone()).await?;

        let renderer = Renderer::new(&gpu, surface, ctx.main_window.clone());

        ctx.register_subsystem(gpu)?;
        ctx.register_subsystem(renderer)?;

        Ok(())
    }

	async fn start(&mut self, mut ctx: EngineContext<'_>) -> Result<()> {
		ctx.get_subsystem_mut::<Gpu>()?;
		
		Ok(())
	}
}
