use anyhow::Result;
use winit::{
    application::ApplicationHandler,
    event_loop::{ActiveEventLoop, EventLoopProxy},
};

use crate::{
    console::Console,
    core::subsystem::{SubSystem, SubSystemRegistry},
};

pub struct Engine {
    subsystems: SubSystemRegistry,
    event_loop: EventLoopProxy<EngineEvent>,
}

impl Engine {
    pub fn new(event_loop: EventLoopProxy<EngineEvent>) -> Result<Self> {
        Ok(Self {
            subsystems: SubSystemRegistry::default(),
            event_loop,
        })
    }

    pub fn register_subsystem<T: SubSystem + Default>(&mut self) -> Result<()> {
        self.subsystems.register(T::default())
    }

    pub fn run() {}
}

impl ApplicationHandler<EngineEvent> for Engine {
    fn resumed(&mut self, _event_loop: &winit::event_loop::ActiveEventLoop) {
        todo!()
    }

    fn window_event(
        &mut self,
        _event_loop: &winit::event_loop::ActiveEventLoop,
        _window_id: winit::window::WindowId,
        _event: winit::event::WindowEvent,
    ) {
        todo!()
    }

    fn user_event(&mut self, _event_loop: &ActiveEventLoop, event: EngineEvent) {
        match event {
            EngineEvent::ConsoleCommand(command) => {
                Console::handle_command(&command);
            }
        }
    }
}

pub enum EngineEvent {
    ConsoleCommand(String),
}
