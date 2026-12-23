use std::any::Any;

use anyhow::{Result, anyhow};

use crate::core::subsystem::RegisteredSubSystem;

#[repr(usize)]
#[derive(Clone, Copy)]
pub enum EventId {
    WindowResized,
    WindowRedrawRequested,
    WindowKeyboardInput,
    DeviceMouseMotion,
    Count,
}

type EventHandler = Box<dyn Fn(&mut dyn RegisteredSubSystem, &dyn Any) -> Result<()>>;

pub struct EventListener {
    subsystem_index: usize,
    handler: EventHandler,
}

#[derive(Default)]
pub struct EventRegistry {
    listeners: [Vec<EventListener>; EventId::Count as usize],
}

impl EventRegistry {
    pub fn new() -> Self {
        Self {
            listeners: std::array::from_fn(|_| Vec::new()),
        }
    }

    pub fn register<T, E>(
        &mut self,
        event_id: EventId,
        subsystem_index: usize,
        handler: fn(&mut T, &E) -> Result<()>,
    ) where
        T: RegisteredSubSystem,
        E: Any,
    {
        self.listeners[event_id as usize].push(EventListener {
            subsystem_index,
            handler: Box::new(move |subsystem, event| {
                let subsystem = subsystem
                    .as_any_mut()
                    .downcast_mut::<T>()
                    .ok_or_else(|| anyhow!("Invalid subsystem type!"))?;

                let event = event
                    .downcast_ref::<E>()
                    .ok_or_else(|| anyhow!("Invalid event type!"))?;

                handler(subsystem, event)
            }),
        });
    }

    pub fn dispatch(
        &self,
        event_id: EventId,
        event: &dyn Any,
        subsystems: &mut [Option<Box<dyn RegisteredSubSystem>>],
    ) -> Result<()> {
        for listener in &self.listeners[event_id as usize] {
            let subsystem = subsystems
                .get_mut(listener.subsystem_index)
                .and_then(|s| s.as_deref_mut())
                .ok_or_else(|| anyhow!("Subsystem is unavailable!"))?;

            (listener.handler)(subsystem, event)?;
        }

        Ok(())
    }
}
