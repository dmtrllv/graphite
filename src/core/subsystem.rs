use std::{
    any::{Any, TypeId},
    collections::HashMap,
};

use anyhow::{Result, anyhow};

#[derive(Default, PartialEq, Eq)]
pub enum SubSystemRegistryState {
    #[default]
    Initializing,
    Initialized,
    Started,
    Stopped,
}

#[derive(Default)]
pub struct SubSystemRegistry {
    subsystem_indices: HashMap<TypeId, usize>,
    subsystems: Vec<Option<Box<dyn RegisteredSubSystem>>>,
    state: SubSystemRegistryState,
}

impl SubSystemRegistry {
    pub fn register<T: SubSystem>(&mut self, subsystem: T) -> Result<()> {
        let id = TypeId::of::<T>();

        if self.subsystem_indices.contains_key(&id) {
            return Err(anyhow!("SubSystem {id:?} is already registered!"));
        }

        let index = self.subsystems.len();

        self.subsystem_indices.insert(id, index);
        self.subsystems.push(Some(Box::new(subsystem)));

        Ok(())
    }

    fn get_index_from_id(&self, id: &TypeId) -> Result<usize> {
        self.subsystem_indices
            .get(id)
            .copied()
            .ok_or_else(|| anyhow!("SubSystem {id:?} is not registered!"))
    }

    fn get_by_id(&self, id: &TypeId) -> Result<&dyn RegisteredSubSystem> {
        self.subsystems
            .get(self.get_index_from_id(id)?)
            .and_then(|s| s.as_deref())
            .ok_or_else(|| anyhow!("SubSystem {id:?} is not available!"))
    }

    fn get_by_id_mut(&mut self, id: &TypeId) -> Result<&mut dyn RegisteredSubSystem> {
        let index = self.get_index_from_id(id)?;

        self.subsystems
            .get_mut(index)
            .and_then(|s| s.as_deref_mut())
            .ok_or_else(|| anyhow!("SubSystem {id:?} is not available!"))
    }

    pub fn get<T: SubSystem>(&self) -> Result<&T> {
        if self.state == SubSystemRegistryState::Initializing {
            return Err(anyhow!("Cannot get a subsystem while initializing!"));
        }

        self.get_by_id(&TypeId::of::<T>())?
            .as_any()
            .downcast_ref::<T>()
            .ok_or_else(|| anyhow!("SubSystem {:?} has an invalid type!", TypeId::of::<T>()))
    }

    pub fn get_mut<T: SubSystem>(&mut self) -> Result<&mut T> {
        if self.state == SubSystemRegistryState::Initializing {
            return Err(anyhow!("Cannot get a subsystem while initializing!"));
        }

        self.get_by_id_mut(&TypeId::of::<T>())?
            .as_any_mut()
            .downcast_mut::<T>()
            .ok_or_else(|| anyhow!("SubSystem {:?} has an invalid type!", TypeId::of::<T>()))
    }

