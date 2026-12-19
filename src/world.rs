use std::sync::Arc;

use winit::window::Window;

use crate::camera::Camera;

pub struct World {
    pub camera: Camera,
}

impl World {
    pub fn new(window: &Window) -> Self {
		let size = window.inner_size();
        Self {
            camera: Camera::new(60.0, size.width as f32 / size.height as f32, 0.01, 1000.0),
        }
    }
}
