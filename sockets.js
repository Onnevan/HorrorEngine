import * as T from 'three';
export function socketNodes(root){const out=new Map();root.traverse(n=>{if(/^SOCKET_/i.test(n.name))out.set(String(n.userData.he_socket||n.name).replace(/\.\d+$/,'').toUpperCase(),n)});return out}
export function socketPosition(root,name){const n=socketNodes(root).get(name.toUpperCase());if(!n)return null;root.updateWorldMatrix(true,true);return root.worldToLocal(n.getWorldPosition(new T.Vector3()))}
export function helperNode(n){for(let p=n;p;p=p.parent)if(/^(COLLIDER_|TRIGGER_|SOCKET_)/i.test(p.name))return true;return false}
export function visualBounds(root){root.updateWorldMatrix(true,true);const b=new T.Box3();root.traverse(n=>{if(n.isMesh&&!helperNode(n)){if(n.isSkinnedMesh){n.skeleton.update();n.computeBoundingBox();b.union(n.boundingBox.clone().applyMatrix4(n.matrixWorld))}else{n.geometry.computeBoundingBox();b.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld))}}});return b}
export function hideHelpers(root){root.traverse(n=>{if(/^(COLLIDER_|TRIGGER_|SOCKET_)/i.test(n.name))n.visible=false})}
export function inspectSockets(root){return [...socketNodes(root).keys()]}
