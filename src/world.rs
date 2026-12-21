use std::collections::HashMap;

use glam::IVec3;
use winit::window::Window;

use crate::{
    camera::Camera,
    generation::{block::BlockRegistry, chunk::Chunk, generator::Generator},
    player::Player,
    renderer::Renderer,
};

pub struct World {
    pub camera: Camera,
    pub player: Player,
    pub blocks: BlockRegistry,
    pub chunks: HashMap<IVec3, Chunk>,
    pub generator: Generator,
}

impl World {
    pub fn new(window: &Window, renderer: &Renderer, blocks: BlockRegistry) -> Self {
        let size = window.inner_size();
        let generator = Generator::new(renderer, &blocks);
        Self {
            camera: Camera::new(60.0, size.width as f32 / size.height as f32, 0.01, 1000.0),
            player: Player::new(),
            blocks,
            chunks: Default::default(),
            generator,
        }
    }

    pub fn generate_chunk(&mut self, renderer: &Renderer, position: IVec3) {
		let mut chunk = Chunk::new(&renderer.device, position);

		self.generator.generate_chunk(&renderer.device, &renderer.queue, &mut chunk);

		self.chunks.insert(position, chunk);
	}
}
