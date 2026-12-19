use std::collections::HashMap;

use glam::IVec3;
use winit::window::Window;

use crate::{block::BlockRegistry, camera::Camera, chunk::Chunk};


pub struct World {
    pub camera: Camera,
	pub blocks: BlockRegistry,
    pub chunks: HashMap<IVec3, Chunk>,
}

impl World {
    pub fn new(window: &Window) -> Self {
        let size = window.inner_size();
        Self {
            camera: Camera::new(60.0, size.width as f32 / size.height as f32, 0.01, 1000.0),
			blocks: BlockRegistry::new(),
			chunks: Default::default()
        }
    }
}
