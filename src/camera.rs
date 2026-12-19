use glam::{Mat4, Quat, Vec3, camera::rh::proj::directx::perspective};

pub struct Camera {
    fov: f32,
    aspect: f32,
    z_near: f32,
    z_far: f32,
    view: Mat4,
    position: Vec3,
    rotation: Quat,
    proj: Mat4,
    view_proj: Mat4,
    dirty: bool,
}

#[allow(dead_code)]
impl Camera {
    pub fn new(fov: f32, aspect: f32, z_near: f32, z_far: f32) -> Self {
        let position = Vec3::ZERO;
        let rotation = Quat::IDENTITY;

        let view = Mat4::from_rotation_translation(rotation, position).inverse();
        let proj = perspective(fov.to_radians(), aspect, z_near, z_far);

        Self {
            view,
            proj,
            view_proj: proj * view,
            fov,
            aspect,
            position,
            rotation,
            z_near,
            z_far,
            dirty: false,
        }
    }

    pub fn update(&mut self) -> bool {
        if !self.dirty {
            return false;
        }

        self.view = Mat4::from_rotation_translation(self.rotation, self.position).inverse();
        self.proj = perspective(self.fov.to_radians(), self.aspect, self.z_near, self.z_far);
        self.view_proj = self.proj * self.view;
        self.dirty = false;

        true
    }

    pub fn get_view_proj(&self) -> Mat4 {
        self.view_proj
    }

    pub fn resize(&mut self, width: u32, height: u32) {
        if width == 0 || height == 0 {
            return;
        }

        self.aspect = width as f32 / height as f32;
        self.dirty = true;
    }

    pub fn set_fov(&mut self, fov: f32) {
        self.fov = fov;
        self.dirty = true;
    }

    pub fn set_position(&mut self, position: Vec3) {
        self.position = position;
        self.dirty = true;
    }

    pub fn set_rotation(&mut self, rotation: Quat) {
        self.rotation = rotation;
        self.dirty = true;
    }

    pub(crate) fn rotate_z(&mut self, rot: f32) {
        self.rotation *= Quat::from_rotation_z(rot.to_radians());
        self.dirty = true;
    }

    pub(crate) fn get_position(&self) -> Vec3 {
        self.position
    }

    pub(crate) fn get_rotation(&self) -> Quat {
        self.rotation
    }
}
