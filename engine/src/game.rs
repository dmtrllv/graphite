use anyhow::Result;

use crate::engine::{EngineContext};

pub trait Game {
    fn init(&mut self, ctx: &EngineContext) -> Result<()> {
        Ok(())
    }

    fn start(&mut self, ctx: &EngineContext) -> Result<()> {
        Ok(())
    }

    fn stop(&mut self, ctx: &EngineContext) -> Result<()> {
        Ok(())
    }
}
