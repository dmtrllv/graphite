use std::any::Any;

use anyhow::Result;

use crate::core::{
    events::{EventId, EventRegistry},
    subsystem::{RegisteredSubSystem, SubSystem, SubSystemRegistry},
};

#[derive(Default)]
pub struct Engine {
    subsystems: SubSystemRegistry,
    events: EventRegistry,
}

impl Engine {
    pub fn register_subsystem<T: SubSystem + Default>(&mut self) -> Result<()> {
        self.subsystems.register(T::default())
    }

    pub fn register_event_handler<T: RegisteredSubSystem, E: Any>(
        &mut self,
        subsystem: &T,
        event_id: EventId,
        handler: fn(&mut T, &E) -> Result<()>,
    ) -> Result<()> {
        let index = self.subsystems.get_index(subsystem)?;
        self.events.register::<T, E>(event_id, index, handler);
		Ok(())
    }
}
