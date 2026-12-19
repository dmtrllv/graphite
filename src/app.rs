use std::{sync::Arc};

use anyhow::Result;
use winit::{
    application::ApplicationHandler,
    event::WindowEvent,
    event_loop::{ActiveEventLoop, EventLoopProxy},
    window::{Window, WindowId},
};

use crate::{console::Console, renderer::Renderer, world::World};

pub enum AppEvent {
    RendererInitialized {
        window: Arc<Window>,
        result: Box<Result<Renderer>>,
    },
    ConsoleCommand(String),
}

pub struct App {
    proxy: EventLoopProxy<AppEvent>,
    state: Option<AppState>,
    initializing: bool,
}

impl App {
    pub fn new(proxy: EventLoopProxy<AppEvent>) -> Result<Self> {
        Console::new(proxy.clone())?;

        Ok(Self {
            proxy,
            state: None,
            initializing: false,
        })
    }
}

impl ApplicationHandler<AppEvent> for App {
    fn resumed(&mut self, event_loop: &ActiveEventLoop) {
        if self.state.is_some() || self.initializing {
            return;
        }

        self.initializing = true;

        let window = match event_loop.create_window(Window::default_attributes()) {
            Ok(window) => Arc::new(window),
            Err(error) => {
                self.initializing = false;
                log::error!("Failed to create window: {error}");
                return;
            }
        };

        let init = match Renderer::init(window.clone()) {
            Ok(init) => init,
            Err(error) => {
                self.initializing = false;
                log::error!("Failed to create renderer surface: {error}");
                return;
            }
        };

        let proxy = self.proxy.clone();

        tokio::spawn(async move {
            let result = Box::new(Renderer::new(init, window.clone()).await);

            if let Err(error) = proxy.send_event(AppEvent::RendererInitialized { window, result }) {
                log::error!("Failed to send renderer initialization event: {error}");
            }
        });
    }

    fn user_event(&mut self, _event_loop: &ActiveEventLoop, event: AppEvent) {
        match event {
            AppEvent::RendererInitialized { window, result } => {
                self.initializing = false;

                match *result {
                    Ok(renderer) => {
                        let world = World::new(&window);
                        renderer.update_camera(&world.camera);
                        let state = AppState {
                            window,
                            renderer,
                            world,
                        };
                        state.window.request_redraw();
                        self.state = Some(state);
                    }
                    Err(error) => {
                        log::error!("Failed to initialize renderer: {error}");
                    }
                }
            }
            AppEvent::ConsoleCommand(command) => {
				if let Some(state) = &mut self.state {
					Console::handle_command(&command, &mut state.world);

				}
            }
        }
    }

    fn window_event(&mut self, event_loop: &ActiveEventLoop, _id: WindowId, event: WindowEvent) {
        let Some(state) = &mut self.state else {
            return;
        };

        match event {
            WindowEvent::CloseRequested => {
                event_loop.exit();
            }
            WindowEvent::RedrawRequested => {
                //state.world.camera.rotate_z(1.0);
                state.renderer.render(&mut state.world.camera);
                state.window.as_ref().request_redraw();
            }
            WindowEvent::Resized(size) => {
                state.world.camera.resize(size.width, size.height);
                state.renderer.resize(size.width, size.height);
            }
            _ => (),
        }
    }
}

pub struct AppState {
    pub window: Arc<Window>,
    pub renderer: Renderer,
    pub world: World,
}
