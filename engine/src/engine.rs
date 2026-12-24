use std::any::TypeId;

use anyhow::Result;

use winit::{
    application::ApplicationHandler,
    event_loop::{ActiveEventLoop, ControlFlow, EventLoop},
    window::Window,
};

use crate::subsystem::{SubSystem, SubSystemRegistry};

#[derive(Default, Eq, PartialEq)]
enum EngineStatus {
    #[default]
    Initializing,
    Starting,
    Running,
    Stopping,
}

#[derive(Default)]
pub struct Engine {
    subsystems: SubSystemRegistry,
    main_window: Option<Window>,
    status: EngineStatus,
}

impl Engine {
    pub fn new() -> Result<Self> {
        env_logger::try_init()?;
        Ok(Self::default())
    }

    pub fn register_subsystem<T: SubSystem + Default>(&mut self) -> Result<()> {
        log::debug!("Registered subsystem {:?}...", TypeId::of::<T>());
        self.subsystems.register(T::default())
    }

    pub fn run(mut self) -> Result<()> {
        let event_loop = EventLoop::<EngineEvent>::with_user_event().build()?;
        event_loop.set_control_flow(ControlFlow::Poll);
        event_loop.run_app(&mut self)?;
        Ok(())
    }
}

impl ApplicationHandler<EngineEvent> for Engine {
    fn resumed(&mut self, _event_loop: &winit::event_loop::ActiveEventLoop) {}

    fn about_to_wait(&mut self, event_loop: &ActiveEventLoop) {
        if self.main_window.is_none() && self.status != EngineStatus::Stopping {
            self.status = EngineStatus::Stopping;
            log::debug!("No main window available. Exiting...");
            event_loop.exit();
        }
    }

    fn window_event(
        &mut self,
        _event_loop: &winit::event_loop::ActiveEventLoop,
        _window_id: winit::window::WindowId,
        _event: winit::event::WindowEvent,
    ) {
    }

    fn user_event(&mut self, _event_loop: &ActiveEventLoop, event: EngineEvent) {
        match event {
            EngineEvent::ConsoleCommand(_command) => {
                //Console::handle_command(&command);
            }
        }
    }
}

pub enum EngineEvent {
    ConsoleCommand(String),
}
