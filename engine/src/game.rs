use std::future::Future;

use anyhow::Result;

use crate::engine::{EngineContext, EngineInitContext};

pub trait Game {
    fn init(&mut self, ctx: EngineInitContext<'_>) -> impl Future<Output = Result<()>> {
        async { Ok(()) }
    }

    fn start(&mut self, ctx: EngineContext<'_>) -> impl Future<Output = Result<()>> {
        async { Ok(()) }
    }

    fn stop(&mut self, ctx: EngineContext<'_>) -> impl Future<Output = Result<()>> {
        async { Ok(()) }
    }
}
