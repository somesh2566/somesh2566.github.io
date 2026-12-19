// Runs the cloth simulation and builds the weave textures off the main thread.
import { createHost, type ToSim } from './sim';

const scope = self as unknown as { postMessage: (m: unknown, t?: Transferable[]) => void; onmessage: ((e: MessageEvent<ToSim>) => void) | null };
const handle = createHost((m, transfer) => scope.postMessage(m, transfer || []));
scope.onmessage = (e) => handle(e.data);
