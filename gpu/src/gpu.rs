use anyhow::Result;
use engine::subsystem::{SubSystem, SubSystemContext};

#[derive(Default)]
pub struct GPU {}

impl SubSystem for GPU {
    fn init(&mut self, _ctx: &SubSystemContext) -> Result<()> {
        todo!()
    }

    fn start(&mut self) -> Result<()> {
        todo!()
    }

    fn stop(&mut self) -> Result<()> {
        todo!()
    }
}
