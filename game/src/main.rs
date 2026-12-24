#![cfg_attr(debug_assertions, allow(dead_code))]

use anyhow::Result;
use engine::engine::Engine;

use crate::game::GraphiteGame;

mod game;
mod world;

fn main() -> Result<()> {
    Engine::new(GraphiteGame::new())?.run()
}