// cell.mjs — this build's three answers for the estate genome's birth check (seed.json, genome/).
//
// judge  its ruling on one skill file: verified when it checks out and can be loaded; unverified when it says it is a
//        skill file and is damaged or incomplete; refused when it is not a skill file at all.
// lane   in lane when what is given says it is a skill file.
// health the repository cannot see its page's visitors or callers from inside it, so it says so.
import { unpack } from '../src/skill.mjs';

export async function inLane(input) {
  return input !== null && typeof input === 'object' && typeof input.v === 'string' && input.v.startsWith('fallstate-skill/');   // round 1's files open here too
}

export async function judge(input) {
  if (!(await inLane(input))) return 'refused';
  return unpack(input).ok ? 'verified' : 'unverified';
}

export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
