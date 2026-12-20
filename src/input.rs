use glam::Vec2;
use std::collections::HashSet;
use winit::{keyboard::KeyCode, window::Window};

#[derive(Default)]
pub struct Input {
    keys: HashSet<KeyCode>,
    mouse_delta: Vec2,
    locked: bool,
}

impl Input {
    pub fn set_key(&mut self, key: KeyCode, pressed: bool) {
        if pressed {
            self.keys.insert(key);
        } else {
            self.keys.remove(&key);
        }
    }

    pub fn is_key_down(&self, key: KeyCode) -> bool {
        self.locked && self.keys.contains(&key)
    }

	pub fn get_mouse(&self) -> Vec2 {
		if self.locked  {
			self.mouse_delta
		} else {
			Vec2::ZERO
		}
	}

    pub fn set_cursor_locked(&mut self, window: &Window, locked: bool) {
        if locked {
            let _ = window.set_cursor_grab(winit::window::CursorGrabMode::Locked);
            window.set_cursor_visible(false);
        } else {
            let _ = window.set_cursor_grab(winit::window::CursorGrabMode::None);
            window.set_cursor_visible(true);
        }
        self.locked = locked;
    }

    pub fn update(&mut self, delta: Vec2) {
        self.mouse_delta += delta;
    }

    pub fn post_update(&mut self) {
        self.mouse_delta = Vec2::ZERO
    }
}
