import type { Observation } from '@/model/Observation.js'

/** Candidates the node rerun could not check, because they keep their DOM there. */
export const unverifiedCandidates = (files: string[]): Observation[] =>
  files.length === 0
    ? []
    : [
        {
          name: 'node-candidates-unverified',
          message: `${String(files.length)} candidate files keep their DOM environment under --environment node, because their project sets it; nothing shows that they pass without it, so try them in a node project`,
          evidence: files,
        },
      ]
