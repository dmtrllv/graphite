
pub struct Block {
    pub kind: BlockKindId,
}

pub struct BlockKind {
    pub name: &'static str,
}

impl BlockKind {
    pub fn new(name: &'static str) -> Self {
        Self { name }
    }
}

pub struct BlockKindId(usize);

impl BlockKindId {
    pub fn new(id: usize) -> Self {
		Self(id)
	}
}

pub struct BlockRegistry(Vec<BlockKind>);


impl BlockRegistry {
    pub fn new() -> Self {
        Self(vec![BlockKind::new("air")])
    }

    pub fn get(&self, index: BlockKindId) -> Option<&BlockKind> {
        self.0.get(index.0)
    }

    pub fn find(&self, name: &str) -> Option<&BlockKind> {
        self.0.iter().find(|b| b.name == name)
    }

    pub fn get_id(&self, name: &str) -> Option<BlockKindId> {
        self.0
            .iter()
            .position(|b| b.name == name)
            .map(BlockKindId::new)
    }

	pub fn get_name(&self, id: BlockKindId) -> Option<&'static str> {
		self.get(id).map(|b| b.name)
	}
}
