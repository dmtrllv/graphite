use anyhow::Result;
use glam::{EulerRot, Quat, Vec3};
use std::io::{self, BufRead};
use winit::event_loop::EventLoopProxy;

use crate::{core::engine::EngineEvent, world::World};

pub struct Console;

impl Console {
    pub fn new(proxy: EventLoopProxy<EngineEvent>) -> Result<Self> {
        #[cfg(debug_assertions)]
        {
            std::thread::Builder::new()
                .name("console".into())
                .spawn(move || {
                    for line in io::stdin().lock().lines() {
                        match line {
                            Ok(command) => {
                                if proxy.send_event(EngineEvent::ConsoleCommand(command)).is_err() {
                                    break;
                                }
                            }
                            Err(_) => break,
                        }
                    }
                })?;
        }

        Ok(Self)
    }

    fn parse_vec(str: &str, default: Vec3) -> Vec3 {
        let mut parts = str.split(",");

        let x = parts
            .next()
            .and_then(|v| v.parse().ok())
            .unwrap_or(default.x);
        let y = parts
            .next()
            .and_then(|v| v.parse().ok())
            .unwrap_or(default.y);
        let z = parts
            .next()
            .and_then(|v| v.parse().ok())
            .unwrap_or(default.z);

        Vec3::new(x, y, z)
    }

    pub fn handle_command(_cmd: &str) {
        //let mut parts = cmd.trim().split("=");
        //let target = parts.next().map(str::trim);
        //let value = parts.next().map(str::trim);
        //match (target, value) {
        //    (Some("camera.position"), Some(v)) => {
        //        let cam = &mut world.camera;
        //        let pos = Console::parse_vec(v, cam.get_position());
        //        cam.set_position(pos);
        //    }
        //    (Some("camera.rotation"), Some(v)) => {
        //        let cam = &mut world.camera;
        //        let rot = Console::parse_vec(v, cam.get_rotation().to_euler(EulerRot::XYZ).into());
        //        cam.set_rotation(Quat::from_euler(
        //            EulerRot::XYZ,
        //            rot.x.to_radians(),
        //            rot.y.to_radians(),
        //            rot.z.to_radians(),
        //        ));
        //    }
		//	(Some("camera.position"), None) => {
        //        println!("{}", world.camera.get_position())
        //    }
        //    (Some("camera.rotation"), None) => {
        //        println!("{}", Into::<Vec3>::into(world.camera.get_rotation().to_euler(EulerRot::XYZ)))
        //    }
        //    _ => println!("Invalid command {cmd}"),
        //}
    }
}
