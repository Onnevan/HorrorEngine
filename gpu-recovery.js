// WebGPU failures can arrive synchronously, via rejected promises, or via device.lost.
export function isGPUFault(error){return /popErrorScope|pushErrorScope|createCommandEncoder|unable to make command encoder|GPUDevice|device[\s_-]*lost|GPU device.*lost/i.test(String(error?.message||error||''))}
export async function settleGPU(renderer,timeout=300){try{const queue=renderer?.backend?.device?.queue;if(queue?.onSubmittedWorkDone)await Promise.race([queue.onSubmittedWorkDone(),new Promise(resolve=>setTimeout(resolve,timeout))])}catch(e){console.warn('GPU queue',e)}}
export function disposeGPUResources(resources){for(const resource of resources){try{resource?.dispose?.()}catch(e){console.warn('Liberando recurso GPU',e)}}}
