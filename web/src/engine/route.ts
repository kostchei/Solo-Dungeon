import type { RouteGraph } from './types'

export function buildRouteGraph(): RouteGraph {
  // v0: small branching route:
  // entrance -> fork -> (combat pool A or social) -> converge -> (combat pool B) -> end
  return {
    startNodeId: 'n0',
    nodes: {
      n0: {
        id: 'n0',
        encounterId: 'enc_entrance',
        edges: [{ id: 'e0', label: 'Go deeper', toNodeId: 'n1' }],
      },
      n1: {
        id: 'n1',
        encounterId: 'enc_entrance',
        edges: [
          { id: 'e1a', label: 'Left passage', toNodeId: 'n2' },
          { id: 'e1b', label: 'Right passage', toNodeId: 'n3' },
        ],
      },
      n2: {
        id: 'n2',
        encounterPool: ['enc_rats', 'enc_skeleton'],
        edges: [{ id: 'e2', label: 'Continue', toNodeId: 'n4' }],
      },
      n3: {
        id: 'n3',
        encounterId: 'enc_scouts',
        edges: [{ id: 'e3', label: 'Continue', toNodeId: 'n4' }],
      },
      n4: {
        id: 'n4',
        encounterPool: ['enc_rats', 'enc_skeleton'],
        edges: [{ id: 'e4', label: 'Exit (stub end)', toNodeId: 'n_end' }],
      },
      n_end: {
        id: 'n_end',
        encounterId: 'enc_entrance',
        edges: [],
      },
    },
  }
}

