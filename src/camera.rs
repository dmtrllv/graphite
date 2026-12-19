use glam::{Mat4, camera::rh::proj::directx::perspective};

pub struct Camera {
    fov: f32,
    aspect: f32,
    z_near: f32,
    z_far: f32,
    view: Mat4,
    proj: Mat4,
    view_proj: Mat4,
}

impl Camera {
    pub fn new(mut fov: f32, aspect: f32, z_near: f32, z_far: f32) -> Self {
        fov = fov.to_radians();

        let view = Mat4::IDENTITY;
        let proj = perspective(fov, aspect, z_near, z_far);

        Self {
            view,
            proj,
            view_proj: proj * view,
            fov,
            aspect,
            z_near,
            z_far,
        }
    }

	pub fn update(&mut self) {
		self.proj = perspective(self.fov, self.aspect, self.z_near, self.z_far);
		self.view_proj = self.proj * self.view
	}

    pub fn view_proj(&self) -> Mat4 {
        self.view_proj
    }
	
	pub fn resize(&mut self, width: u32, height: u32) {
		self.aspect = width as f32 / height as f32;
		self.update();
	}

	pub fn set_fov(&mut self, fov: f32) {
		self.fov = fov.to_radians();
		self.update();
	}
}
