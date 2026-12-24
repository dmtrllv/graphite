#![cfg_attr(debug_assertions, allow(dead_code))]

use anyhow::Result;
use engine::engine::Engine;
use gpu::gpu::GPU;

fn main() -> Result<()> {
	let mut engine = Engine::new()?;

	engine.register_subsystem::<GPU>()?;
	
    engine.run()
}