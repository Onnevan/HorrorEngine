import test from 'node:test';
import assert from 'node:assert/strict';
import {columnLayout,normalizeAssembly,assemblySummary} from './parametric-assemblies.js';
test('column keeps fixed end components and computes remaining shaft height',()=>{
 const a=normalizeAssembly({type:'column',height:4,components:{base:{src:'base.glb',height:.4},shaft:{src:'shaft.glb',mode:'stretch'},capital:{src:'cap.glb',height:.6}}});
 const l=columnLayout(a);
 assert.equal(l.baseH,.4);assert.equal(l.capitalH,.6);assert.equal(l.shaftH,3);
 assert.equal(assemblySummary(a).includes('4.00 m'),true);
});
test('repeated shaft count is bounded and distributed to fit exact height',()=>{
 const a=normalizeAssembly({height:5,components:{base:{src:'b',height:.5},shaft:{src:'s',mode:'repeat',moduleHeight:.8},capital:{src:'c',height:.5}}});
 const l=columnLayout(a);
 assert.equal(l.moduleCount,5);assert.equal(l.moduleHeight,.8);
});
test('invalid assembly height is clamped and missing components remain absent',()=>{
 const a=normalizeAssembly({height:-2,components:{base:{src:'b'}}});
 assert.equal(a.height,.2);assert.equal(a.components.base.src,'b');assert.equal(a.components.shaft,undefined);
});
