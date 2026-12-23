#![cfg_attr(debug_assertions, allow(dead_code))]

use anyhow::Result;
use winit::event_loop::{ControlFlow, EventLoop};

use crate::app::{App, AppEvent};

mod app;
mod camera;
mod console;
mod renderer;
mod world;
mod player;
mod input;
mod generation;
mod core;
mod gpu;

#[tokio::main]
async fn main() -> Result<()> {
    env_logger::try_init()?;

    let event_loop = EventLoop::<AppEvent>::with_user_event().build()?;

    event_loop.set_control_flow(ControlFlow::Poll);

    let mut app = App::new(event_loop.create_proxy())?;

    event_loop.run_app(&mut app)?;

    Ok(())
}
