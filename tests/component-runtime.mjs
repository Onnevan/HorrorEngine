import {createComponentHost} from '../component-runtime.js';
const events=[],host=createComponentHost({fixedStep:.02});
const c=Object.fromEntries(['Awake','OnEnable','Start','FixedUpdate','Update','LateUpdate','OnDisable','OnDestroy'].map(k=>[k,()=>events.push(k)]));
host.add('test',c);host.fixed(.04);host.update(.04,0);host.lateUpdate(.04,0);host.setEnabled('test',false);host.update(.04,0);host.setEnabled('test',true);host.dispose();
const expected='Awake,OnEnable,Start,FixedUpdate,FixedUpdate,Update,LateUpdate,OnDisable,OnEnable,OnDisable,OnDestroy';
if(events.join(',')!==expected)throw Error(events.join(','));
console.log('Lifecycle OK');
