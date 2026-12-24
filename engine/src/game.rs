use crate::engine::Engine;

pub trait Game {
	fn init(&mut self, engine: &mut Engine) {}
	fn start(&mut self, engine: &mut Engine) {}
	fn stop(&mut self, engine: &mut Engine) {}
}