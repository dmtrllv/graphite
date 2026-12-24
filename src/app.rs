//use std::{sync::Arc, time::Instant};

//use anyhow::Result;
//use glam::{IVec3, Vec2};
//use winit::{
//    application::ApplicationHandler,
//    event::{DeviceEvent, WindowEvent},
//    event_loop::{ActiveEventLoop, EventLoopProxy},
//    window::{Window, WindowId},
//};

//use crate::{
//    console::Console, generation::block::BlockRegistry, input::Input, renderer::Renderer,
//    world::World,
//};

//pub enum AppEvent {
//    RendererInitialized {
//        window: Arc<Window>,
//        result: Box<Result<Renderer>>,
//    },
//    ConsoleCommand(String),
//}

//pub struct App {
//    proxy: EventLoopProxy<AppEvent>,
//    state: Option<AppState>,
//    initializing: bool,
//}

//impl App {
//    pub fn new(proxy: EventLoopProxy<AppEvent>) -> Result<Self> {
//        Console::new(proxy.clone())?;

//        Ok(Self {
//            proxy,
//            state: None,
//            initializing: false,
//        })
//    }
//}

//impl ApplicationHandler<AppEvent> for App {
//    fn resumed(&mut self, event_loop: &ActiveEventLoop) {
//        if self.state.is_some() || self.initializing {
//            return;
//        }

//        self.initializing = true;

//        let window = match event_loop.create_window(Window::default_attributes()) {
//            Ok(window) => Arc::new(window),
//            Err(error) => {
//                self.initializing = false;
//                log::error!("Failed to create window: {error}");
//                return;
//            }
//        };

//        let init = match Renderer::init(window.clone()) {
//            Ok(init) => init,
//            Err(error) => {
//                self.initializing = false;
//                log::error!("Failed to create renderer surface: {error}");
//                return;
//            }
//        };

//        let proxy = self.proxy.clone();

//        tokio::spawn(async move {
//            let result = Box::new(Renderer::new(init, window.clone()).await);

//            if let Err(error) = proxy.send_event(AppEvent::RendererInitialized { window, result }) {
//                log::error!("Failed to send renderer initialization event: {error}");
//            }
//        });
//    }

//    fn user_event(&mut self, event_loop: &ActiveEventLoop, event: AppEvent) {
//        match event {
//            AppEvent::RendererInitialized { window, result } => {
//                self.initializing = false;

//                match *result {
//                    Ok(renderer) => match BlockRegistry::new() {
//                        Err(err) => {
//                            log::error!("{err}");
//                            event_loop.exit();
//                        }
//                        Ok(block_registry) => {
//                            let mut world = World::new(&window, &renderer, block_registry);

//							world.generate_chunk(&renderer, IVec3::new(0, 0, 0));

//                            renderer.update_camera(&world.camera);

//                            let state = AppState {
//                                window,
//                                renderer,
//                                world,
//                                last_frame: Instant::now(),
//                                input: Input::default(),
//                            };

//                            state.window.request_redraw();

//                            self.state = Some(state);
//                        }
//                    },
//                    Err(error) => {
//                        log::error!("Failed to initialize renderer: {error}");
//                    }
//                }
//            }
//            AppEvent::ConsoleCommand(command) => {
//                if let Some(state) = &mut self.state {
//                    Console::handle_command(&command, &mut state.world);
//                }
//            }
//        }
//    }

//    fn window_event(&mut self, event_loop: &ActiveEventLoop, _id: WindowId, event: WindowEvent) {
//        let Some(state) = &mut self.state else {
//            return;
//        };

//        match event {
//            WindowEvent::CloseRequested => {
//                event_loop.exit();
//            }
//            WindowEvent::RedrawRequested => {
//                let now = Instant::now();
//                let delta = now.duration_since(state.last_frame).as_secs_f32();
//                state.last_frame = now;

//                let AppState { input, world, .. } = state;
//                let World { player, camera, chunks, generator, .. } = world;

//                player.update(delta, input, camera);
//                input.post_update();
//                state.renderer.render(&mut world.camera, chunks, &generator.color_bind_group);
//                state.window.as_ref().request_redraw();
//            }
//            WindowEvent::Resized(size) => {
//                state.world.camera.resize(size.width, size.height);
//                state.renderer.resize(size.width, size.height);
//            }
//            WindowEvent::MouseInput {
//                button: winit::event::MouseButton::Left,
//                state: winit::event::ElementState::Pressed,
//                ..
//            } => {
//                state.input.set_cursor_locked(&state.window, true);
//            }
//            WindowEvent::KeyboardInput { event, .. } => {
//                if let winit::keyboard::PhysicalKey::Code(key) = event.physical_key {
//                    state.input.set_key(key, event.state.is_pressed());

//                    if key == winit::keyboard::KeyCode::Escape && event.state.is_pressed() {
//                        state.input.set_cursor_locked(&state.window, false);
//                    }
//                }
//            }
//            _ => (),
//        }
//    }

//    fn device_event(
//        &mut self,
//        _event_loop: &ActiveEventLoop,
//        _device_id: winit::event::DeviceId,
//        event: DeviceEvent,
//    ) {
//        let Some(state) = &mut self.state else {
//            return;
//        };

//        if let DeviceEvent::MouseMotion { delta } = event {
//            state
//                .input
//                .update(Vec2::new(delta.0 as f32, delta.1 as f32));
//        }
//    }
//}

//pub struct AppState {
//    pub window: Arc<Window>,
//    pub renderer: Renderer,
//    pub world: World,
//    pub last_frame: Instant,
//    pub input: Input,
//}
