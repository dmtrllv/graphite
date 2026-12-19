use glam::IVec3;

use crate::block::Block;

pub const CHUNK_SIZE: u32 = 16;

pub struct Chunk {
	pub position: IVec3,
	pub blocks: Vec<Block>
}