    pub fn init(&mut self) -> Result<()> {
        if self.state != SubSystemRegistryState::Initializing {
            return Err(anyhow!("SubSystemRegistry is not initializing!"));
        }

        let mut initialization_order: Vec<usize> = vec![];
        let mut visiting: Vec<TypeId> = vec![];

        fn resolve(
            id: TypeId,
            registry: &SubSystemRegistry,
            initialization_order: &mut Vec<usize>,
            visiting: &mut Vec<TypeId>,
        ) -> Result<()> {
            if initialization_order.contains(&registry.get_index_from_id(&id)?) {
                return Ok(());
            }

            if visiting.contains(&id) {
                return Err(anyhow!("Circular dependency detected for {id:?}!"));
            }

            let index = registry.get_index_from_id(&id)?;
            let subsystem = registry.subsystems[index]
                .as_ref()
                .ok_or_else(|| anyhow!("SubSystem {id:?} is unavailable!"))?;

            visiting.push(id);

            for dependency in subsystem.dependencies() {
                resolve(*dependency, registry, initialization_order, visiting)?;
            }

            visiting.pop();
            initialization_order.push(index);

            Ok(())
        }

        for subsystem in &self.subsystems {
            let id = subsystem
                .as_ref()
                .ok_or_else(|| anyhow!("SubSystem is unavailable!"))?
                .as_any()
                .type_id();

            resolve(id, self, &mut initialization_order, &mut visiting)?;
        }

        let mut subsystems = Vec::with_capacity(self.subsystems.len());

        for index in initialization_order {
            subsystems.push(self.subsystems[index].take());
        }

        self.subsystems = subsystems;

        self.subsystem_indices.clear();

        for (index, subsystem) in self.subsystems.iter().enumerate() {
            let id = subsystem
                .as_ref()
                .ok_or_else(|| anyhow!("SubSystem at index {index} is unavailable!"))?
                .as_any()
                .type_id();

            self.subsystem_indices.insert(id, index);
        }

        for index in 0..self.subsystems.len() {
            let mut subsystem = self.subsystems[index]
                .take()
                .ok_or_else(|| anyhow!("SubSystem at index {index} is unavailable!"))?;

            let dependencies = subsystem.dependencies();

            let result = subsystem.init(&SubSystemContext {
                registry: self,
                dependencies,
            });

            self.subsystems[index] = Some(subsystem);

            result?;
        }

        self.state = SubSystemRegistryState::Initialized;

        Ok(())
    }

    pub fn start(&mut self) -> Result<()> {
        if self.state != SubSystemRegistryState::Initialized {
            return Err(anyhow!("SubSystemRegistry is not initialized!"));
        }

        for subsystem in &mut self.subsystems {
            subsystem.as_deref_mut().unwrap().start()?;
        }

        self.state = SubSystemRegistryState::Started;

        Ok(())
    }

    pub fn stop(&mut self) -> Result<()> {
        if self.state != SubSystemRegistryState::Started {
            return Err(anyhow!("SubSystemRegistry is not started!"));
        }

        for subsystem in self.subsystems.iter_mut().rev() {
            subsystem.as_deref_mut().unwrap().stop()?;
        }

        self.state = SubSystemRegistryState::Stopped;

        Ok(())
    }
}

pub trait SubSystem: Any + SubSystemEvents {
    fn dependencies(&self) -> &'static [TypeId] {
        &[]
    }

    fn init(&mut self, context: &SubSystemContext) -> Result<()>;
    fn start(&mut self) -> Result<()>;
    fn stop(&mut self) -> Result<()>;
}

pub trait SubSystemAny {
    fn as_any(&self) -> &dyn Any;
    fn as_any_mut(&mut self) -> &mut dyn Any;
}

impl<T: SubSystem> SubSystemAny for T {
    fn as_any(&self) -> &dyn Any {
        self
    }

    fn as_any_mut(&mut self) -> &mut dyn Any {
        self
    }
}

pub trait RegisteredSubSystem: SubSystem + SubSystemAny {}

impl<T: SubSystem> RegisteredSubSystem for T {}

pub struct SubSystemContext<'a> {
    registry: &'a SubSystemRegistry,
    dependencies: &'static [TypeId],
}

impl SubSystemContext<'_> {
    pub fn get<T: SubSystem>(&self) -> Result<&T> {
        let id = TypeId::of::<T>();

        if !self.dependencies.contains(&id) {
            return Err(anyhow!("SubSystem {id:?} is not a declared dependency!"));
        }

        self.registry
            .get_by_id(&id)?
            .as_any()
            .downcast_ref::<T>()
            .ok_or_else(|| anyhow!("SubSystem {id:?} has an invalid type!"))
    }
}

pub trait SubSystemEvents {
    fn window_resized(&mut self) {}
    fn window_redraw_requested(&mut self) {}
    fn window_keyboard_input(&mut self) {}
    fn device_mouse_motion(&mut self) {}
}
