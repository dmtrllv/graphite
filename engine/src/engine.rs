use std::{pin::Pin, sync::Arc};

use anyhow::Result;

use tokio::runtime::Runtime;
use winit::{
    application::ApplicationHandler,
    event_loop::{ActiveEventLoop, ControlFlow, EventLoop, OwnedDisplayHandle},
    window::{Window, WindowAttributes},
};

use crate::{
    game::Game,
    subsystem::{SubSystem, SubSystemRegistry},
};

#[derive(Default, Eq, PartialEq)]
enum EngineStatus {
    #[default]
    Initializing,
    Starting,
    Running,
    Stopping,
}

pub struct Engine {
    subsystems: SubSystemRegistry,
    main_window: Option<Arc<Window>>,
    status: EngineStatus,
    init: Option<InitFn>,
    runtime: Runtime,
    game: Box<dyn Game>,
}

type InitFn = Box<
    dyn for<'a> FnOnce(EngineInitContext<'a>) -> Pin<Box<dyn Future<Output = Result<()>> + 'a>>
        + 'static,
>;

impl Engine {
    pub fn new<T: Game + 'static>(
        game: T,
        init: impl for<'a> FnOnce(
            EngineInitContext<'a>,
        ) -> Pin<Box<dyn Future<Output = Result<()>> + 'a>>
        + 'static,
    ) -> Result<Self> {
        env_logger::try_init()?;

        let runtime = tokio::runtime::Builder::new_multi_thread()
            .enable_all()
            .build()?;

        Ok(Self {
            subsystems: Default::default(),
            main_window: Default::default(),
            status: Default::default(),
            init: Some(Box::new(init)),
            runtime,
            game: Box::new(game),
        })
    }

    pub fn run(mut self) -> Result<()> {
        let event_loop = EventLoop::<EngineEvent>::with_user_event().build()?;
        event_loop.set_control_flow(ControlFlow::Poll);
        event_loop.run_app(&mut self)?;
        Ok(())
    }
}

impl ApplicationHandler<EngineEvent> for Engine {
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

        let ctx = EngineInitContext {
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

        if let Err(err) = self.subsystems.init() {
            log::error!("Initialization failed: {err:#}");
            event_loop.exit();
        }

		if let Err(err) = self.subsystems.start() {
            log::error!("Start failed: {err:#}");
            event_loop.exit();
        }

        let ctx = EngineContext {
            window: window.clone(),
            subsystems: &mut self.subsystems,
        };

        if let Err(err) = self.game.init(&ctx) {
            log::error!("Initialization failed: {err:#}");
            event_loop.exit();
        }

        if let Err(err) = self.game.start(&ctx) {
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
            if let Some(window) = &self.main_window {
                let ctx = EngineContext {
                    window: window.clone(),
                    subsystems: &mut self.subsystems,
                };

                if let Err(err) = self.game.stop(&ctx) {
                    log::debug!("Error while stopping the game! {err:#}");
                };
            };

            if let Err(err) = self.subsystems.stop() {
                log::debug!("Error while stopping the subsystems! {err:#}");
            };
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

pub struct EngineInitContext<'engine> {
    pub main_window: Arc<Window>,
    pub display: Arc<OwnedDisplayHandle>,
    subsystems: &'engine mut SubSystemRegistry,
}

impl<'engine> EngineInitContext<'engine> {
    pub fn register_subsystem<T: SubSystem>(&mut self, subsystem: T) -> Result<()> {
        log::debug!("Registered subsystem {:?}...", subsystem.type_id());
        self.subsystems.register(subsystem)
    }
}

pub struct EngineContext<'engine> {
    window: Arc<Window>,
    subsystems: &'engine mut SubSystemRegistry,
}

impl<'engine> EngineContext<'engine> {
    pub fn get_subsystem<T: SubSystem>(&self, subsystem: T) -> Result<&T> {
        self.subsystems.get::<T>()
    }

    pub fn get_subsystem_mut<T: SubSystem>(&mut self, subsystem: T) -> Result<&mut T> {
        self.subsystems.get_mut::<T>()
    }
}
