use glam::{Quat, Vec3};
use winit::keyboard::KeyCode;

use crate::{camera::Camera, input::Input};

#[derive(Default)]
pub struct Player {
    position: Vec3,
    rotation: Quat,
    pitch: f32,
	speed: f32,
}

impl Player {
	pub fn new() -> Self {
		Self {
			speed: 5.0,
			..Default::default()
		}
	}
    pub fn update(&mut self, delta: f32, input: &Input, camera: &mut Camera) {
        self.update_movement(delta, input);
        self.update_camera(input, camera)
    }

    fn update_camera(&mut self, input: &Input, camera: &mut Camera) {
        let sensitivity = 0.002;

        self.rotation *= Quat::from_rotation_y(-input.get_mouse().x * sensitivity);

        self.pitch = (self.pitch - input.get_mouse().y * sensitivity).clamp(-1.54, 1.54);

        camera.set_rotation(self.rotation * Quat::from_rotation_x(self.pitch));
        camera.set_position(self.position);
    }

    fn update_movement(&mut self, delta: f32, input: &Input) {
        let speed = 5.0;

        let forward = self.rotation * Vec3::NEG_Z;
        let right = self.rotation * Vec3::X;

        let mut movement = Vec3::ZERO;

        if input.is_key_down(KeyCode::KeyW) {
            movement += forward;
        }
        if input.is_key_down(KeyCode::KeyS) {
            movement -= forward;
        }
        if input.is_key_down(KeyCode::KeyD) {
            movement += right;
        }
        if input.is_key_down(KeyCode::KeyA) {
            movement -= right;
        }
        if input.is_key_down(KeyCode::Space) {
            movement += Vec3::Y;
        }
        if input.is_key_down(KeyCode::ShiftLeft) {
            movement -= Vec3::Y;
        }

        if movement != Vec3::ZERO {
            self.position += movement.normalize() * speed * delta;
        }

		println!("Position: {:?}", self.position);
    }
}
