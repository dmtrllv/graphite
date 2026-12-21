use anyhow::{Result, anyhow};

pub struct BlockKind {
    pub name: &'static str,
    pub palette: Vec<ColorId>,
}

impl BlockKind {
    pub fn new(name: &'static str, palette: Vec<ColorId>) -> Self {
        Self { name, palette }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
pub struct BlockKindId(pub usize);

impl BlockKindId {
    pub fn new(id: usize) -> Self {
        Self(id)
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
pub struct ColorId(pub usize);

impl ColorId {
    pub fn new(id: usize) -> Self {
        Self(id)
    }
}

pub struct BlockRegistry {
    pub blocks: Vec<BlockKind>,
    pub colors: Vec<u32>,
}

impl BlockRegistry {
    pub fn new() -> Result<Self> {
        let mut registry = Self {
            blocks: vec![],
            colors: vec![],
        };

		registry.register("dirt", &[0xFF0000FF])?;

		Ok(registry)
    }

    pub fn register(&mut self, name: &'static str, colors: &[u32]) -> Result<BlockKindId> {
        if self.find(name).is_some() {
            return Err(anyhow!("Block with name {name} already exists!"));
        }

        let palette = colors.iter().map(|c| self.register_color(*c)).collect();
		let id = self.blocks.len();
        self.blocks.push(BlockKind::new(name, palette));
		Ok(BlockKindId(id))
    }

    pub fn get(&self, index: BlockKindId) -> Option<&BlockKind> {
        self.blocks.get(index.0)
    }

    pub fn find(&self, name: &str) -> Option<&BlockKind> {
        self.blocks.iter().find(|b| b.name == name)
    }

    pub fn get_id(&self, name: &str) -> Option<BlockKindId> {
        self.blocks
            .iter()
            .position(|b| b.name == name)
            .map(BlockKindId::new)
    }

    pub fn get_name(&self, id: BlockKindId) -> Option<&'static str> {
        self.get(id).map(|b| b.name)
    }

    fn register_color(&mut self, color: u32) -> ColorId {
        ColorId(
            self.colors
                .iter()
                .position(|c| *c == color)
                .unwrap_or_else(|| {
                    let index = self.colors.len();
                    self.colors.push(color);
                    index
                }),
        )
    }
}
