#![cfg_attr(debug_assertions, allow(dead_code))]

use anyhow::Result;
use engine::engine::Engine;
use gpu::gpu::Gpu;
use renderer::renderer::Renderer;

use crate::game::GraphiteGame;

mod game;

fn main() -> Result<()> {
    Engine::new(GraphiteGame::new(), |mut ctx| {
        Box::pin(async move {
            let (gpu, surface) = Gpu::create(ctx.display.clone(), ctx.main_window.clone()).await?;

            let renderer = Renderer::new(surface);

            ctx.register_subsystem(gpu)?;
            ctx.register_subsystem(renderer)?;

            Ok(())
        })
    })?
    .run()
}
