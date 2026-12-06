import { WorkerEntrypoint } from 'cloudflare:workers';
import {runWatsonWriter} from './writer-inference.mjs';

// Preserve the existing HTTP gateway. The named capability has no HTTP route.
export {default} from './worker.mjs';
export class WatsonWriter extends WorkerEntrypoint {
 run(model,options){return runWatsonWriter(this.env,model,options);}
}
