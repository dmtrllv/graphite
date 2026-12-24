use std::sync::Arc;

use anyhow::Result;

use tokio::runtime::Runtime;
use winit::{
    application::ApplicationHandler,
    event_loop::{ActiveEventLoop, ControlFlow, EventLoop, OwnedDisplayHandle},
    window::{Window, WindowAttributes},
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

pub struct Engine<F>
where
    F: for<'a> AsyncFnOnce(InitContext<'a>) -> Result<()> + 'static,
{
    subsystems: SubSystemRegistry,
    main_window: Option<Arc<Window>>,
    status: EngineStatus,
    init: Option<F>,
    runtime: Runtime,
}

impl<F> Engine<F>
where
    F: for<'a> AsyncFnOnce(InitContext<'a>) -> Result<()> + 'static,
{
    pub fn new(init: F) -> Result<Self> {
        env_logger::try_init()?;

        let runtime = tokio::runtime::Builder::new_multi_thread()
            .enable_all()
            .build()?;

        Ok(Self {
            subsystems: Default::default(),
            main_window: Default::default(),
            status: Default::default(),
            init: Some(init),
            runtime,
        })
    }

    pub fn run(mut self) -> Result<()> {
        let event_loop = EventLoop::<EngineEvent>::with_user_event().build()?;
        event_loop.set_control_flow(ControlFlow::Poll);
        event_loop.run_app(&mut self)?;
        Ok(())
    }
}

impl<F> ApplicationHandler<EngineEvent> for Engine<F>
where
    F: for<'a> AsyncFnOnce(InitContext<'a>) -> Result<()> + 'static,
{
    fn resumed(&mut self, event_loop: &winit::event_loop::ActiveEventLoop) {
        if self.main_window.is_some() || self.status != EngineStatus::Initializing {
            return;
        }

        let window = event_loop.create_window(WindowAttributes::default());
        let display = event_loop.owned_display_handle();

        let window = match window {
            Ok(window) => Arc::new(window),
            Err(err) => {
                log::error!("{err}");
                return;
            }
        };

        let ctx = InitContext {
            main_window: window.clone(),
            display: Arc::new(display),
            subsystems: &mut self.subsystems,
        };

        let result = self.runtime.block_on(async {
            if let Some(init) = self.init.take() {
                init(ctx).await?;
            }

            Ok::<(), anyhow::Error>(())
        });

        if let Err(err) = result {
            log::error!("Initialization failed: {err:#}");
            event_loop.exit();
        }

        self.main_window = Some(window);
    }

    fn about_to_wait(&mut self, event_loop: &ActiveEventLoop) {
        if self.main_window.is_none() && self.status != EngineStatus::Stopping {
            self.status = EngineStatus::Stopping;
            log::debug!("No main window available. Exiting...");
            event_loop.exit();
        }
    }

    fn window_event(
        &mut self,
        event_loop: &ActiveEventLoop,
        window_id: winit::window::WindowId,
        event: winit::event::WindowEvent,
    ) {
        if Some(window_id) != self.main_window.as_ref().map(|w| w.id()) {
            return;
        }

        if let winit::event::WindowEvent::CloseRequested = event {
            event_loop.exit();
        }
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

pub struct InitContext<'engine> {
    pub main_window: Arc<Window>,
    pub display: Arc<OwnedDisplayHandle>,
    pub subsystems: &'engine mut SubSystemRegistry,
}

impl<'engine> InitContext<'engine> {
    pub fn register_subsystem<T: SubSystem>(&mut self, subsystem: T) -> Result<()> {
        log::debug!("Registered subsystem {:?}...", subsystem.type_id());
        self.subsystems.register(subsystem)
    }
}
