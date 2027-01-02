import {equipmentPanel} from './equipment.js?v=6648';
import {transformBar,contactCorners,faceNormal,contactPose} from './transform-bar.js?v=6634';
import {windowInspector,releaseArray,unlinkDeletedWindows,syncWindowArrays} from './window-array.js?v=6595';
import {addTrim,trimInspector} from './wall-trim.js?v=6594';
import {arrayInspector} from './module-array.js?v=6592';
import {parametricAssemblyInspector} from './parametric-assemblies.js?v=6';
import {archMasonry,profileInspector} from './opening-profiles.js?v=6589';
import {curved,shell,resizeWalls,wallVector} from './curved-roofs.js?v=6584';
import {labelGLB,readLink,linkedTarget} from './bridge-link.js?v=6583';
import {fixture,fixturePanel,furniture,stairY} from './fixtures.js?v=6581';
import {freeRotation,applyEntityRotation,entityQuaternion,saveEntityRotation} from './entity-transform.js?v=6567';
import {createPlacementSession,createPlacedGLB} from './asset-placement.js?v=6567';
var lastBudgetScene;
import {monitor} from './performance-budget.js?v=654';
import {trimModels,releaseAssetTree,isManagedResource,modelMemoryReport,configureModelRenderer,readModelBinary,fittedPreviewAsset} from './model-assets.js?v=6646';
import {formatMiB,modelCostLabel} from './model-resources.js?v=6562';
import {collisionOnly,collisionOnlyEligible,localCollisionParts,modelWalkCandidates} from './collision-only.js?v=6637';
import {compound,proxyBoxes,defaultTolerance,preview} from './compound-collider.js?v=6567';
import {versionOf,updateGroup} from './asset-review.js?v=6538';
import {profileNames,profileDefaults,normalizeProfiles,automaticProfile,resolveProfile,applyProfile,setEffectQuality} from './graphics-profiles.js?v=6534';
import {createShelf} from './asset-shelf.js?v=6650';
import {sameShelfAsset,shelfRemovalImpact} from './shelf-removal.js?v=6558';
import {blockGeometry,blockEligible} from './blockout.js?v=1';
import {healthInspector} from './combat.js?v=2';
import {hierarchyInspector,moveChildren} from './hierarchy.js?v=6567';
import {prefabInspector,componentInspector,changeComponent,syncPrefabProperties,readPrefabs as readModules,storeModule,instantiatePrefab,publishPrefabProperties} from './components.js?v=6';
import {structureUI} from './structure-groups.js?v=1';
import {structuralPanel} from './structural-edit.js?v=2';
import {architectureHandleUI} from './architecture-handle-ui.js?v=6593';
import {storeModel,modelURL,textureURL,migrateLegacyModels} from './model-storage.js?v=6636';
import {particleInspector,createParticles} from './particles.js?v=8';
let particlePreview=null;
import {physicsInspector} from './physics.js?v=2';
import {testDraft} from './test-storage.js?v=1';
import {navInspector,navMarker} from './nav-tools.js?v=6645';
import {playerRow,inspectPlayer,playerStart} from './player.js?v=6532';
import {hudLayoutEditor} from './game-controls.js?v=640';
import {spatialAudio,chooseClip,portable} from './spatial-audio.js?v=6636';
import {imagePlane,pickImage,pruneImages} from './image-plane.js?v=6636';
import {outliner,materialPanel,importMaterialMap,wallMaterialPicker} from './studio-panels.js?v=6636';
import {groups,defaults as extraPost,effective,capture,playerMotionKeys} from './post-settings.js?v=647';
import {outdoorPerformance} from './outdoor-performance.js?v=6566';
import {stampMaterialRotation} from './terrain-orientation.js?v=6557';
import {smoothPath} from './terrain-path.js?v=6557';
import {BUILTIN_BRUSHES,BRUSH_SIZE,brushPixels,encodeBrush,imageBrush} from './terrain-brush.js?v=6557';
import {generateOutdoor,outdoorLighting as buildSky,outdoorPlaceholder,terrainHeight,sculpt,settle,orientGround,updateGround,updateSkyBody,terrainTile,releaseTerrainPaint,refreshTerrainPaint,prepareTerrainPaint,refreshTerrainPaintMasks,terrainPaintDiagnostics,setTerrainQuality} from './outdoor.js?v=6636';
import {themeRole,builtinThemes,applyTheme,captureThemeSlot,readThemes,saveThemes} from './themes.js?v=06234';
import {readPrefabs,savePrefabs,capturePrefab,applyPrefab,detachPrefab} from './prefabs.js?v=1';
import {registerAsset,registerAssets} from './asset-registry.js?v=1';
import {builtIn,bridgePiece,visualSlot,visualSource,setVisual,resetVisual,sameVisual,isPickup,inventoryName} from './entities.js?v=6582';
import {atmosphere} from './atmosphere.js?v=57';
import {effects,animateLight} from './light-effects.js?v=431';
import {filterLight,filterSky,setSoftness} from './soft-shadows.js?v=597';
import {createProfiler} from './profiler.js?v=650';
import {createGI,createRenderer} from './rendering-016.js?v=6576';
import {isGPUFault,settleGPU,releaseRenderer,frameGate,waitGPUReady,disposeGPUResources} from './gpu-recovery.js?v=657';
import {doorAssembly,windowAssembly,syncDoors} from './doors.js?v=6636';
import {WINDOW_FRAME_COLOR,windowGlassPanel} from './window-material.js?v=6589';
import {isOpening,placeOpening,openingOffset} from './architecture-openings.js?v=6565';
import {createTimeline} from './timeline.js?v=516';
import {sampleKeys,applyKeys,baseTransform} from './keyframes.js?v=516';
import {events,conditions,actions} from './logic.js?v=6638';
import {createClothEditor} from './cloth-editor.js?v=6643';
import {boneNames,boneActions,humanLook} from './bone-control.js?v=6638';
import {assetStats,assetSize,fittedAsset,attachVisual,assetSockets,assetClips,animationCommand,tickAnimations} from './model-assets.js?v=6646';
import {library,publish,localWorld,saveWorld} from './level-library.js?v=647';
import {catalog,material,materialId,materialName,mapKeys,materialKeys,box,wallBox,shadows,setupRenderer,light as makeLight} from './visuals.js?v=6636';
import {generateBuilding} from './generator.js?v=41';
import {wallParts,floorParts,connection,addConnection} from './architecture.js?v=5';
import {slabGeometries,staticArchitectureIds} from './slab-surfaces.js?v=6570';
import * as T from 'three';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let modelMigrationWarning='';
try{await migrateLegacyModels()}catch(e){modelMigrationWarning='No se migraron los recursos anteriores: '+e.message;console.warn(modelMigrationWarning)}
const $=id=>document.getElementById(id), host=$('viewport'), scene=new T.Scene();scene.background=new T.Color(0x20262c);
// Compatibility with a cached editor.html from 0.63.8.
if(!$('cloneLinked')){const b=document.createElement('button');b.id='cloneLinked';b.textContent='Clonar vinculado';$('duplicate').after(b);$('duplicate').textContent='Duplicar independiente'}
const explicitEditorSafe=new URLSearchParams(location.search).get('safe')==='1',forceEditorWebGL=new URLSearchParams(location.search).get('backend')==='webgl';const touchGPU=/iPad|iPhone|Android|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
let renderer=await createRenderer(.75,{safe:explicitEditorSafe,forceWebGL:forceEditorWebGL,onRetry:()=>{$('status').textContent='GPU: reintento único de inicio en modo seguro…'}});await configureModelRenderer(renderer);const startupSafe=!!renderer.heStartupReduced;let leavingEditor=false,shutdownShelf=()=>{},textureConversionBusy=false;host.append(renderer.domElement);setupRenderer(renderer);renderer.shadowMap.type=T.PCFShadowMap;if(startupSafe)renderer.shadowMap.enabled=false;
const top=new T.OrthographicCamera(-8,8,8,-8,.1,100);top.position.set(0,30,0);top.up.set(0,0,-1);top.lookAt(0,0,0);
const perspective=new T.PerspectiveCamera(55,1,.1,2500);perspective.position.set(9,10,12);
const orbit=new OrbitControls(perspective,renderer.domElement);orbit.enabled=false;orbit.mouseButtons.LEFT=null;orbit.mouseButtons.MIDDLE=T.MOUSE.PAN;orbit.mouseButtons.RIGHT=null;orbit.touches.ONE=null;orbit.touches.TWO=T.TOUCH.DOLLY_PAN;orbit.target.set(0,0,0);orbit.update();
const workLight=new T.HemisphereLight(0xffffff,0x555555,2);scene.add(workLight);const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(4,8,5);scene.add(sun);
const vpGrid=new T.GridHelper(2000,4000,0x69747e,0x39434b);scene.add(vpGrid);const group=new T.Group();scene.add(group);
const audition=spatialAudio(status,{bufferOnBlocked:true});
let pendingSound=null,previewId=null;
const defs={'Partículas':[.5,.5,.5,0xb7a3ff],Enfermera:[.56,1.82,.44,0x405e60],Personaje:[.55,1.75,.45,0x6499ba],NavPoint:[.35,.34,.35,0x42eabf],Sonido:[.36,.36,.36,0x68dfbb],Imagen:[1.5,1,.05,0xffffff],Trigger:[2,2,2,0x54d5c5],Portal:[1,2,1,0x33bbff],Objeto:[.25,.25,.25,0xffbb44],Escalera:[3,3,1.2,0x888888],Rampa:[4,3,1.2,0x888888],'Cúpula':[4,2,4,0x999999],'Bóveda':[4,2,5,0x999999],Pared:[3,2.7,.2,0x88847b],Suelo:[3,.1,3,0x65604d],Techo:[3,.1,3,0x999999],Puerta:[1,2.1,.15,0x70472e],Ventana:[1.2,1,.15,WINDOW_FRAME_COLOR],Silla:[.48,.94,.52,0xab8765],Armario:[1.25,2,.56,0x966944],Cama:[1.05,.95,2,0xaf9678],Mesa:[1.4,.8,.8,0x75543b],Caja:[.7,.7,.7,0x99774d],Collider:[.7,.7,.7,0x44d9cd],Luz:[.2,.2,.2,0xffdd88],Inicio:[.4,.4,.4,0x44cc88],GLB:[1,1,1,0x888888],Ensamblaje:[1,4,1,0x888888]};
let clothEditor=null;let touchNav='edit';let flyLook=null;let panMode=false,panDrag=null,spacePan=false;let levels=[{id:'base',name:'Planta baja',height:0}],activeLevel='base';let soloIds=null;let selectionSet=new Set(),selectionAnchor=null,multiSelect=false;let data=[],history=[],selected=null,tool='Seleccionar',mode='plan',camera=top;const meshes=new Map(),loader=new GLTFLoader(),pendingTerrainPaint=new Set();
const gizmo=new TransformControls(top,renderer.domElement);scene.add(gizmo.getHelper());gizmo.setSize(1.35);const scaleGizmo=gizmo.getHelper().children.find(v=>v.gizmo?.scale&&v.picker?.scale);if(scaleGizmo){for(const h of scaleGizmo.gizmo.scale.children)if(h.name==='XYZ'){h.geometry.scale(2.4,2.4,2.4);h.material=h.material.clone();h.material.color.setHex(0xffffff);h.material.opacity=.95}for(const h of scaleGizmo.picker.scale.children)if(h.name==='XYZ')h.geometry.scale(1.65,1.65,1.65);}let transformMode=null, transforming=false,edgeEdit=false,edgeController=null;
const uid=()=>crypto.randomUUID();const snap=v=>{const s=Number($('gridSize').value)||.5;return Math.round(v/s)*s};
function checkpoint(){
 window.dispatchEvent(new Event('he-change'));
 const previous=history.at(-1)?.rows;
 // Store immutable serialized rows once across consecutive edits.
 const rows=data.map((d,i)=>{const row=JSON.stringify(d);return previous?.[i]===row?previous[i]:row});
 history.push({rows,meta:JSON.stringify({levels,activeLevel,player:post.player??null})});
 if(history.length>30)history.shift();
}
function status(t){$('status').textContent=t}let assetSafe=startupSafe,assetRequest=0;const recovery=document.createElement('div');recovery.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99999;background:#292929;color:white;padding:12px;border:1px solid #999;border-radius:8px;max-width:90vw;display:none';const recoveryText=document.createElement('span'),recoverButton=document.createElement('button'),reloadGPU=document.createElement('button');reloadGPU.textContent='Guardar borrador y recargar';reloadGPU.onclick=()=>{if(save())location.reload();else assetError('No se pudo guardar. Exporta antes de recargar.')};recoverButton.textContent='Modo seguro (sin modelos)';recovery.append(recoveryText,document.createElement('br'),recoverButton,reloadGPU);document.body.append(recovery);
const failedModels=new Map(),retryModels=document.createElement('button');
retryModels.type='button';retryModels.hidden=true;retryModels.textContent='Reintentar modelos';
retryModels.onclick=()=>{failedModels.clear();updateModelButtons();retryModels.hidden=true;recovery.style.display='none';status('Reintentando modelos…');build()};
const connectModels=document.createElement('button'),chooseModels=document.createElement('button'),filesGLB=document.createElement('input');
connectModels.type=chooseModels.type='button';
connectModels.textContent='Conectar Drive y reintentar';chooseModels.textContent='Cargar GLB desde Archivos';
filesGLB.type='file';filesGLB.multiple=true;filesGLB.hidden=true;
const missingDrive=()=>[...failedModels.keys()].filter(src=>typeof src==='string'&&src.startsWith('https://www.googleapis.com/drive/v3/files/')&&/#[a-f0-9]{64}\.glb$/i.test(src));
function updateModelButtons(){connectModels.hidden=chooseModels.hidden=!missingDrive().length}
connectModels.onclick=async()=>{
 connectModels.disabled=true;
 try{
  if(!window.heConnectDriveReader)throw Error('Espera a que termine de cargar el editor.');
  await window.heConnectDriveReader();
  retryModels.click();
 }catch(e){assetError(e)}finally{connectModels.disabled=false}
};
chooseModels.onclick=()=>filesGLB.click();
filesGLB.onchange=async()=>{
 const files=Array.from(filesGLB.files||[]);filesGLB.value='';
 if(!files.length)return;
 const needed=missingDrive(),names=needed.map(src=>failedModels.get(src)+' · '+src.split('#')[1].slice(0,8));
 let matched=false;
 try{
  for(const file of files){
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
   if(needed.some(src=>src.endsWith('#'+hash+'.glb'))){await storeModel(file);matched=true}
  }
  if(matched)retryModels.click();
  else assetError('El GLB no coincide. Busca el original en HorrorEngine Demo · '+names.join(', '));
 }catch(e){assetError(e)}
};
updateModelButtons();
recovery.append(retryModels,connectModels,chooseModels,filesGLB);
function reportModelFailure(d,error){
 const source=visualSource(d);
 if(failedModels.has(source))return;
 failedModels.set(source,d.name||d.id);
 retryModels.hidden=false;updateModelButtons();
 assetError('Modelo '+(d.name||d.id)+' · '+error.message+' · Pendientes: '+failedModels.size);
}
function assetError(e){recoveryText.textContent=String(e?.message||e);recovery.style.display='block';status(recoveryText.textContent)}recoverButton.onclick=()=>{if(gpuStopped){if(save()){const url=new URL(location.href);url.searchParams.set('safe','1');url.searchParams.set('v','6574');location.href=url.href}else assetError('No se pudo guardar. Exporta antes de recargar.');return}assetSafe=true;assetRequest++;placementSession.cancel();pending=null;recovery.style.display='none';fxFailed=true;gpuReduced=true;editorFX?.dispose?.();editorFX=null;scene.fog=null;scene.fogNode=null;renderer.setPixelRatio(.5);renderer.shadowMap.enabled=false;resize();build();renderer.setAnimationLoop(editorFrame);status('Modo seguro: modelos ocultos, sombras y postprocesado desactivados')};window.addEventListener('unhandledrejection',e=>{if(window.heRecoverGPU?.(e.reason)){e.preventDefault();return}assetError(e.reason)});window.addEventListener('error',e=>{if(e.message&&!window.heRecoverGPU?.(e.error||e.message))assetError(e.message)});
function outdoorLighting(scene,...args){buildSky(scene,...args);filterSky(scene,args[0].find(d=>d.type==="Entorno"))}
function selectionIds(){return selectionAnchor===selected&&selected?[...selectionSet].filter(id=>data.some(d=>d.id===id)):selected?[selected]:[]}function selectHit(id,e){if(soloIds&&id&&!soloIds.has(id))setSolo(null);if(colliderEditId&&id!==colliderEditId)colliderEditId=null;const previous=selectionIds();const additive=(multiSelect||e.shiftKey||e.ctrlKey||e.metaKey)&&id!==playerRow.id&&selected!==playerRow.id;const ids=new Set(additive?selectionIds():[]);if(id){if(additive&&ids.has(id))ids.delete(id);else ids.add(id)}else if(additive)return;selected=ids.has(id)?id:[...ids].at(-1)||null;selectionSet=ids;selectionAnchor=selected;
const affected=[...new Set([...previous,...ids])].map(key=>data.find(d=>d.id===key));
if(mode==='3d'&&!previewId&&!replacementPreview&&!colliderEditId&&!window.heRecordTarget&&!window.heTimeline?.isRecording?.()&&affected.length&&affected.every(d=>d?.type==='GLB'&&!d.terrain&&meshes.has(d.id))){
 for(const d of affected)if(!ids.has(d.id))clearOutlines(meshes.get(d.id));
 list();inspector();refreshColliders(affected);return;
}
build()}const animatedLights=[];let modulePlacing=false;let replacementPreview=null,replacementToken=0;let blockView=false,blockShape='box';let designSnap=false,designLocal=false,designSurface=false;
let surfaceActive=false,surfaceDrag=null,refreshTransformBar=null;
const toolSettings={translate:false,rotate:false,scale:false,local:false,normal:false,translateStep:.5,rotateStep:15,scaleStep:10};
let slabTemplateKey='',slabTemplates=new Map();
const colliderEditorMaterial=new T.MeshBasicMaterial({color:0x42d8cb,transparent:true,opacity:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});
function editorSlabGeometries(){
 const eligible=staticArchitectureIds(data),include=d=>!collisionOnly(d)&&(mode!=='plan'||(d.level||'base')===activeLevel&&(d.type!=='Techo'||d.id===selected))&&(!soloIds||soloIds.has(d.id));
 const key=JSON.stringify(data.filter(d=>['Pared','Suelo','Techo','Escalera','Rampa'].includes(d.type)||d.wallId).map(d=>[d.id,d.type,d.x,d.y,d.z,d.w,d.h,d.depth,d.rot,d.level,d.base,d.rise,d.wallId,d.offset,d.material,JSON.stringify(d.wallMaterials||{}),!!d.terrain,d.src,d.visual?.src,d.visual?.assetId,include(d),eligible.has(d.id)]));
 if(key!==slabTemplateKey){const visibleWalls=data.filter(v=>v.type!=='Pared'||include(v));const next=slabGeometries(T,data,floorParts,box,{include,eligible:d=>eligible.has(d.id),wallParts:d=>wallParts(d,visibleWalls),wallBox});for(const g of slabTemplates.values())g.dispose();slabTemplates=next;slabTemplateKey=key}
 return new Map([...slabTemplates].map(([id,g])=>[id,g.clone()]));
}
function refreshIsolatedSlabs(){
 if(blockView||!meshes.size)return;
 const geos=editorSlabGeometries();
 for(const [id,g] of geos){const root=meshes.get(id),m=root?.children.find(n=>n.userData.slabSurface);if(m){m.geometry.dispose();m.geometry=g}else if(root&&!root.userData.hasVisualAsset){const d=data.find(v=>v.id===id);for(const n of [...root.children])if(n.isMesh&&!n.userData.colliderOutline&&!n.userData.wallTrim){root.remove(n);n.geometry.dispose()}const mesh=new T.Mesh(g,material(d));mesh.userData.slabSurface=true;root.add(mesh);shadows(mesh)}else g.dispose()}
}
function build(){clothEditor?.detach();if(surfaceActive)stopSurface();edgeController?.cancel();try{setTerrainQuality(resolveProfile(localWorld().postGlobal?.gameGraphicsProfiles).id)}catch{}if($('brushPanel')?.dataset.ready&&$('landBrush').value==='paint')terrainPalette();clearReplacementPreview();if(selectionAnchor!==selected||!selected){selectionSet=new Set(selected?[selected]:[]);selectionAnchor=selected}
 particlePreview?.dispose();particlePreview=null;
 if(previewId!==selected||!data.some(d=>d.id===previewId)){audition.clear();previewId=null}
if(window.heTimeline){window.heTimeline.pause();restorePreview();}const env=data.find(d=>d.type==='Entorno');perspective.far=env?Math.max(500,Math.hypot(env.w,env.depth)*5):250;perspective.updateProjectionMatrix();animatedLights.length=0;syncDoors(data);const arrayIssues=syncWindowArrays(data);if(arrayIssues.length)queueMicrotask(()=>status(arrayIssues[0]));outdoorLighting(scene,data,$('lighting').checked);workLight.visible=sun.visible=!$('lighting').checked;gizmo.detach();pruneImages(data);
for(const root of group.children)if(root.imageMesh){const m=root.imageMesh;m.geometry.dispose();m.material.dispose()}
for(const root of group.children){releaseAssetTree(root);if(root.userData.terrainPaintData&&!data.includes(root.userData.terrainPaintData))releaseTerrainPaint(root);const helper=root.userData.navSkeletonHelper;if(helper){scene.remove(helper);helper.geometry.dispose();helper.material.dispose()}if(!root.userData.hasVisualAsset){root.traverse(o=>{if(o.geometry&&!o.userData.sharedGeometry&&!isManagedResource(o.geometry))o.geometry.dispose()})}else root.traverse(o=>{o.userData.animationController?.stop();if(o.userData.windowFallback||o.userData.bridgeFallback)o.geometry?.dispose();if(o.userData.colliderOutline){o.geometry?.dispose();o.material?.dispose()}});}group.clear();meshes.clear();if(lastBudgetScene!==data){const currentSources=new Set(data.map(visualSource));for(const src of failedModels.keys())if(!currentSources.has(src))failedModels.delete(src);updateModelButtons();if(!failedModels.size&&!retryModels.hidden){retryModels.hidden=true;if(!gpuStopped)recovery.style.display='none'}trimModels(new Set(data.map(visualSource).filter(Boolean)));lastBudgetScene=data}const slabMeshes=blockView?new Map():editorSlabGeometries();for(const d of data){if(d.type==='Entorno')continue;if(mode==='plan'&&((d.level||'base')!==activeLevel||(d.type==='Techo'||curved(d))&&d.id!==selected))continue;const root=new T.Group();root.position.set(d.x,d.y,d.z);applyEntityRotation(root,d);orientGround(d,root);root.userData.id=d.id;root.userData.hasVisualAsset=!!visualSource(d);root.userData.vpClass=vpCategory(d);group.add(root);meshes.set(d.id,root);
if(collisionOnly(d)){
 root.userData.hasVisualAsset=false;
 if(connection(d))addConnection(T,root,d,colliderEditorMaterial);
 else for(const p of localCollisionParts(d,data)){const mesh=new T.Mesh(d.type==='Caja'&&d.blockShape&&blockEligible(d)?blockGeometry(T,d):box(p.w,p.h,p.depth),colliderEditorMaterial);mesh.position.set(p.x,p.y,p.z);root.add(mesh)}
}else if(curved(d)&&!visualSource(d)){root.add(new T.Mesh(shell(T,d),material(d)))}else if(blockView&&blockEligible(d)){root.userData.hasVisualAsset=false;root.add(new T.Mesh(blockGeometry(T,d),new T.MeshStandardMaterial({color:d.color??0x929da5,roughness:1})));}else if(d.type==='Enfermera'||d.type==='NavPoint'||(d.type==='Personaje'&&!visualSource(d)))root.add(navMarker(d));
else if(d.type==='Partículas'){const marker=new T.Mesh(new T.OctahedronGeometry(.23),new T.MeshBasicMaterial({color:0xb7a3ff,wireframe:true}));root.add(marker);}
else if(d.type==='Sonido'){
 const marker=new T.Mesh(new T.OctahedronGeometry(.24),new T.MeshBasicMaterial({color:d.color}));
 root.add(marker);
 if(d.id===selected&&(!d.audioMode||d.audioMode==='3D'))for(const radius of [d.audioNear??1,d.audioFar??15]){
  if(radius<=0)continue;
  const ring=new T.Mesh(new T.RingGeometry(Math.max(0,radius-.035),radius,80),new T.MeshBasicMaterial({color:d.color,side:T.DoubleSide,transparent:true,opacity:.65,depthWrite:false,depthTest:false}));
  ring.rotation.x=-Math.PI/2;ring.raycast=()=>{};root.add(ring);
 }
}else if(d.type==='Imagen'){
 const mesh=imagePlane(d,mode==='plan');root.add(mesh);root.imageMesh=mesh;
}else if(d.type==='Trigger'||d.type==='Portal'){const geo=new T.BoxGeometry(d.w,d.h,d.depth),portal=d.type==='Portal',color=portal?0x33bbff:0x54d5c5;const hit=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,opacity:portal?0:.14,depthWrite:false}));root.add(hit);const edges=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color,depthTest:!portal,depthWrite:false,toneMapped:false}));if(portal)edges.renderOrder=999;root.add(edges);}else if((d.type==='Ensamblaje'&&d.parametricAssembly&&['base','shaft','capital'].every(role=>d.parametricAssembly.components?.[role]?.src)||visualSource(d))&&['Personaje','GLB','Objeto','Mesa','Caja','Suelo','Ensamblaje'].includes(d.type)&&!builtIn(d)){if(!assetSafe&&!failedModels.has(visualSource(d)))fittedAsset(d,()=>root.parent===group&&!assetSafe).then(g=>{if(g&&root.parent===group&&!assetSafe){shadows(g);root.add(g);g.userData.proxySource=true;if(g.userData.arrayUnsupported)status('Repetición disponible solo para mallas estáticas sin animación, morphs ni instancias internas');if((compound(d)||Number.isFinite(g.userData.navBase))&&selectionIds().includes(d.id)){clearOutlines(root);drawCollider(d,root)}if(d.idleClip)animationCommand(root,'clipPlay',d.idleClip,{loop:true,fade:0})}else if(g)releaseAssetTree(g)}).catch(e=>{if(root.parent===group&&!assetSafe)reportModelFailure(d,e)});}else if(!outdoorPlaceholder(d,root)){const mesh=new T.Mesh(d.blockShape&&blockEligible(d)?blockGeometry(T,d):box(d.w,d.h,d.depth),material(d));if(d.type==='Pared'){const merged=slabMeshes.get(d.id);if(merged){slabMeshes.delete(d.id);merged.dispose()}const frontId=d.wallMaterials?.front||d.material,backId=d.wallMaterials?.back||d.material;const front=material({...d,material:frontId}),back=material({...d,material:backId});const edge=mesh.material;const wallMaterials=[edge,edge,edge,edge,front,back];for(const p of wallParts(d,data)){const geometry=wallBox(d,p);const m=new T.Mesh(geometry,wallMaterials);m.position.set(p.x,p.y,0);root.add(m)}archMasonry(T,root,d,data,mesh.material);addTrim(T,root,d,data,material);mesh.geometry.dispose()}else if(d.type==='Escalera'||furniture(d)){mesh.geometry.dispose();mesh.geometry=fixture(T,d);root.add(mesh)}else if(connection(d)){addConnection(T,root,d,mesh.material);mesh.geometry.dispose()}else if(['Suelo','Techo'].includes(d.type)){
 const g=slabMeshes.get(d.id);if(g){slabMeshes.delete(d.id);const m=new T.Mesh(g,mesh.material);m.userData.slabSurface=true;root.add(m)}else{for(const p of floorParts(d,data)){const m=new T.Mesh(box(p.w,d.h,p.depth),mesh.material);m.position.set(p.x,0,p.z);root.add(m)}}mesh.geometry.dispose()}else if(d.type==='Puerta'){doorAssembly(T,root,d,mesh.material);mesh.geometry.dispose()}else if(d.type==='Ventana'){windowAssembly(T,root,d,mesh.material,{allowAsset:!assetSafe,isCurrent:()=>root.parent===group&&!assetSafe});mesh.geometry.dispose()}else root.add(mesh);if(d.type==='Luz'){mesh.material=new T.MeshBasicMaterial({color:d.color});animatedLights.push({d,l:filterLight(makeLight(d,root),d)});if(!assetSafe)attachVisual(d,root,[mesh],{},()=>root.parent===group&&!assetSafe).catch(console.warn)}}
if(!collisionOnly(d)&&builtIn(d)&&visualSource(d)){
 const fallback=root.children.filter(m=>m.isMesh);
 for(const m of fallback)m.userData.bridgeFallback=true;
 if(!assetSafe&&!blockView&&!failedModels.has(visualSource(d))){
  const current=()=>root.parent===group&&!assetSafe&&!blockView&&meshes.get(d.id)===root;
  attachVisual(d,root,fallback,{},current).then(ok=>{
   if(!ok||!current())return;
   if(selectionIds().includes(d.id)&&root.children.some(c=>Number.isFinite(c.userData.navBase))){clearOutlines(root);drawCollider(d,root)}
   for(const m of fallback){root.remove(m);m.geometry.dispose()}
   if(d.idleClip)animationCommand(root,'clipPlay',d.idleClip,{loop:true,fade:0})
  }).catch(err=>{if(current())reportModelFailure(d,err)})
 }
}
shadows(root);root.traverse(o=>{if(o.userData.wallTrim)o.castShadow=o.userData.trimShadow;if(o.userData.windowGlass){o.castShadow=false;o.receiveShadow=true}if(o.userData.terrainPaint){o.castShadow=false;o.userData.originalShadow=false}});if(collisionOnly(d)||d.type==='Partículas'||d.type==='NavPoint'||d.type==='Sonido'||d.type==='Imagen'||d.type==='Luz'||d.type==='Trigger'||d.type==='Portal')root.traverse(m=>{if(m.isMesh)m.castShadow=false});if(selectionIds().includes(d.id)){drawCollider(d,root)}
}for(const g of slabMeshes.values())g.dispose();if(soloIds&&![...soloIds].some(id=>meshes.has(id)))setSolo(null);
 if(mode==='3d'&&!assetSafe){try{particlePreview=createParticles(T,scene,data,meshes,true)}catch(err){console.warn('Vista partículas',err)}}list();inspector();attachGizmo()}
function list(){outliner($('objects'),$('searchObjects'),[playerRow,...data.filter(d=>(d.level||'base')===activeLevel)],selected,d=>{const row=document.createElement('div');row.style.display='flex';row.dataset.objectType=d.type;const b=document.createElement('button');b.textContent=(collisionOnly(d)?'[Collider] ':'')+(d.parentId?'↳ ':'')+(d.structure?'['+d.structure.name+'] ':'')+d.name+(d.logic?.length?' · ⚙':'');b.title=d.name+' — '+d.type;b.classList.toggle('active',selectionIds().includes(d.id));b.onclick=e=>{if(window.heTimeline?.isRecording()){if(d.id===window.heRecordTarget)attachGizmo();return}if(d===playerRow){choose('Seleccionar');showTab(1)}selectHit(d.id,e)};
 if(d===playerRow){row.append(b);return row}
 const del=document.createElement('button');del.textContent='✕';del.title='Eliminar '+d.name;del.style.width='auto';del.onclick=()=>{checkpoint();data=data.filter(v=>v.id!==d.id&&v.wallId!==d.id);if(selected===d.id)selected=null;build()};row.append(b,del);return row})}
let scaleScope='single',scaleUniform=false,scaleDragPeers=[];
const cloneDataKeys=['visual','src','visualScale','blockShape','color','material','materialName','textureImage','textureLabel',...materialKeys];
function scaleEligible(d){return !!d&&!d.wallId&&!d.terrain&&d.type!=='Entorno'}
function cloneEligible(d){return scaleEligible(d)&&!!visualSlot(d)}
function linkedPeers(d){return d.cloneGroup?data.filter(v=>v!==d&&cloneEligible(v)&&v.type===d.type&&v.cloneGroup===d.cloneGroup):[]}
function sameAssetPeers(d){const src=visualSource(d);return data.filter(v=>v!==d&&scaleEligible(v)&&!!src&&visualSource(v)===src)}
function scalePeers(d){if(scaleScope==='single'||!scaleEligible(d))return [];if(scaleScope==='asset')return sameAssetPeers(d);if(d.cloneGroup)return linkedPeers(d);const family=d.duplicateFamily||d.id;return data.filter(v=>v!==d&&scaleEligible(v)&&!v.cloneGroup&&(v.duplicateFamily||v.id)===family)}
function copyCloneData(source,target,keys=cloneDataKeys){for(const k of keys){if(source[k]===undefined)delete target[k];else target[k]=structuredClone(source[k])}}
function syncCloneData(d,keys=cloneDataKeys){for(const v of linkedPeers(d))copyCloneData(d,v,keys)}
function linkExisting(d,others){if(!cloneEligible(d))return;const targets=[...new Set(others)].filter(v=>v!==d&&cloneEligible(v)&&v.type===d.type);if(!targets.length)return status('Selecciona al menos dos objetos compatibles del mismo tipo');if(!confirm('¿Vincular '+targets.length+' objetos a '+d.name+'? Compartirán su modelo y apariencia; las dimensiones, posición y lógica se conservan.'))return;checkpoint();d.cloneGroup??=uid();delete d.duplicateFamily;for(const v of targets){v.cloneGroup=d.cloneGroup;delete v.duplicateFamily;copyCloneData(d,v)}scaleScope='family';selected=selectionAnchor=d.id;selectionSet=new Set([d.id]);finishModelChange('Familia vinculada · '+(1+linkedPeers(d).length)+' objetos')}
function unlinkClone(d){checkpoint();delete d.cloneGroup;delete d.duplicateFamily;scaleScope='single';finishModelChange('Objeto independiente')}
function propagateScale(d,before){const keys=['w','h','depth'],f=keys.map(k=>Number(before[k])>0?d[k]/before[k]:1);if(f.every(v=>Math.abs(v-1)<1e-8))return 0;const peers=scalePeers(d);for(const v of peers)keys.forEach((k,i)=>{v[k]=Math.max(.05,v[k]*f[i])});return peers.length}
function architectureDimensions(el,items){
 trimInspector(el,items,catalog.materials,(walls,k,p)=>{
  if(walls.some(w=>!data.includes(w)))return status('La selección ha cambiado');
  checkpoint();
  for(const w of walls){
   if(p){w.trim??={};w.trim[k]=structuredClone(p)}
   else if(w.trim){delete w.trim[k];if(!Object.keys(w.trim).length)delete w.trim}
  }
  finishModelChange((p?'Moldura aplicada':'Moldura eliminada')+' · '+walls.length+' paredes');
 },status);
 const walls=items.filter(o=>o.type==='Pared');
 const roof=items.length===1&&curved(items[0])?items[0]:null;
 if(!walls.length&&!roof)return;
 const panel=document.createElement('section');panel.className='matCard';el.append(panel);
 function field(name,value,fn,button){
  const label=document.createElement('label'),i=document.createElement('input');
  Object.assign(i,{type:'number',step:'.05',min:'.01',value:+value.toFixed(4)});
  if(name.includes('arranque'))i.removeAttribute('min');label.append(name,i);panel.append(label);
  const apply=()=>{try{if(!Number.isFinite(i.valueAsNumber)||(!name.includes('arranque')&&i.valueAsNumber<=0))throw Error('Introduce una medida positiva');fn(i.valueAsNumber);build()}catch(e){status(e.message);i.value=value}};
  if(button){const b=document.createElement('button');b.textContent=button;b.onclick=apply;panel.append(b)}
  else i.onchange=apply;
 }
 if(roof){
  field('Altura de arranque (m)',roof.y-roof.h/2,v=>{checkpoint();roof.y=v+roof.h/2});
  field('Altura de cubierta (m)',roof.h,v=>{checkpoint();roof.y+=(v-roof.h)/2;roof.h=v});
  field('Grosor (m)',roof.shellThickness||.15,v=>{if(v>.9*Math.min(roof.w/2,roof.depth/2,roof.h))throw Error('Grosor excesivo para esta cubierta');checkpoint();roof.shellThickness=v});
 }else{
  const w=walls.find(w=>w.id===selected)||walls[0];
  field('Altura de pared (m)',w.h,v=>{
   const edits=resizeWalls(data,walls,v);checkpoint();
   for(const [wall,y] of edits){wall.h=v;wall.y=y}
   $('wallHeight').value=v;
   status(edits.length+' paredes · '+v+' m');
  },walls.length>1?'Igualar '+walls.length+' paredes':null);
 }
}
// Character visuals belong to the existing agent; assigning one must never enter placement mode.
import {slots as characterSlots,choices,autoAssign} from './character-actions.js?v=6611';
function assignCharacterModel(d,model,clips){
 const changed=visualSource(d)!==model.path;
 setVisual(d,model.path,model.id);
 if(!changed)return;
 d.visual.fit='height';d.visual.rotation=[...(model.rotation||[0,0,0])];d.visualScale=1;
 delete d.navBone;
 const available=new Set(clips.map(c=>c.name));
 for(const [key] of characterSlots)if(!available.has(d[key]))delete d[key];
}
function characterModels(){
 const byPath=new Map();
 for(const m of customModels){
  if(!m?.path)continue;
  const entry=libraryModels.find(v=>v.path===m.path&&(!m.id||m.id===v.id))||m;
  byPath.set(m.path,entry);
 }
 for(const row of data){
  const path=visualSource(row);
  if(!path?.startsWith('heglb:')||byPath.has(path))continue;
  byPath.set(path,{path,name:(row.name||'GLB')+' · escena',id:row.visual?.assetId});
 }
 return [...byPath.values()].sort((a,b)=>(a.name||'').localeCompare(b.name||'','es',{numeric:true}));
}
function characterInspector(el,d){
 const panel=document.createElement('section');panel.className='matCard';el.append(panel);
 function node(tag,title,parent=panel){const n=document.createElement(tag);n.textContent=title;parent.append(n);return n}
 node('h3','Modelo y animaciones');
 const src=visualSource(d),current=libraryModels.find(m=>m.path===src);
 const info=node('small',src?'Modelo: '+(current?.name||src.split('/').pop()):'La cápsula se muestra hasta que asignes un GLB.');
 info.style.overflowWrap='anywhere';
 const file=node('input','');file.type='file';file.accept='.glb';file.hidden=true;file.style.display='none';
 const load=node('button',src?'Cambiar archivo GLB…':'Cargar archivo GLB…');load.type='button';load.onclick=()=>file.click();
 const select=node('select','');select.setAttribute('aria-label','Mis modelos GLB');select.style.width='100%';
 let models=[];
 const use=node('button','Asignar al personaje');use.type='button';use.disabled=true;
 function refreshChoices(){
  if(!panel.isConnected||load.disabled)return;
  const previous=select.value===''?null:models[Number(select.value)]?.path;
  models=characterModels();
  select.replaceChildren();
  select.add(new Option(models.length?'Mis modelos GLB ('+models.length+')…':'Sin GLB propios en este proyecto',''));
  models.forEach((m,i)=>select.add(new Option(m.name||'Modelo '+(i+1),String(i))));
  const keep=models.findIndex(m=>m.path===previous);
  select.value=keep<0?'':String(keep);
  use.disabled=keep<0;
 }
 panel.refreshCharacterModels=refreshChoices;
 panel.dataset.characterModels='true';
 refreshChoices();
 select.onchange=()=>{use.disabled=select.value===''};
 const msg=node('small','');msg.setAttribute('role','status');
 const valid=()=>panel.isConnected&&data.includes(d)&&selected===d.id&&visualSource(d)===src;
 async function apply(model,f){
  if(!valid()||load.disabled)return;
  load.disabled=use.disabled=select.disabled=true;
  msg.textContent='Comprobando modelo y animaciones…';
  try{
   if(f&&!/\.glb$/i.test(f.name))throw Error('Selecciona un archivo .glb');
   const path=f?await storeModel(f):model.path;
   const clips=await assetClips(path),size=await assetSize(path);
   if(!(size.y>0&&Number.isFinite(size.y)))throw Error('El GLB no contiene una malla visible');
   if(!valid())return;
   if(f){model=addLocalModel(path,f.name.replace(/\.glb$/i,''));assetCards()}
   checkpoint();assignCharacterModel(d,model,clips);
   failedModels.delete(path);
   finishModelChange('Modelo asignado · '+clips.length+' animaciones'+(assetSafe?' · Modo seguro activo':''));
  }catch(e){msg.textContent='No se pudo asignar el GLB: '+e.message;status(msg.textContent)}
  finally{load.disabled=select.disabled=false;use.disabled=select.value===''}
 }
 file.onchange=()=>{const f=file.files[0];file.value='';if(f)void apply(null,f)};
 use.onclick=()=>{if(select.value!=='')void apply(models[Number(select.value)])};
 if(!src)return;
 const list=node('div','Leyendo animaciones…');
 assetClips(src).then(clips=>{
  if(!valid())return;
  list.textContent=clips.length?clips.length+' clips en el GLB':'Este GLB no incluye animaciones. Exporta el modelo con sus acciones desde Blender.';
  if(!clips.length)return;
  const assign=node('button','Asignar clips por nombre',list);
  assign.type='button';assign.title='Completa los huecos sin sustituir asignaciones válidas';
  assign.onclick=()=>{
   if(!valid())return;
   checkpoint();const count=autoAssign(d,clips);
   finishModelChange(count+' asignaciones nuevas',true);
  };
  const names=new Set(clips.map(c=>c.name));
  function line(parent,title){
   const label=node('label',title,parent);
   Object.assign(label.style,{display:'grid',gridTemplateColumns:'minmax(75px, 42%) minmax(0, 1fr)',alignItems:'center',gap:'6px'});
   return label;
  }
  function selectClip(parent,title,value,saveClip,loop=false){
   const input=node('select','',line(parent,title));
   input.style.cssText='width:100%;min-width:0';input.setAttribute('aria-label',title);
   input.add(new Option('Sin animación',''));
   for(const c of clips)input.add(new Option(c.name,c.name));
   if(value&&!names.has(value))input.add(new Option('Falta · '+value,value));
   input.value=value||'';input.title=value||'Sin animación';
   input.onchange=()=>{
    if(!valid())return;
    checkpoint();saveClip(input.value);
    const root=meshes.get(d.id);
    if(root){if(input.value)animationCommand(root,'clipPlay',input.value,{loop,fade:.15,restart:true});else animationCommand(root,'clipStop')}
    finishModelChange(title+' actualizado',true);
   };
  }
  function setting(title,key,values,initial){
   const input=node('select','',line(list,title));input.style.cssText='width:100%;min-width:0';
   for(const [v,label] of Object.entries(values))input.add(new Option(label,v));
   input.value=String(d[key]??initial);
   input.onchange=()=>{if(!valid())return;checkpoint();d[key]=typeof initial==='boolean'?input.value==='true':input.value;finishModelChange(title+' actualizado',true)};
  }
  for(const [key,title] of characterSlots){
   if(key==='idleClip')node('h4','Movimiento',list);
   if(key==='hitClip')node('h4','Combate y reacciones',list);
   selectClip(list,title,d[key],value=>{
    d[key]=value;
    if(key==='deathClip')d.deathMode=value?'clip':'procedural';
   },['idleClip','walkClip','runClip','listenClip'].includes(key));
   if(key==='landClip')setting('Salto IA','autoJump',{true:'Escalones 26–37 cm',false:'Solo lógica'},true);
  }
  setting('Ataques IA','attackOrder',{cycle:'En orden',random:'Aleatorio',first:'Solo el primero'},'cycle');
  node('small','Impacto y muerte requieren «Puede recibir daño». Los ataques de IA requieren un personaje hostil.',list);
  node('h4','Acciones personalizadas',list);
  const wander=(d.navMode??'wander')==='wander';
  if(wander){
   node('small','Marca las acciones que puede realizar al deambular. Cada clip se reproduce una vez. Para un intervalo fijo, iguala ambos tiempos.',list);
   for(const [key,title,initial] of [['routineMin','Mínimo (s)',15],['routineMax','Máximo (s)',45]]){
    const time=node('input','',line(list,title));
    Object.assign(time,{type:'number',min:1,max:3600,step:1,value:d[key]??initial});
    time.onchange=()=>{
     if(!valid())return;
     if(!time.value||!time.checkValidity()){time.value=d[key]??initial;return}
     checkpoint();d[key]=Number(time.value);
     if((d.routineMin??15)>(d.routineMax??45))d[key==='routineMin'?'routineMax':'routineMin']=d[key];
     finishModelChange('Intervalo de rutinas actualizado',true);
    };
   }
   setting('Orden de rutinas','routineOrder',{random:'Aleatorio sin repetir',cycle:'En orden'},'random');
  }
  for(const item of d.customAnimations||[]){
   const group=node('div','',list);group.style.cssText='border-top:1px solid #49515b;padding:8px 0';
   const name=node('input','',line(group,'Nombre'));name.value=item.label;name.maxLength=60;
   name.style.cssText='width:100%;min-width:0';
   name.onchange=()=>{
    if(!valid())return;
    const label=name.value.trim();
    if(!label||Object.entries(choices(d)).some(([key,title])=>key!==item.id&&title.toLowerCase()===label.toLowerCase())){
     name.value=item.label;status('Usa un nombre único');return;
    }
    checkpoint();item.label=label;finishModelChange('Nombre de acción actualizado',true);
   };
   selectClip(group,'Clip',item.clip,value=>item.clip=value);
   if(wander){
    const enabled=node('input','',line(group,'Al deambular'));
    enabled.type='checkbox';enabled.checked=!!item.routine;
    enabled.onchange=()=>{
     if(!valid())return;
     checkpoint();item.routine=enabled.checked;finishModelChange('Rutina actualizada',true);
    };
   }
   const remove=node('button','Quitar acción',group);remove.type='button';
   remove.onclick=()=>{
    if(!valid())return;
    const used=data.some(o=>o.logic?.some(r=>r.motionSlot===item.id||[...(r.yes||[]),...(r.no||[])].some(a=>a.type==='characterAction'&&a.value===item.id)));
    if(used){status('Quita antes las referencias a esta acción en Lógica');return}
    checkpoint();d.customAnimations=d.customAnimations.filter(x=>x.id!==item.id);finishModelChange('Acción eliminada',true);
   };
  }
  const add=node('button','+ Acción personalizada',list);add.type='button';
  add.onclick=()=>{
   if(!valid())return;
   checkpoint();const labels=Object.values(choices(d));let i=1;
   while(labels.includes('Acción '+i))i++;
   (d.customAnimations??=[]).push({id:'custom-'+uid(),label:'Acción '+i,clip:''});
   finishModelChange('Asigna un nombre y un clip a la nueva acción',true);
  };
  node('h4','Reproducción',list);
  const rate=node('input','',node('label','Ritmo al caminar',list));
  Object.assign(rate,{type:'number',min:.1,max:4,step:.05,value:d.walkRate??1});
  rate.onchange=()=>{if(!valid()||!rate.checkValidity()||!rate.value)return;checkpoint();d.walkRate=Number(rate.value);finishModelChange('Ritmo actualizado',true)};
  const blend=node('input','',node('label','Transición de marcha (s)',list));
  Object.assign(blend,{type:'number',min:0,max:2,step:.01,value:d.navBlend??.22});
  blend.onchange=()=>{if(!valid()||!blend.checkValidity()||!blend.value)return;checkpoint();d.navBlend=Number(blend.value);finishModelChange('Transición actualizada',true)};
  const stop=node('button','Detener previsualización',list);stop.type='button';stop.onclick=()=>{const root=meshes.get(d.id);if(root)animationCommand(root,'clipStop')};
 }).catch(e=>{if(valid())list.textContent='No se pudo leer el modelo: '+e.message});
}
function collisionOnlyInspector(el,rows){
 const ds=rows.filter(collisionOnlyEligible);if(!ds.length)return;
 const panel=document.createElement('section');panel.className='matCard';
 const l=document.createElement('label'),check=document.createElement('input');check.type='checkbox';
 check.checked=ds.every(collisionOnly);check.indeterminate=ds.some(collisionOnly)&&!check.checked;
 check.onchange=()=>{checkpoint();for(const d of ds){d.collisionOnly=check.checked;if(check.checked){d.physicsDynamic=false;if(d.type!=='Caja')delete d.colliderShape;else if(d.colliderShape==='compound'||d.colliderShape==='none')d.colliderShape='box'}}finishModelChange(check.checked?'Solo collider: invisible en el juego':'Geometría visible en el juego')};
 l.append(check,' Solo collider · invisible en el juego');panel.append(l);
 const hint=document.createElement('small');hint.textContent='Conserva las colisiones y las superficies de navegación. En Studio aparece en turquesa; no se renderiza ni proyecta sombras al jugar.';panel.append(hint);el.append(panel);
}
function inspector(){const current=data.find(v=>v.id===selected);clothEditor?.selectionChanged(selectionIds().length>1?null:current?.id);$('selectionName').textContent=current?.name||'Sin selección';$('selectionName').title=current?.name||'';$('selectionType').textContent=current?current.type+' · '+(levels.find(l=>l.id===current.level)?.name||'Planta actual')+(current.logic?.length?' · '+current.logic.length+' reglas':''):'Selecciona un elemento';for(const id of ['duplicate','cloneLinked','del','assetReplace','assetReplaceAll'])$(id).disabled=!current;renderLogic();const el=$('inspector');el.replaceChildren();
 if(selectionIds().length>1){$('selectionName').textContent=selectionIds().length+' objetos seleccionados';$('selectionType').textContent='Selección múltiple';$('assetReplaceAll').disabled=true;$('assetReplace').disabled=false;const ds=data.filter(v=>selectionIds().includes(v.id));$('cloneLinked').disabled=!ds.every(cloneEligible);el.textContent='Puedes mover, rotar, escalar o eliminar la selección conjunta.';architectureDimensions(el,ds);collisionOnlyInspector(el,ds);if(current&&cloneEligible(current)&&ds.length>1&&ds.every(v=>cloneEligible(v)&&v.type===current.type)){const b=document.createElement('button');b.textContent='Vincular selección a '+current.name;b.onclick=()=>linkExisting(current,ds);el.append(b)}return}
 if(selected===playerRow.id){
  $('selectionName').textContent='Player';
  $('selectionName').title='Player';
  $('selectionType').textContent='Jugador de la escena';
  inspectPlayer(el,data,post.player,values=>{
   checkpoint();const w=localWorld();w.postGlobal??={};w.postGlobal.playerMotion={profile:3,...Object.fromEntries(playerMotionKeys.map(k=>[k,values[k]]))};saveWorld(w);localPost.player=post.player=values;storePost();
  },target=>{
   if(!target){view('plan');choose('Inicio');status('Toca la planta para colocar el inicio');return}
   activeLevel=target.level||'base';refreshLevels();selected=target.id;choose('Seleccionar');build();frameSelected();
  },chooseClip,audition,status,libraryModels);
  return;
 }
 const d=data.find(v=>v.id===selected);if(!d){el.textContent='Selecciona un objeto en el visor o en Escena.';return}if(visualSource(d)&&!collisionOnly(d)&&!d.terrain&&!d.moduleArray&&!d.parametricAssembly&&['GLB','Personaje','Enfermera','Objeto','Mesa','Caja'].includes(d.type))clothEditor?.panel(el,d);if(d.type==='Ensamblaje'||d.type==='GLB'&&!d.terrain&&visualSource(d)&&!d.wallId&&(!d.navMode||d.navMode==='off'||d.parametricAssembly)){parametricAssemblyInspector(el,d,libraryModels,a=>{checkpoint();if(a){d.parametricAssembly=a;d.h=a.height}else if(d.type!=='Ensamblaje')delete d.parametricAssembly;finishModelChange(a?'Ensamblaje paramétrico actualizado':'Ensamblaje eliminado')},visualSource(d))}if(d.type==='GLB'&&!d.terrain&&visualSource(d)&&!d.wallId&&(d.moduleArray||(!isPickup(d)&&(!d.navMode||d.navMode==='off')))){
 arrayInspector(el,d,a=>{
  checkpoint();
  if(a)d.moduleArray=a;else delete d.moduleArray;
  finishModelChange('Repetición actualizada');
 },()=>{if(!edgeEdit)$('edgeEdit').click()});
}
if(d.type==='Personaje'||d.type==='GLB'&&['idle','wander','patrol'].includes(d.navMode))characterInspector(el,d);if(d.type==='Ventana'&&d.wallId){windowRunPanel(el,d);if(d.windowSource){$('cloneLinked').disabled=true;return}}if(isOpening(d))profileInspector(el,d,(profile,ratio)=>{
 if(d.structure?.locked||data.find(o=>o.id===d.wallId)?.structure?.locked){status('El vano o la pared están bloqueados');inspector();return}
 checkpoint();d.openingProfile=profile;
 if(ratio===undefined)delete d.archRatio;else d.archRatio=ratio;
 finishModelChange('Forma del vano actualizada');
},!!visualSource(d));architectureDimensions(el,[d]);collisionOnlyInspector(el,[d]);terrainLinkUI(el,d);$('cloneLinked').disabled=!cloneEligible(d);if(!d.wallId&&!d.terrain&&d.type!=='Entorno'){const panel=document.createElement('section');panel.className='matCard';const label=document.createElement('label');label.textContent='Alcance de escala';const scope=document.createElement('select');for(const [v,n] of [['single','Solo seleccionado'],['family','Familia de duplicados / clones'],['asset','Mismo asset (escena actual)']])scope.add(new Option(n,v));scope.value=scaleScope;const count=document.createElement('small');const refresh=()=>count.textContent=(1+scalePeers(d).length)+' objetos afectados';scope.onchange=()=>{scaleScope=scope.value;refresh()};label.append(scope);panel.append(label,count);const lock=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=scaleUniform;check.onchange=()=>scaleUniform=check.checked;lock.append(check,' Mantener proporciones (dimensiones)');panel.append(lock);const dims=document.createElement('div');dims.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px';for(const [axis,k] of [['X','w'],['Y','h'],['Z','depth']]){const l=document.createElement('label'),i=document.createElement('input');l.style.cssText='display:flex;flex-direction:column;min-width:0';l.textContent=axis+' (m)';Object.assign(i,{type:'number',min:.05,step:.01,value:Number(d[k].toFixed(4))});i.style.cssText='width:100%;min-width:0;box-sizing:border-box';i.onchange=()=>{const v=i.valueAsNumber;if(!Number.isFinite(v)||v<=0){i.value=d[k];return}checkpoint();const before={...d};d[k]=Math.max(.05,v);if(scaleUniform&&before[k]>0){const f=d[k]/before[k];for(const a of ['w','h','depth'])if(a!==k)d[a]=Math.max(.05,before[a]*f)}const n=propagateScale(d,before);finishModelChange('Escala actualizada · '+(n+1)+' objetos')};l.append(i);dims.append(l)}panel.append(dims);const scaleButton=document.createElement('button');scaleButton.textContent='Escalar con gizmo';scaleButton.onclick=()=>{$('scale').click()};panel.append(scaleButton);refresh();el.append(panel);if(cloneEligible(d)){const c=document.createElement('section');c.className='matCard';const title=document.createElement('b');title.textContent=d.cloneGroup?'Clon vinculado · '+(1+linkedPeers(d).length)+' objetos':d.duplicateFamily?'Familia anterior (solo escala)':'Objeto independiente';c.append(title);const clone=document.createElement('button');clone.textContent='Clonar vinculado';clone.onclick=()=>designDuplicate(true);c.append(clone);const existing=sameAssetPeers(d).filter(v=>cloneEligible(v)&&v.type===d.type);if(existing.length){const b=document.createElement('button');b.textContent='Vincular mismo asset ('+existing.length+')';b.onclick=()=>linkExisting(d,existing);c.append(b)}if(d.cloneGroup||d.duplicateFamily){const unlink=document.createElement('button');unlink.textContent='Hacer independiente';unlink.onclick=()=>unlinkClone(d);c.append(unlink)}el.append(c)}}if(d.type==='GLB'&&!d.terrain&&!d.wallId&&(!d.navMode||d.navMode==='off')){const card=document.createElement('section');card.className='matCard';const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=isPickup(d);check.onchange=()=>{checkpoint();d.pickupEnabled=check.checked;finishModelChange(check.checked?'Modelo recogible activado':'Recogida desactivada')};label.append(check,' Recogible al acercarse');card.append(label);el.append(card)}if(isPickup(d)){const card=document.createElement('section');card.className='matCard';const b=document.createElement('b');b.textContent='Inventario';const l=document.createElement('label'),i=document.createElement('input');l.textContent='ID / nombre de inventario';i.value=d.item||'';i.placeholder=d.name;i.onchange=()=>{checkpoint();if(i.value.trim())d.item=i.value.trim();else delete d.item;finishModelChange('Objeto recogible actualizado')};l.append(i);const hint=document.createElement('small');hint.textContent='Se añade al inventario automáticamente al acercarse; el evento Recoger permite ejecutar acciones adicionales. Usa el ID exacto del equipo (por ejemplo Linterna).';card.append(b,l,hint);const hideLabel=document.createElement('label'),hideBox=document.createElement('input');hideBox.type='checkbox';hideBox.checked=!!d.pickupInitiallyHidden;hideBox.onchange=()=>{checkpoint();d.pickupInitiallyHidden=hideBox.checked;save()};hideLabel.append(hideBox,' Empieza oculto en el juego (destino para dejar objeto)');card.append(hideLabel);if(inventoryName(d)===(post.player?.lampItem||'Linterna')){const label=document.createElement('label'),battery=document.createElement('input');label.textContent='Batería al recoger (%)';Object.assign(battery,{type:'number',min:0,max:100,step:1,value:d.lampBattery??''});battery.placeholder='Configuración del jugador';battery.onchange=()=>{checkpoint();if(battery.value==='')delete d.lampBattery;else if(Number.isFinite(battery.valueAsNumber))d.lampBattery=Math.max(0,Math.min(100,battery.valueAsNumber));save()};label.append(battery);card.append(label)}el.append(card)}healthInspector(el,d,(key,value)=>{checkpoint();d[key]=value;save()});if(['GLB','Caja','Mesa'].includes(d.type)&&!d.terrain){const panel=document.createElement('details');const title=document.createElement('summary');title.textContent='Collider del objeto';panel.append(title);const matches=()=>colliderPeers(d);const shared=document.createElement('input');shared.type='checkbox';shared.id='shareCollider';shared.checked=d.outdoorKind==='tree'||!!d.scatterSource;const shareLabel=document.createElement('label');shareLabel.append(shared,' Propagar a instancias del mismo modelo');panel.append(shareLabel);const change=(key,value)=>{checkpoint();const targets=shared.checked?matches():[d];for(const v of targets){v[key]=value;if(key==='proxyStep')delete v.proxyTolerance;if(key==='colliderShape'&&!compound(v))delete v.proxyBake;if(v.colliderProfile){const q={...v.colliderProfile};if(key==='colliderRadius'&&value>0)q.r=value/Math.max(d.w,d.depth);if(key==='colliderHeight'&&value>0)q.h=value/d.h;if(key==='colliderOffsetY')q.y=-.5+q.h/2+value/d.h;v.colliderProfile=q}}refreshColliders(targets);save();status(targets.length+' colliders actualizados')};const sel=document.createElement('select');for(const [id,label] of [['','Automático'],['box','Caja'],['cylinder','Cilindro'],['sphere','Esfera'],['cone','Cono'],['none','Sin colisión']])sel.add(new Option(label,id));sel.value=d.colliderShape||(d.outdoorKind==='tree'?'cylinder':'');
const redraw=()=>{const share=shared.checked;inspector();const check=document.getElementById('shareCollider');if(check){check.checked=share;check.closest('details').open=true}};
const eligible=!collisionOnly(d)&&visualSource(d)&&compound({...d,colliderShape:'compound'});
if(eligible)sel.add(new Option('Por bloques · generar desde modelo','compound'));
 sel.value=d.colliderShape||(compound(d)?'compound':d.outdoorKind==='tree'?'cylinder':'');
sel.onchange=()=>{colliderEditId=null;change('colliderShape',sel.value);redraw()};panel.append(sel);
panel.id='compoundPanel';
if(eligible&&compound(d)){
 const info=document.createElement('small');info.textContent='Esperando al modelo 3D';panel.append(info);
 panel.ontoggle=()=>{if(panel.isConnected)refreshColliders([d])};
 const navLabel=document.createElement('label'),navCheck=document.createElement('input');navCheck.type='checkbox';navCheck.checked=!!d.navFromModel;navCheck.onchange=()=>{change('navFromModel',navCheck.checked);redraw()};navLabel.append(navCheck,' Generar superficies navegables desde GLB');panel.append(navLabel);
 if(d.navFromModel){const minLabel=document.createElement('label'),minWidth=document.createElement('input');Object.assign(minWidth,{type:'number',step:.05,min:.15,max:3,value:d.navMinWidth??.3});minWidth.onchange=()=>change('navMinWidth',Math.max(.15,Math.min(3,Number(minWidth.value)||.3)));minLabel.append('Anchura mínima transitable (m)',minWidth);panel.append(minLabel);const note=document.createElement('small');note.textContent='Verde: caras superiores candidatas de los bloques. La navegación descarta las zonas sin espacio libre; usa suelos o rampas manuales donde la aproximación no sea suficiente.';panel.append(note)}
 const quality=document.createElement('select');
 for(const [label,v] of [['Ligero · 45 cm',.45],['Equilibrado · 30 cm',.3],['Preciso · 15 cm',.15]])quality.add(new Option(label,v));
 quality.value=d.proxyStep||.3;quality.onchange=()=>{change('proxyStep',+quality.value);redraw()};
 panel.append(quality);
 const slider=document.createElement('input'),caption=document.createElement('label');
 Object.assign(slider,{type:'range',min:0,max:85,step:1,value:Math.round(100*(d.proxyTolerance??defaultTolerance(d.proxyStep||.3)))});
 const amount=document.createElement('span');
 slider.oninput=()=>amount.textContent='Tolerancia de simplificación · '+slider.value+' %';
 slider.oninput();slider.onchange=()=>change('proxyTolerance',+slider.value/100);
 caption.append(amount,slider);panel.append(caption);
 const cut=document.createElement('input');cut.type='checkbox';cut.checked=!!d.proxyOpening;
 const label=document.createElement('label');label.append(cut,' Abrir paso solo en el collider');panel.append(label);
 cut.onchange=()=>{change('proxyOpening',cut.checked?{x:0,z:+(d.depth*(d.outdoorKind==='cabin'?.22:.5)).toFixed(2),bottom:+(-d.h/2+(d.outdoorKind==='cabin'?.63:0)).toFixed(2),w:1.2,depth:1.3,h:2.45}:null);redraw()};
 if(d.proxyOpening)for(const [k,name] of Object.entries({x:'X local',z:'Z local',bottom:'Base Y local',w:'Ancho',depth:'Fondo',h:'Alto'})){
 const l=document.createElement('label'),input=document.createElement('input');input.type='number';input.step='.05';input.value=d.proxyOpening[k];
 input.onchange=()=>{if(input.value===''){input.value=d.proxyOpening[k];return}change('proxyOpening',{...d.proxyOpening,[k]:['w','depth','h'].includes(k)?Math.max(.05,+input.value):+input.value})};
 l.append(name+' (m)',input);panel.append(l)}
}else{for(const [key,name,def,min,max] of [['colliderScale','Escala horizontal',1,.05,3],['colliderRadius','Radio cilindro (m; 0 = automático)',0,0,50],['colliderHeight','Altura (m; 0 = automática)',0,0,100],['colliderOffsetY','Desplazamiento vertical (m)',0,-50,50]]){const input=document.createElement('input');Object.assign(input,{type:'number',min,max,step:.05,value:d[key]??def});input.onchange=()=>change(key,Math.max(min,Math.min(max,Number(input.value)||0)));const label=document.createElement('label');label.textContent=name;label.append(input);panel.append(label)}const all=document.createElement('button');all.textContent='Aplicar collider a todas las instancias';all.onclick=()=>{checkpoint();const targets=matches();for(const v of targets)for(const k of ['colliderShape','colliderScale','colliderRadius','colliderHeight','colliderOffsetY'])v[k]=d[k]??(k==='colliderShape'?'cylinder':k==='colliderScale'?1:0);save();status(targets.length+' colliders actualizados')};panel.append(all);for(const [label,base] of [['Autoajustar a la base',true],['Autoajustar volumen completo',false]]){const btn=document.createElement('button');btn.textContent=label;btn.onclick=()=>{const patch=fitCollider(d,base);if(!patch)return;checkpoint();refreshColliders(colliderPatch(d,patch,shared.checked));save();inspector()};panel.append(btn)}const edit=document.createElement('button');edit.textContent=colliderEditId===d.id?'Terminar edición collider':'Editar collider con gizmo';edit.onclick=()=>{if(colliderEditId===d.id)exitMode();else choose('Seleccionar','translate','none',d.id)};panel.append(edit)}el.append(panel)}hierarchyInspector(el,data,d,id=>{checkpoint();if(id)d.parentId=id;else delete d.parentId;build();save()});componentInspector(el,d,{change:(id,enabled)=>{checkpoint();if(changeComponent(d,id,enabled)){build();save()}}});prefabInspector(el,d,{status,data,sync:(id,reset)=>{checkpoint();const n=syncPrefabProperties(data,id,reset);build();save();status(n+' entidades actualizadas')},unlink:()=>{checkpoint();delete d.prefabLink;build();save()},add:copies=>{checkpoint();data.push(...copies);selected=copies[0].id;build();save()}});particleInspector(el,d,(patch,rebuild)=>{checkpoint();Object.assign(d,patch);if(rebuild)build();save()});audioInspector(el,d);equipmentPanel(el,d,data,patch=>{checkpoint();Object.assign(d,patch);save()},meshes.get(d.id));physicsInspector(el,d,(key,value)=>{checkpoint();d[key]=value;save()});if(['Personaje','NavPoint','Enfermera'].includes(d.type)||d.type==='GLB'&&!d.terrain){
 navInspector(el,d,(key,value)=>{checkpoint();if(key==='navFeet'){d.navSupportMode='auto';d.navVisualOffset=0;d.navColliderY=0}else if(key==='navAuto'){const root=meshes.get(d.id),bounds=new T.Box3();if(root){root.updateWorldMatrix(true,false);root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert();root.traverse(o=>{if(!o.isMesh||!o.visible)return;for(let p=o;p&&p!==root;p=p.parent)if(!p.visible||/^(COLLIDER_|TRIGGER_|SOCKET_)/i.test(p.name))return;if(o.isSkinnedMesh)o.skeleton.update();const pos=o.geometry.attributes.position,v=new T.Vector3(),m=inv.clone().multiply(o.matrixWorld);for(let i=0;i<pos.count;i++){o.getVertexPosition(i,v);bounds.expandByPoint(v.applyMatrix4(m))}})}if(bounds.isEmpty()){status('Espera a que cargue el modelo');return}const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());d.navRadius=Math.max(.08,Math.max(size.x,size.z)/2);d.navBodyWidth=Math.max(.08,size.x);d.navBodyDepth=Math.max(.08,size.z);d.navHeight=Math.max(.2,size.y);d.navFootOffset=-bounds.min.y+(d.navVisualOffset??0);d.navColliderY=0;d.navCenterX=center.x;d.navCenterZ=center.z}else d[key]=value;build()},d.type==='Personaje'?null:visualSource(d),assetClips);
}
if(visualSource(d)){if(!d.terrain){const panel=document.createElement('section');panel.className='matCard';const heading=document.createElement('h3');heading.textContent='Transformación del asset';panel.append(heading);const change=(rotation,fit)=>{checkpoint();d.visual={...d.visual,rotation,fit};syncCloneData(d,['visual']);finishModelChange('Transformación visual actualizada')};const angles=()=>[0,1,2].map(i=>Number(d.visual?.rotation?.[i])||0);const fit=()=>d.visual?.fit||'stretch';for(const [i,axis] of ['X','Y','Z'].entries()){const row=document.createElement('label');row.textContent=axis+' °';const input=document.createElement('input');Object.assign(input,{type:'number',step:1,value:angles()[i]});input.onchange=()=>{const a=angles();a[i]=Number(input.value)||0;change(a,fit())};row.append(input);for(const delta of [-90,90]){const b=document.createElement('button');b.textContent=(delta>0?'+':'')+delta+'°';b.onclick=()=>{const a=angles();a[i]+=delta;change(a,fit())};row.append(b)}panel.append(row)}const label=document.createElement('label');label.textContent='Encaje';const select=document.createElement('select');for(const [value,name] of [...(d.type==='Personaje'?[['height','Ajustar a la altura']]:[]),['contain','Proporcional'],['original','Tamaño original'],['stretch','Ajuste exacto'],['bridge','Origen de Blender · 1:1']])select.add(new Option(name,value));select.value=fit();select.onchange=()=>change(angles(),select.value);label.append(select);panel.append(label);const reset=document.createElement('button');reset.textContent='Restablecer orientación';reset.onclick=()=>change([0,0,0],fit());panel.append(reset);const remember=document.createElement('button');remember.textContent='Guardar orientación en asset personalizado';remember.onclick=()=>{const m=customModels.find(m=>m.id===d.visual?.assetId||m.path===visualSource(d));if(!m)return status('Este modelo no pertenece a la biblioteca personalizada');const rotation=angles();try{localStorage.setItem('horror-custom-models',JSON.stringify(customModels.map(v=>v===m?{...v,rotation}:v)));m.rotation=rotation;for(const v of libraryModels)if(v.id===m.id)v.rotation=rotation;status('Orientación guardada en la biblioteca personalizada')}catch(e){status('No se pudo guardar: '+e.message)}};panel.append(remember);el.append(panel)}if(d.type==='GLB'&&!d.terrain){const restore=document.createElement('button');restore.textContent='Restaurar dimensiones originales GLB';restore.onclick=async()=>{const src=visualSource(d);try{const size=await assetSize(src);if(!data.includes(d)||visualSource(d)!==src)return;checkpoint();const before={...d},bottom=d.y-d.h/2;Object.assign(d,nativeDimensions(size));d.y=bottom+d.h/2;if(d.visual)d.visual.fit='stretch';syncCloneData(d,['visual','visualScale']);propagateScale(d,before);finishModelChange('Dimensiones originales restauradas')}catch(err){assetError(err)}};el.append(restore)}if(d.type==='Personaje'||d.navMode&&d.navMode!=='off'){const panel=document.createElement('section');panel.className='matCard';panel.textContent='Pivote del esqueleto';const select=document.createElement('select'),refresh=document.createElement('button'),apply=document.createElement('button'),show=document.createElement('button');refresh.textContent='Listar huesos';apply.textContent='Usar hueso como pivote';show.textContent='Mostrar / ocultar esqueleto';function list(){select.replaceChildren();meshes.get(d.id)?.traverse(o=>{if(o.isBone)select.add(new Option(o.name,o.name))});if(d.navBone)select.value=d.navBone}refresh.onclick=list;apply.onclick=()=>{const root=meshes.get(d.id),bone=root?.getObjectByName(select.value);if(!bone?.isBone){status('Carga el modelo y selecciona un hueso');return}root.updateWorldMatrix(true,true);const p=root.worldToLocal(bone.getWorldPosition(new T.Vector3()));checkpoint();d.navBone=bone.name;d.navPivotX=p.x;d.navPivotZ=p.z;build()};show.onclick=()=>{const root=meshes.get(d.id);if(!root)return;const old=root.children.find(o=>o.userData.navSkeleton);if(old){root.remove(old);old.geometry.dispose();old.material.dispose();return}const helper=new T.SkeletonHelper(root);helper.userData.navSkeleton=true;helper.matrix=root.matrixWorld;scene.add(helper);root.userData.navSkeletonHelper=helper;show.disabled=true;};const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=d.navInPlace!==false;check.onchange=()=>{checkpoint();d.navInPlace=check.checked;build()};label.append('Animación in situ (hueso seleccionado)',check);panel.append(select,refresh,apply,label);el.append(panel);list()}const scaleLabel=document.createElement('label'),scaleInput=document.createElement('input');scaleLabel.textContent='Escala visual uniforme';Object.assign(scaleInput,{type:'number',min:.01,max:10,step:.05,value:d.visualScale??1});scaleInput.onchange=()=>{checkpoint();d.visualScale=Math.max(.01,Math.min(10,Number(scaleInput.value)||1));syncCloneData(d,['visualScale']);finishModelChange('Escala visual actualizada')};scaleLabel.append(scaleInput);el.append(scaleLabel);const section=document.createElement('div');el.append(section);assetClips(visualSource(d)).then(clips=>{if(!section.isConnected||!clips.length)return;const h=document.createElement('h3');h.textContent='Animaciones GLB';section.append(h);const sel=document.createElement('select');for(const c of clips){const o=document.createElement('option');o.value=c.name;o.textContent=c.name+' · '+c.duration.toFixed(2)+' s';sel.append(o)}section.append(sel);const loop=document.createElement('input');loop.type='checkbox';loop.checked=true;const label=document.createElement('label');label.textContent='Bucle';label.append(loop);section.append(label);for(const [name,fn] of [['Previsualizar',()=>animationCommand(meshes.get(d.id),'clipPlay',sel.value,{loop:loop.checked})],['Detener',()=>animationCommand(meshes.get(d.id),'clipStop')],['Usar como animación inicial',()=>{checkpoint();d.idleClip=sel.value;status('Animación inicial: '+sel.value)}],['Quitar animación inicial',()=>{checkpoint();delete d.idleClip;animationCommand(meshes.get(d.id),'clipStop')} ]]){const b=document.createElement('button');b.textContent=name;b.onclick=fn;section.append(b)}}).catch(console.warn)}for(const [k,n] of Object.entries({name:'Nombre',x:'X',y:'Centro Y',z:'Z',w:'Ancho',h:'Alto',depth:'Fondo',rot:'Giro Y °',rotX:'Giro X °',rotZ:'Giro Z °',color:'Color'})){const l=document.createElement('label'),i=document.createElement('input');if(d.type==='NavPoint'&&['w','h','depth','rot','color'].includes(k))continue;if(d.type==='Sonido'&&['w','h','depth','rot'].includes(k))continue;if(k==='h'&&(curved(d)||d.type==='Pared'))continue;if(d.type==='Imagen'&&k==='depth')continue;if(['rotX','rotZ'].includes(k)&&!freeRotation(d))continue;if(isOpening(d)&&d.wallId&&['x','z','rot','depth'].includes(k))continue;if(d.type==='Puerta'&&d.wallId&&k==='y')continue;l.textContent=d.type==='Escalera'?({w:'Recorrido X (m)',depth:'Anchura (m)',h:'Desnivel (m)',y:'Centro Y'}[k]||n):n;i.type=k==='name'?'text':k==='color'?'color':'number';i.step='.1';i.value=k==='color'?'#'+d.color.toString(16).padStart(6,'0'):(d[k]??0);i.onchange=()=>{const v=i.type==='number'?Number(i.value):k==='color'?parseInt(i.value.slice(1),16):i.value;if(i.type==='number'&&(!Number.isFinite(v)||(['w','h','depth'].includes(k)&&v<=0)))return;if(isOpening(d)&&d.wallId&&['w','h','y'].includes(k)){const wall=data.find(w=>w.id===d.wallId);if(wall){try{if(wall.structure?.locked||d.structure?.locked)throw Error('El vano o la pared están bloqueados');const n=placeOpening({...d,[k]:v},wall,data,openingOffset(d,wall));checkpoint();Object.assign(d,n);build()}catch(e){status(e.message);i.value=d[k]}return}}checkpoint();const before={...d};d[k]=v;if(connection(d)&&['w','h','depth','y'].includes(k)){
 if(k==='h'){d.rise=v;d.y=d.base+v/2}
 if(k==='y')d.base=v-d.rise/2;
 build();return
}if(['x','y','z','rot','rotX','rotZ'].includes(k))moveChildren(data,d,before);
if(d.type==='Imagen'&&d.imageRatio&&d.imageLock!==false){
 if(k==='w')d.h=v/d.imageRatio;
 if(k==='h')d.w=v*d.imageRatio;
}
if(['w','h','depth'].includes(k)&&scaleEligible(d)){if(scaleUniform&&before[k]>0){const f=d[k]/before[k];for(const a of ['w','h','depth'])if(a!==k)d[a]=Math.max(.05,before[a]*f)}const n=propagateScale(d,before);finishModelChange('Dimensiones actualizadas · '+(n+1)+' objetos');return}if(k==='color'&&d.cloneGroup){syncCloneData(d,['color']);finishModelChange('Color actualizado');return}build()};l.append(i);el.append(l)}if(themeRole(d)){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=!!d.themeLocked;l.textContent='Proteger de cambios de tema';i.onchange=()=>{checkpoint();d.themeLocked=i.checked};l.append(i);el.append(l)}if(d.prefabId){const p=document.createElement('p');p.textContent='Prefab: '+(d.prefabName||d.prefabId);el.append(p)}if(bridgePiece(d)){
 const card=document.createElement('details');card.className='matCard';card.open=true;
 card.innerHTML='<summary>Blender · GLB</summary><p>Exporta en metros, edita sin mover el origen y devuelve la selección como GLB. Las colisiones siguen en el motor.</p>';
 function action(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;card.append(b)}
 action(visualSource(d)?'Descargar GLB actual':'Exportar referencia 3D',()=>$('assetSend').click());
 if(visualSource(d)&&d.type!=='GLB')action('Descargar base sin sustituir',()=>sendBridge(true));
 action('Actualizar por ID · Blender',()=>autoBridge());
 action('Sustituir desde GLB…',()=>beginBridge(false));
 if(visualSource(d))action('Actualizar en todo el proyecto…',()=>beginBridge(true));
 const guide=document.createElement('a');guide.href='https://github.com/Onnevan/HorrorEngine/blob/main/BLENDER-BRIDGE.md';guide.target='_blank';guide.rel='noopener';guide.textContent='Guía del Bridge ↗';card.append(guide);
 el.append(card)
}
if(visualSlot(d)){const info=document.createElement('p');info.textContent='Visual: '+(visualSource(d)?'Modelo personalizado':'Geometría original');el.append(info);const b=document.createElement('button');b.textContent='Restaurar visual original';b.hidden=!visualSource(d)||d.type==='GLB';b.onclick=()=>{checkpoint();resetVisual(d);delete d.visualScale;syncCloneData(d,['visual','src','visualScale']);finishModelChange('Visual original restaurado')};el.append(b)}if(!visualSource(d))fixturePanel(el,d,patch=>{checkpoint();Object.assign(d,patch);if(d.cloneGroup)syncCloneData(d,Object.keys(patch));build()});
function field(k,n,options,defaultValue){const l=document.createElement('label'),i=document.createElement(options?'select':'input');l.textContent=n;if(options){for(const v of options){const a=document.createElement('option');a.value=v;a.textContent=k==='lightEffect'?(effects[v]||v):v||'Sin textura';i.append(a)}}else{i.type=typeof defaultValue==='boolean'?'checkbox':'number';i.step='any'}if(i.type==='checkbox')i.checked=d[k]??defaultValue;else i.value=d[k]??defaultValue;i.onchange=()=>{checkpoint();const before={...d};d[k]=i.type==='checkbox'?i.checked:options?i.value:Number(i.value);if(['w','h','depth'].includes(k)&&!d.wallId&&!d.terrain&&d.type!=='Entorno'){d[k]=Math.max(.05,Number.isFinite(d[k])?d[k]:before[k]);if(scaleUniform&&before[k]>0){const f=d[k]/before[k];for(const a of ['w','h','depth'])if(a!==k)d[a]=Math.max(.05,before[a]*f)}const n=propagateScale(d,before);finishModelChange('Dimensiones actualizadas · '+(n+1)+' objetos');return}if(k==='audioVolume')d[k]=Math.max(0,Math.min(1,d[k]));
if(k==='audioPitch')d[k]=Math.max(.5,Math.min(2,d[k]));if(k==='audioFade')d[k]=Math.max(0,Math.min(15,d[k]));
if(k==='audioNear'||k==='audioFar'){
 d.audioNear=Math.max(0,d.audioNear??1);d.audioFar=Math.max(d.audioNear+.1,d.audioFar??15);
}
if(k==='imageOpacity')d[k]=Math.max(0,Math.min(1,d[k]));if(k==='imageLock'&&d[k]&&d.imageRatio)d.h=d.w/d.imageRatio;if(k==='lightType')d.intensity=d.lightType==='sun'?1:35;if(['materialRoughness','materialMetalness'].includes(k))d[k]=Math.max(0,Math.min(1,d[k]));if(k==='textureMeters')d[k]=Math.max(.1,d[k]);if(k==='materialNormal')d[k]=Math.max(-5,Math.min(5,d[k]));build()};l.append(i);el.append(l)}if(d.type==='Portal'){const l=document.createElement('label'),sel=document.createElement('select');l.textContent='Escena destino';const fill=()=>{const maps={...(window.hePortalPublished?.scenes||{}),...localWorld().scenes};sel.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent='Seleccionar escena…';sel.append(empty);for(const [id,m] of Object.entries(maps).sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name),'es'))){const o=document.createElement('option');o.value=id;o.textContent=(m.name||id)+(id===localStorage.getItem('horror-active-scene')?' (actual)':'')+(!localWorld().scenes[id]?' (publicada)':'');sel.append(o)}if(d.destination&&!maps[d.destination]){const o=document.createElement('option');o.value=d.destination;o.textContent='Destino no disponible · '+d.destination;sel.append(o)}sel.value=d.destination||''};fill();if(!window.hePortalPublished)library().then(w=>{window.hePortalPublished=w;if(sel.isConnected)fill()}).catch(()=>{});sel.onchange=()=>{checkpoint();d.destination=sel.value};l.append(sel);el.append(l)}if(d.type==='Portal'||d.type==='Inicio'){for(const [k,n] of (d.type==='Portal'?[['arrival','ID punto llegada'],['requiredItem','Objeto requerido']]:[['arrival','ID punto llegada']])){const l=document.createElement('label'),i=document.createElement('input');l.textContent=n;i.value=d[k]||'';i.onchange=()=>{checkpoint();d[k]=i.value.trim()};l.append(i);el.append(l)}if(d.type==='Portal'){field('activation','Activación',['interact','enter'],'interact');const section=document.createElement('div');section.style.cssText='border-top:1px solid #46515c;margin-top:12px;padding-top:10px';el.append(section);const title=document.createElement('b');title.textContent='Pantalla de transición';section.append(title);const tr=d.transition??={};function setting(k,label,type,def){const l=document.createElement('label'),i=document.createElement(type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;l.textContent=label;i.value=tr[k]??def;if(type==='number'){i.min=0;i.max=20;i.step=.5}i.onchange=()=>{checkpoint();tr[k]=type==='number'?Math.max(0,Math.min(20,Number(i.value)||0)):i.value};l.append(i);section.append(l)}setting('title','Título','text','');setting('text','Texto','textarea','');setting('duration','Duración mínima (s)','number',2);setting('color','Color de fondo','color','#101318');setting('textColor','Color del texto','color','#ffffff');const preview=document.createElement('img');preview.style.cssText='width:100%;max-height:130px;object-fit:contain';preview.hidden=!tr.image;preview.src=tr.image||'';section.append(preview);const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.onchange=async()=>{const f=file.files[0];if(!f)return;try{const bitmap=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();const image=c.toDataURL('image/jpeg',.78);if(image.length>650000){status('Imagen demasiado grande');return}checkpoint();tr.image=image;preview.src=image;preview.hidden=false}catch(e){status('No se pudo cargar la imagen')}};section.append(file);const clear=document.createElement('button');clear.textContent='Quitar imagen';clear.onclick=()=>{checkpoint();delete tr.image;preview.hidden=true;preview.removeAttribute('src')};section.append(clear);const test=document.createElement('button');test.textContent='Previsualizar transición';test.onclick=()=>{const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;gap:16px;background:'+ (tr.color||'#101318')+';color:'+(tr.textColor||'#fff');if(tr.image){const img=document.createElement('img');img.src=tr.image;img.style.cssText='max-width:85vw;max-height:55vh;object-fit:contain';o.append(img)}const h=document.createElement('h1');h.textContent=tr.title||'Destino';o.append(h);const p=document.createElement('p');p.textContent=tr.text||'';o.append(p);const b=document.createElement('button');b.textContent='Cerrar previsualización';b.onclick=()=>o.remove();o.append(b);document.body.append(o)};section.append(test)}}if(d.type==='Entorno'){field('skyIntensity','Luz ambiente',null,.35);field('sunIntensity','Luz direccional',null,.6);for(const [k,n] of [['skyColor','Color cielo'],['sunColor','Color luz']]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=n;i.type='color';i.value='#'+(d[k]??0xffffff).toString(16).padStart(6,'0');i.onchange=()=>{checkpoint();d[k]=parseInt(i.value.slice(1),16);build()};l.append(i);el.append(l)}}if(d.type==='Ventana')field('windowGlass','Cristal (con colisión)',null,false);if(isOpening(d)&&d.wallId){const l=document.createElement('label'),i=document.createElement('input');l.textContent='Posición en el muro (m)';i.type='number';i.step='.05';i.value=d.offset??0;i.onchange=()=>{const wall=data.find(w=>w.id===d.wallId);if(!wall||!Number.isFinite(Number(i.value)))return;try{if(wall.structure?.locked||d.structure?.locked)throw Error('El vano o la pared están bloqueados');const n=placeOpening(d,wall,data,Number(i.value));checkpoint();Object.assign(d,n);build()}catch(e){i.value=d.offset;status(e.message)}};l.append(i);el.append(l)}if(d.type==='Puerta'){field('doorType','Mecanismo',['hinge','slide','flap','mechanical'],'hinge');field('doorSide','Lado',['left','right'],'left');field('doorDirection','Sentido',['in','out'],'in');field('doorAngle','Ángulo °',null,90);field('doorSpeed','Duración (s)',null,1);field('doorOpen','Inicialmente abierta',null,false)}if(d.type==='Luz'){field('lightType','Tipo',['point','spot','sun'],'point');field('intensity','Intensidad',null,d.lightType==='sun'?1:35);if(d.lightType==='sun')field('sunExtent','Extensión sombras m',null,40);else field('range','Alcance m',null,8);if(d.lightType==='spot')field('angle','Cono °',null,45);field('tilt','Inclinación °',null,0);field('shadows','Sombras',null,true);shadowControls(el,d,build);field('lightEffect','Animación',Object.keys(effects),'none');if(d.lightEffect&&d.lightEffect!=='none'){field('fxRate','Rate (Hz)',null,1);field('fxPhase','Fase °',null,0);field('fxDepth','Variación 0–1',null,.7);if(d.lightEffect==='swing'){field('fxAngle','Amplitud °',null,35);field('fxLength','Longitud m',null,.7)}if(['color','alarm','candle','fire'].includes(d.lightEffect)){const l=document.createElement('label'),i=document.createElement('input');l.textContent='Color secundario';i.type='color';i.value='#'+(d.fxColor??0xff0000).toString(16).padStart(6,'0');i.onchange=()=>{checkpoint();d.fxColor=parseInt(i.value.slice(1),16);build()};l.append(i);el.append(l)}}}else if(d.type==='Sonido'){
 const card=document.createElement('section');card.className='matCard';
 const title=document.createElement('p');title.textContent=d.audioName||'Sin archivo';title.style.overflowWrap='anywhere';card.append(title);
 function control(name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;card.append(b)}
 control('Cambiar archivo',()=>chooseClip(info=>{
  if(!data.includes(d))return;audition.clear();checkpoint();delete d.audioData;Object.assign(d,info);build();
 },status));
 control('Escuchar',()=>{audition.unlock();audition.clear();previewId=d.id;audition.play(d);status(mode==='plan'?'Escucha directa':'Escucha 3D desde la cámara')});
 control('Detener',()=>{audition.clear();previewId=null});
 el.append(card);
 field('audioMode','Modalidad',['3D','Ambiental','Extradiegético'],'3D');
 field('audioPitch','Tono (0.5–2)',null,1);
 field('audioFade','Fundido (s)',null,0);
 field('audioVolume','Volumen (0–1)',null,.8);
 field('audioNear','Volumen pleno (m)',null,1);
 field('audioFar','Alcance (m)',null,15);
 field('audioLoop','Bucle',null,true);
 field('audioAuto','Reproducir al inicio',null,true);
}else if(d.type==='Imagen'){
 const card=document.createElement('section');card.className='matCard';
 const preview=document.createElement('img');preview.className='imagePreview';preview.alt=d.imageName||'Imagen';if(d.imageData)textureURL(d.imageData).then(url=>preview.src=url).catch(e=>console.warn('Imagen no disponible',e));
 const replace=document.createElement('button');replace.textContent='Sustituir imagen';
 replace.onclick=()=>pickImage(info=>{if(!data.includes(d))return;checkpoint();Object.assign(d,info);if(d.imageLock!==false)d.h=d.w/d.imageRatio;build()},status);
 card.append(preview,replace);el.append(card);
 field('imageLock','Mantener proporción',null,true);
 field('imageLit','Recibir iluminación',null,false);
 field('imageOpacity','Opacidad',null,1);
}else if(!['NavPoint','Personaje','Enfermera'].includes(d.type)){const panelStart=el.children.length;materialPanel(el,d,(k,v)=>{checkpoint();const name=materialName(d);
if(k==='importTexture'){
 d.material='custom_'+uid();delete d.materialName;
 for(const p of materialKeys)if(![...mapKeys,'textureMeters','textureTileU','textureTileV'].includes(p))delete d[p];
 d.textureImage=v.imageData;d.textureLabel=v.imageName
}else if(k==='material'){d.material=v;delete d.materialName;const peer=data.find(o=>o!==d&&materialName(o)===materialName(d));for(const p of [...materialKeys,"textureImage","textureLabel"]){if(peer&&peer[p]!=null)d[p]=peer[p];else delete d[p]}}else if(k==='wallMaterialFront'||k==='wallMaterialBack'){d.wallMaterials={...(d.wallMaterials||{}),[k==='wallMaterialFront'?'front':'back']:v};}else if(materialKeys.includes(k)&&name){for(const o of data)if(materialName(o)===name)o[k]=v;d[k]=v}else d[k]=v;if(d.cloneGroup){syncCloneData(d,['material','materialName','color','textureImage','textureLabel',...materialKeys]);finishModelChange('Material vinculado actualizado')}else build()},data.filter(o=>materialName(o)===materialName(d)).length,data);if(d.type==='Ventana'){const heading=el.children[panelStart]?.querySelector('.matHead b');if(heading)heading.textContent='MATERIAL DEL MARCO';if(d.windowGlass)windowGlassPanel(el,d,(k,v)=>{checkpoint();d[k]=v;build()})}}}
let materialModeActive=false;
function clearWallHover(){if(!wallHover)return;const {obj,side,original,clone}=wallHover;if(Array.isArray(obj.material))obj.material[side==='front'?4:5]=original;clone.dispose();wallHover=null}
function setMaterialMode(active){materialModeActive=!!active;const b=$('materialMode');if(b){b.classList.toggle('active',materialModeActive);b.setAttribute('aria-pressed',String(materialModeActive))}clearWallHover();status(materialModeActive?'Materiales · Selecciona una cara de pared':'Selección · Clic para seleccionar objetos')}
function choose(t,transform=null,brush='none',collider=null){clothEditor?.cancel();if(t!=='Seleccionar')setMaterialMode(false);if(surfaceActive)stopSurface();
 if(t!=='GLB'){placementSession.cancel();assetRequest++;pending=null}
 edgeEdit=false;edgeController?.cancel();
 if($('brushPanel')?.dataset.ready){const wasSurface=['paint','unpaint','rough'].includes($('landBrush').value);finishBrush();if(wasSurface)for(const root of meshes.values())refreshTerrainPaintMasks(root,true)}
 gesture=null;clearGhost();brushPointer=lastBrush=null;
 $('landBrush').value=brush;if($('brushPanel')?.dataset.ready)brushUI();
 if(panMode)panToggle(false);
 if(touchNav!=='edit')setTouchNav('edit');
 const oldCollider=colliderEditId;
 colliderEditId=collider;
 transformMode=transform;
 modulePlacing=false;$('toolHint').textContent=t+' · '+(mode==='plan'?'Planta':'3D');tool=t;chainEnd=null;attachGizmo();if(oldCollider!==collider)build();for(const b of $('tools').querySelectorAll('[data-tool]'))b.classList.toggle('active',b.dataset.tool===t)}
const toolGroups=[['Arquitectura',['Pared','Suelo','Techo','Cúpula','Bóveda','Puerta','Ventana','Escalera','Rampa']],['Objetos genéricos',['Caja','Collider','Mesa','Silla','Armario','Cama','Objeto','Imagen','Ensamblaje']],['Custom · Proyecto',[]],['Personajes',['Personaje','NavPoint']],['Iluminación y efectos',['Luz','Partículas']],['Audio',['Sonido']],['Jugabilidad',['Trigger','Portal','Inicio']]];const toolParents=new Map();for(const [name,types] of toolGroups){const section=document.createElement('details');section.className='toolSection';const summary=document.createElement('summary');summary.textContent=name;const body=document.createElement('div');body.className='toolButtons';if(name==='Custom · Proyecto'){section.id='customTools';body.id='customBody'}section.append(summary,body);$('tools').append(section);for(const t of types)toolParents.set(t,body)}for(const t of ['Seleccionar',...toolGroups.flatMap(x=>x[1])]){const b=document.createElement('button');b.textContent=({NavPoint:'Punto nav.',Objeto:'Recogible',Caja:'Bloque'})[t]||t;b.dataset.tool=t;b.onclick=()=>{if(t==='Sonido'){chooseClip(info=>{pendingSound=info;choose('Sonido');status('Toca la planta para colocar el sonido')},status);return}if(t==='Imagen'){pickImage(info=>{pendingImage=info;choose('Imagen');status('Toca la planta para colocar la imagen')},status);return}choose(t)};if(t==='Seleccionar')$('tools').prepend(b);else toolParents.get(t).append(b)}
$('materialMode').onclick=()=>{if(tool!=='Seleccionar')choose('Seleccionar');setMaterialMode(!materialModeActive)};
let pendingImage=null,pending=null;const placementSession=createPlacementSession();
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
function yawOf(o){const forward=new T.Vector3(0,0,1).applyQuaternion(o.quaternion);return Math.atan2(forward.x,forward.z)}
const multiPivot=new T.Object3D();scene.add(multiPivot);let multiDrag=null;function multiMembers(){const ids=new Set(selectionIds());let changed=true;while(changed){changed=false;for(const d of data)if((ids.has(d.parentId)||ids.has(d.wallId))&&!ids.has(d.id)){ids.add(d.id);changed=true}}return data.filter(d=>ids.has(d.id)&&d.type!=='Entorno')}function applyMulti(commit=false){if(!multiDrag)return;
 const {center,items}=multiDrag,scale=multiPivot.scale,q=multiPivot.quaternion;
 for(const {d,b,root} of items){
  const pos=new T.Vector3((b.x-center.x)*scale.x,(b.y-center.y)*scale.y,(b.z-center.z)*scale.z).applyQuaternion(q).add(multiPivot.position);
  const rotation=q.clone().multiply(entityQuaternion(T,b));
  if(root){root.position.copy(pos);root.quaternion.copy(rotation);root.scale.set(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z))}
  if(commit){d.x=pos.x;d.y=pos.y;d.z=pos.z;saveEntityRotation(T,d,rotation);d.w=Math.max(.05,b.w*Math.abs(scale.x));d.h=Math.max(.05,b.h*Math.abs(scale.y));d.depth=Math.max(.05,b.depth*Math.abs(scale.z));if(d.wallId&&Number.isFinite(b.offset))d.offset=b.offset*Math.abs(scale.x)}
 }
}let colliderEditId=null;
function drawCollider(d,root){
 if(compound(d)&&visualSource(d)){
  const g=root.children.find(n=>n.userData.proxySource);if(!g)return;
  const panel=document.getElementById('compoundPanel'),info=panel?.querySelector('small');
  try{
   const boxes=proxyBoxes(T,d,g,visualSource(d));
   if(!boxes.length)throw Error('Volumen vacío');
   if(info&&selected===d.id)info.textContent=boxes.length+' bloques generados';
   if(panel?.open){root.add(preview(T,boxes));const candidates=modelWalkCandidates(d,boxes);if(candidates.length){const nav=preview(T,candidates.map(b=>({...b,y:b.y+b.h/2+.015,h:.02})));nav.material.color.setHex(0x9cff45);nav.material.opacity=.85;root.add(nav)}if(info&&d.navFromModel)info.textContent+=' · '+candidates.length+' superficies candidatas'}
   return;
  }catch(err){if(info)info.textContent='Se usa caja de respaldo. '+err.message}
 }
const agent=d.type==='Personaje'||d.type==='Enfermera'||d.navMode&&d.navMode!=='off';const r=d.navRadius??Math.max(.15,Math.min(d.w,d.depth)*.45),h=d.navHeight??Math.min(1.75,d.h);const cp=d.colliderProfile,shape=d.colliderShape||(d.outdoorKind==='tree'?'cylinder':'box'),ch=cp?cp.h*d.h:d.colliderHeight>0?d.colliderHeight:d.h, factor=(d.outdoorKind==='tree'?.12:1)*(d.colliderScale??1),cw=cp?cp.w*d.w:d.w*factor,cd=cp?cp.d*d.depth:d.depth*factor,cr=cp?cp.r*Math.max(d.w,d.depth):d.colliderRadius>0?d.colliderRadius:Math.max(cw,cd)/2;let geom;if(agent)geom=d.navCollisionMode==='box'?box(d.navBodyWidth??r*2,h,d.navBodyDepth??r*2):new T.CylinderGeometry(r,r,h,16);else if(shape==='cylinder')geom=new T.CylinderGeometry(cr,cr,ch,24);else if(shape==='cone')geom=new T.ConeGeometry(cr,ch,24);else if(shape==='sphere'){geom=new T.SphereGeometry(1,16,12);geom.scale(cr,ch/2,cr)}else geom=box(cw,ch,cd);if(shape!=='none'||agent){const outline=new T.LineSegments(new T.EdgesGeometry(geom),new T.LineBasicMaterial({color:0x55ccff,depthTest:false}));outline.renderOrder=999;if(agent){
 const base=d.navSupportMode==='manual'?undefined:root.children.find(c=>Number.isFinite(c.userData.navBase))?.userData.navBase;
 const circle=d.navCollisionMode!=='box';
 outline.position.set((circle?d.navPivotX:null)??d.navCenterX??0,h/2-(base??d.navFootOffset??d.h/2)+(d.navColliderY??0),(circle?d.navPivotZ:null)??d.navCenterZ??0);
 }else if(cp)outline.position.set(cp.x*d.w,cp.y*d.h,cp.z*d.depth);else outline.position.y=-d.h/2+ch/2+(d.colliderOffsetY||0);outline.userData.colliderOutline=true;root.add(outline)}geom.dispose()}
function clearOutlines(root){
 for(const old of [...root.children])if(old.userData.colliderOutline){
  if(gizmo.object===old)gizmo.detach();
  root.remove(old);old.geometry.dispose();old.material.dispose();
 }
}
function refreshColliders(targets){
 const selectedIds=new Set(selectionIds());
 for(const d of targets){
  const root=meshes.get(d.id);if(!root||!selectedIds.has(d.id))continue;
  clearOutlines(root);drawCollider(d,root);
 }
 attachGizmo();
}
function colliderPeers(d){return data.filter(v=>v.id===d.id||(visualSource(d)&&visualSource(v)===visualSource(d)&&!v.terrain&&['GLB','Caja','Mesa'].includes(v.type))||(d.scatterSource&&v.scatterSource===d.scatterSource)||(!visualSource(d)&&d.outdoorKind==='tree'&&v.outdoorKind==='tree'&&!visualSource(v)&&v.treeType===d.treeType))}
function colliderPatch(d,patch,share=true){const targets=share?colliderPeers(d):[d];for(const v of targets)Object.assign(v,patch);return targets}
function fitCollider(d,base){const root=meshes.get(d.id);if(!root)return;root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),pts=[],bounds=new T.Box3();root.traverseVisible(o=>{if(!o.isMesh||o.userData.colliderOutline)return;for(let n=o;n&&n!==root;n=n.parent)if(/^(COLLIDER_|TRIGGER_|SOCKET_)/i.test(n.name))return;const a=o.geometry?.attributes.position;if(!a)return;const m=inv.clone().multiply(o.matrixWorld),v=new T.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);bounds.expandByPoint(v);pts.push(v.clone())}});if(bounds.isEmpty()){status('Espera a que cargue el modelo');return}const span=bounds.max.y-bounds.min.y,low=base?pts.filter(v=>v.y<=bounds.min.y+span*.15):pts,b=new T.Box3().setFromPoints(low),c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());let radius=0;for(const v of low)radius=Math.max(radius,Math.hypot(v.x-c.x,v.z-c.z));const height=base?Math.min(span,3):span;return {colliderShape:base?'cylinder':'box',colliderProfile:{x:c.x/d.w,z:c.z/d.depth,y:(bounds.min.y+height/2)/d.h,h:Math.max(.01,height/d.h),r:Math.max(.01,radius/Math.max(d.w,d.depth)),w:Math.max(.01,size.x/d.w),d:Math.max(.01,size.z/d.depth)}}}
function attachGizmo(){syncMode();gizmo.detach();if(!transformMode&&!window.heRecordTarget)return;gizmo.setSpace(designLocal?'local':'world');gizmo.setTranslationSnap(toolSettings.translate?toolSettings.translateStep:null);gizmo.setRotationSnap(toolSettings.rotate?toolSettings.rotateStep*Math.PI/180:null);gizmo.setScaleSnap(toolSettings.scale?toolSettings.scaleStep/100:null);if(surfaceActive)return;if(colliderEditId===selected&&selectionIds().length===1&&!window.heRecordTarget){const root=meshes.get(selected),o=root?.children.find(n=>n.userData.colliderOutline&&!n.userData.compound);if(o){gizmo.camera=camera;gizmo.setMode(transformMode==='scale'?'scale':'translate');gizmo.showX=gizmo.showY=gizmo.showZ=true;gizmo.attach(o);return}}if(window.heRecordTarget&&meshes.has(window.heRecordTarget)){gizmo.camera=camera;gizmo.setMode(transformMode||'translate');gizmo.showX=gizmo.showY=gizmo.showZ=true;gizmo.attach(meshes.get(window.heRecordTarget));return;}if(tool==='Seleccionar'&&selectionIds().length>1){const ds=data.filter(d=>selectionIds().includes(d.id)&&meshes.has(d.id));if(!ds.length)return;multiPivot.position.set(0,0,0);for(const d of ds)multiPivot.position.add(new T.Vector3(d.x,d.y,d.z));multiPivot.position.multiplyScalar(1/ds.length);multiPivot.rotation.set(0,0,0);multiPivot.scale.set(1,1,1);gizmo.camera=camera;gizmo.setMode(transformMode);gizmo.showX=gizmo.showZ=transformMode!=='rotate'||mode==='3d'&&multiMembers().every(freeRotation);gizmo.showY=mode==='3d'||transformMode==='rotate'||transformMode==='scale';gizmo.attach(multiPivot);return}if(tool!=='Seleccionar'||!meshes.has(selected)||data.find(d=>d.id===selected)?.wallId||connection(data.find(d=>d.id===selected)))return;gizmo.camera=camera;gizmo.setMode(transformMode);gizmo.showX=gizmo.showZ=transformMode!=='rotate'||mode==='3d'&&freeRotation(data.find(d=>d.id===selected));gizmo.showY=mode==='3d'||transformMode==='rotate'||transformMode==='scale';gizmo.attach(meshes.get(selected));}
// Shift + arrastrar: crea una copia en el mismo sitio antes de que TransformControls
// procese el pointerdown. Así el propio gizmo mueve la copia y conserva el original.
let copyArmed=false,pendingShiftCopy=null;
function discardDragCopy(pending){
 if(pendingShiftCopy===pending)pendingShiftCopy=null;
 if(history.at(-1)===pending.checkpoint)history.pop();
 const ids=new Set(pending.copies.map(d=>d.id));
 data=data.filter(d=>!ids.has(d.id));
 selected=pending.selected;selectionAnchor=pending.anchor;selectionSet=pending.selection;
 build();save();status('Copia cancelada');
}
function cancelDragCopy(){
 const pending=pendingShiftCopy;
 if(!pending)return;
 pendingShiftCopy=null;
 if(gizmo.dragging){
  multiDrag=null;
  gizmo.pointerUp(null);
 }
 discardDragCopy(pending);
}
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 const cancel=document.querySelector('#he-copy-mode-dialog [data-cancel-copy]');
 if(!pendingShiftCopy&&!copyArmed&&!cancel)return;
 e.preventDefault();e.stopImmediatePropagation();
 copyArmed=false;
 if(cancel)cancel.click();else if(pendingShiftCopy)cancelDragCopy();else syncMode();
},true);
function beginDragCopy(e){
 if(!(e.shiftKey||copyArmed)||e.button!==0||pendingShiftCopy||gizmo.dragging||!gizmo.enabled||
    transformMode!=='translate'||tool!=='Seleccionar'||!gizmo.object||
    colliderEditId===selected||window.heRecordTarget||window.heTimeline?.isRecording()||
    surfaceActive||replacementPreview||panMode||spacePan||touchNav!=='edit')return;
 // Touch and Pencil have no preceding hover. Pick at the current contact.
 const rect=e.currentTarget.getBoundingClientRect();
 const pointer={x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height,button:0};
 gizmo.pointerHover(pointer);
 if(!['X','Y','Z','XY','XZ','YZ','XYZ'].includes(gizmo.axis))return;
 const originals=multiMembers().filter(d=>!d.wallId&&!d.terrain&&!d.structure?.locked);
 if(!originals.length)return;
 
 const idMap=new Map(originals.map(d=>[d.id,uid()]));
 checkpoint();
 const names=new Set(data.map(d=>d.name));
 const copies=originals.map(d=>{
  const q=JSON.parse(JSON.stringify(d));
  q.id=idMap.get(d.id);delete q.duplicateFamily;delete q.cloneGroup;
  const base=(d.name||d.type).replace(/(?:\\s+copia(?:\\s+\\d+)?|\\.\\d{3,})+$/i,'');
  let n=1;do{q.name=base+'.'+String(n++).padStart(3,'0')}while(names.has(q.name));names.add(q.name);
  if(idMap.has(q.parentId))q.parentId=idMap.get(q.parentId);
  else if(q.parentId&&!data.some(p=>p.id===q.parentId))delete q.parentId;
  for(const rule of q.logic||[])for(const a of [...(rule.yes||[]),...(rule.no||[])])if(idMap.has(a.target))a.target=idMap.get(a.target);
  return q;
 });
 data.push(...copies);
 copyArmed=false;
 const pending=pendingShiftCopy={originals,copies,started:false,pointerId:e.pointerId,
  selected,anchor:selectionAnchor,selection:new Set(selectionSet),checkpoint:history.at(-1)};
 selectionSet=new Set(copies.map(d=>d.id));
 selected=selectionAnchor=copies.at(-1).id;

 build();
 attachGizmo();
 status('Copia provisional · arrastra y suelta para elegir su modalidad');
 // The capture listener runs before TransformControls. Wait until the whole event finishes.
 setTimeout(()=>{if(pendingShiftCopy===pending&&!pending.started)discardDragCopy(pending)},0);
}
gizmo.addEventListener('dragging-changed',e=>{transforming=e.value;orbit.enabled=mode==='3d'&&!e.value;if(window.heTimeline?.isRecording()){if(!e.value)window.heTimeline.capture();return}if(gizmo.object?.userData.colliderOutline){if(e.value){checkpoint();return}const d=data.find(v=>v.id===selected),o=gizmo.object;if(d){const b=o.geometry.boundingBox|| (o.geometry.computeBoundingBox(),o.geometry.boundingBox),sz=b.getSize(new T.Vector3()).multiply(o.scale).abs?.()||b.getSize(new T.Vector3()).multiply(o.scale);const patch={x:o.position.x/d.w,z:o.position.z/d.depth,y:o.position.y/d.h,h:Math.max(.01,Math.abs(sz.y)/d.h),r:Math.max(.01,Math.max(Math.abs(sz.x),Math.abs(sz.z))/2/Math.max(d.w,d.depth)),w:Math.max(.01,Math.abs(sz.x)/d.w),d:Math.max(.01,Math.abs(sz.z)/d.depth)};refreshColliders(colliderPatch(d,{colliderProfile:patch},document.getElementById('shareCollider')?.checked??false));save()}return}if(gizmo.object===multiPivot){if(e.value){if(!pendingShiftCopy)checkpoint();multiDrag={center:multiPivot.position.clone(),items:multiMembers().map(d=>({d,b:{...d},root:meshes.get(d.id)}))}}else if(multiDrag){applyMulti(true);multiDrag=null;finishModelChange('Transformación guardada')}return}if(e.value){if(!pendingShiftCopy)checkpoint();const d=data.find(v=>v.id===selected);scaleDragPeers=transformMode==='scale'&&d&&!d.wallId&&!d.terrain&&d.type!=='Entorno'?scalePeers(d).map(v=>({root:meshes.get(v.id)})).filter(v=>v.root):[]}else {scaleDragPeers=[];const d=data.find(v=>v.id===selected),o=gizmo.object;if(d&&o){const before={...d};d.x=o.position.x;d.y=o.position.y;d.z=o.position.z;if(transformMode==='rotate')saveEntityRotation(T,d,o.quaternion);moveChildren(data,d,before);d.w*=Math.abs(o.scale.x);d.h*=Math.abs(o.scale.y);d.depth*=Math.abs(o.scale.z);d.w=Math.max(.05,d.w);d.h=Math.max(.05,d.h);d.depth=Math.max(.05,d.depth);
if(d.type==='Imagen'&&d.imageLock!==false&&d.imageRatio){
 if(Math.abs(o.scale.y-1)>Math.abs(o.scale.x-1))d.w=d.h*d.imageRatio;
 else d.h=d.w/d.imageRatio;
}
if(transformMode==='scale'&&!d.wallId&&!d.terrain&&d.type!=='Entorno')propagateScale(d,before);
const keep=d.type==='GLB'&&!d.terrain&&!d.wallId&&transformMode!=='scale'&&meshes.get(d.id)===o&&!data.some(child=>child.parentId===d.id)&&!d.structure&&!window.heRecordTarget;
if(keep&&transformMode==='rotate')applyEntityRotation(o,d);
finishModelChange('Transformación guardada',keep)}}});
gizmo.addEventListener('dragging-changed',e=>{
 if(e.value){if(pendingShiftCopy)pendingShiftCopy.started=true;return}
 const pending=pendingShiftCopy;
 if(!pending?.started)return;
 pendingShiftCopy=null;
 if(!pending.copies.some((copy,i)=>{
  const src=pending.originals[i];
  return Math.hypot(copy.x-src.x,copy.y-src.y,copy.z-src.z)>1e-6;
 })){discardDragCopy(pending);return}
 setTimeout(()=>{
  const overlay=document.createElement('div');
  overlay.id='he-copy-mode-dialog';
  overlay.style.cssText='position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:#080b10b8;padding:18px';
  const panel=document.createElement('section');
  panel.style.cssText='width:min(440px,100%);background:#202630;border:1px solid #46515c;border-radius:12px;padding:18px;color:#e8edf3;box-shadow:0 18px 60px #0009;font:14px system-ui';
  const title=document.createElement('h3');title.textContent='¿Qué tipo de copia deseas crear?';title.style.margin='0 0 12px';
  const desc=document.createElement('p');desc.textContent='La copia ya está colocada. Elige cómo compartirá los recursos con el original.';desc.style.cssText='color:#aab5c2;line-height:1.45;margin:0 0 14px';
  panel.append(title,desc);
  const close=()=>overlay.remove();
  const chooseCopy=(mode)=>{
   if(!data.some(d=>d.id===pending.copies[0]?.id)){close();return}
   if(mode==='linked'){
    const group=pending.originals.find(d=>d.cloneGroup)?.cloneGroup||uid();
    for(let i=0;i<pending.copies.length;i++){
     const original=pending.originals[i],copy=pending.copies[i];
     original.cloneGroup??=group;copy.cloneGroup=original.cloneGroup;
     delete original.duplicateFamily;delete copy.duplicateFamily;
     copyCloneData(original,copy);
    }
    scaleScope='family';
   }else if(mode==='instance'){
    for(let i=0;i<pending.copies.length;i++){
     const original=pending.originals[i],copy=pending.copies[i];
     if(!visualSource(original)){status('La instancia requiere un recurso visual compartido; se conserva como copia independiente');continue}
     copy.instanceOf=original.id;
     copy.instanceSource=visualSource(original);
     copy.instanceMode='shared-resource';
     delete copy.cloneGroup;delete copy.duplicateFamily;
    }
   }else{
    for(const copy of pending.copies){delete copy.instanceOf;delete copy.instanceSource;delete copy.instanceMode;delete copy.cloneGroup;delete copy.duplicateFamily}
   }
   close();
   finishModelChange(mode==='instance'?'Instancias creadas · recursos gráficos compartidos':mode==='linked'?'Clones vinculados creados':'Copias independientes creadas');
  };
  const button=(heading,detail,mode,primary=false)=>{
   const b=document.createElement('button');b.type='button';
   b.style.cssText='display:block;width:100%;text-align:left;padding:11px 12px;margin:7px 0;border:1px solid '+(primary?'#299e91':'#46515c')+';border-radius:8px;background:'+(primary?'#183c3a':'#2a323d')+';color:#f1f5f9;cursor:pointer';
   const strong=document.createElement('strong');strong.textContent=heading;
   const small=document.createElement('span');small.textContent=detail;small.style.cssText='display:block;color:#b5c0cc;font-size:12px;margin-top:4px;line-height:1.4';
   b.append(strong,small);b.onclick=()=>chooseCopy(mode);panel.append(b);
  };
  button('Copia independiente','Entidad y propiedades independientes. Los recursos GLB cargados pueden seguir beneficiándose de la caché compartida.','independent');
  button('Instancia de recurso compartido','Transformación y lógica propias; referencia el mismo recurso gráfico y comparte geometría/materiales mediante la caché de modelos.','instance',true);
  button('Clon vinculado','Comparte las propiedades visuales sincronizadas con el original.','linked');
  const cancel=document.createElement('button');cancel.textContent='Cancelar copia';cancel.style.cssText='margin-top:8px;padding:8px 12px;background:transparent;border:1px solid #596575;border-radius:7px;color:#e8edf3;cursor:pointer';
  cancel.dataset.cancelCopy='true';
  cancel.onclick=()=>{close();discardDragCopy(pending)};
  panel.append(cancel);overlay.append(panel);overlay.addEventListener('click',e=>{if(e.target===overlay)cancel.click()});document.body.append(overlay);
 },0);
});
gizmo.addEventListener('objectChange',()=>{if(multiDrag)applyMulti();else if(transforming&&transformMode==='scale'&&gizmo.object){const s=gizmo.object.scale;for(const {root} of scaleDragPeers)root.scale.set(Math.abs(s.x),Math.abs(s.y),Math.abs(s.z))}});

const selectOnly=document.createElement('button');
selectOnly.id='selectOnly';
selectOnly.title='Seleccionar sin transformar (V)';
selectOnly.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 3l16 10-7 1-4 7z"/></svg>Seleccionar';
$('move').before(selectOnly);
const modeBar=document.createElement('div');
modeBar.id='heModeBar';
modeBar.innerHTML='<span role="status"></span><button type="button" title="Volver a selección (Esc)">Salir <kbd>Esc</kbd></button>';
$('viewport').append(modeBar);
modeBar.firstChild.style.cssText='min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';const modeStyle=document.createElement('style');
modeStyle.textContent=`
#heModeBar{position:absolute;z-index:5;top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:94%;width:max-content;padding:4px 5px 4px 13px;border:1px solid #536474;border-radius:12px;background:#111820f2;color:#edf4fa;font:600 13px/1.3 system-ui;box-shadow:0 3px 14px #0004;pointer-events:none}
#heModeBar span:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-right:8px}
#heModeBar[data-active="false"]{padding:7px 12px;color:#c1ced9}
#heModeBar[data-active="false"] button{display:none}
#heModeBar button{pointer-events:auto;background:#25403f;color:#90f4e3;border:1px solid #507e79;min-height:34px;padding:4px 10px;display:flex;gap:8px;align-items:center}
#heModeBar kbd{font:11px system-ui;border:1px solid #ffffff44;padding:1px 4px;border-radius:4px}
@media(pointer:coarse){#heModeBar kbd{display:none}#heModeBar button{min-height:44px;min-width:66px}}
`;
document.head.append(modeStyle);
const transformTools={move:'translate',rotate:'rotate',scale:'scale'};
function modeLabel(){
 if(window.heRecordTarget)return 'Grabación';
 if(panMode)return 'Desplazar';
 if(mode==='3d'&&touchNav!=='edit')return touchNav==='orbit'?'Órbita':'Desplazar';
 const brush=$('landBrush');
 if(brush.value!=='none')return brush.value==='scatter'?'Pintar objetos':brush.selectedOptions[0].textContent;
 if(modulePlacing)return 'Colocar módulo';
 if(tool!=='Seleccionar')return 'Colocar · '+(tool==='GLB'?'Modelo 3D':tool);
 if(edgeEdit)return 'Editar bordes';
 const label=({translate:'Mover',rotate:'Rotar',scale:'Escalar'})[transformMode]||'Selección';
 if(colliderEditId)return 'Collider · '+label;
 return multiSelect?label+' · Múltiple':label
}
function syncMode(){
 if(refreshTransformBar){
  const show=tool==='Seleccionar'&&!edgeEdit&&!panMode&&touchNav==='edit';
  const canMove=show&&transformMode==='translate'&&!window.heRecordTarget&&!colliderEditId;
  const roots=canMove?supportRoots():[];
  if(!canMove||surfaceActive)copyArmed=false;
  refreshTransformBar(show?transformMode:null,{copyArmed,canCopy:canMove&&!!selected,canAlign:roots.some(freeRotation),hasRoot:!!roots.length,canPlace:roots.length===1&&selectionIds().length===1&&meshes.has(selected),placing:surfaceActive,collider:!!colliderEditId||!!window.heRecordTarget})
 }
 if(!$('heModeBar'))return;
 const action=modeLabel(),plain=action==='Selección',label=soloIds?'Solo · '+(soloIds.size>1?soloIds.size+' objetos':data.find(d=>soloIds.has(d.id))?.name||'Objeto')+(plain?'':' · '+action):action;
 modeBar.dataset.active=String(!plain);
 if($('edgeEdit')){$('edgeEdit').classList.toggle('active',edgeEdit&&!panMode&&touchNav==='edit');$('edgeEdit').setAttribute('aria-pressed',String(edgeEdit&&!panMode&&touchNav==='edit'))}
 if(modeBar.firstChild.textContent!==label)modeBar.firstChild.textContent=label;
 $('toolHint').textContent=label+' · '+(mode==='plan'?'Planta':'3D');
 for(const [id,m] of Object.entries({selectOnly:null,...transformTools})){
  const active=id==='selectOnly'?plain||action==='Selección · Múltiple':transformMode===m&&!panMode&&touchNav==='edit';
  $(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active))
 }
}
function exitMode(){
 if(transforming)return;
 if(window.heRecordTarget)window.heTimeline?.stop();
 multiSelect=false;multiButton.classList.remove('active');multiButton.setAttribute('aria-pressed','false');
 choose('Seleccionar');status('Selección · Clic o toque para seleccionar')
}
selectOnly.onclick=modeBar.lastChild.onclick=exitMode;
for(const [id,m] of Object.entries(transformTools))$(id).onclick=()=>choose('Seleccionar',m,'none',m==='rotate'?null:colliderEditId);

let gesture=null,ghost=null,chainEnd=null,brushPointer=null,lastBrush=null;const multiButton=document.createElement('button');multiButton.textContent='Selección múltiple';multiButton.title='Añadir o quitar objetos de la selección';$('move').parentElement.append(multiButton);multiButton.onclick=()=>{multiSelect=!multiSelect;multiButton.classList.toggle('active',multiSelect);multiButton.setAttribute('aria-pressed',String(multiSelect));choose('Seleccionar',transformMode)};window.addEventListener('keydown',e=>{if(e.repeat||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||transforming||document.querySelector('dialog[open]')||window.heTimeline?.isRecording())return;
if(e.key==='Escape'&&document.activeElement?.tagName==='SELECT'&&(soloIds||modeLabel()!=='Selección'))document.activeElement.blur();
if(editingText())return;
if(e.key==='/'||e.code==='NumpadDivide'){e.preventDefault();isolate();return}
if(e.key==='Escape'&&soloIds&&modeLabel()==='Selección'){e.preventDefault();setSolo(null);return}
if(e.code==='KeyV'||(e.key==='Escape'&&modeLabel()!=='Selección')){e.preventDefault();exitMode();return}
if(e.key==='Escape'&&tool==='GLB'){choose('Seleccionar');status('Colocación cancelada');return}if(e.key==='Escape'){selectionSet.clear();selectionAnchor=selected=null;gesture=null;clearGhost();build()}});const fingers=new Map();let pinch=null,zoom=1;

// El aislamiento pertenece al visor. Nunca se escribe en la escena.
const soloButton=document.createElement('button'),soloTerrain=document.createElement('button'),soloBack=document.createElement('button');
soloButton.type=soloTerrain.type=soloBack.type='button';
soloButton.id='isolateSelection';soloButton.title='Aislar selección o volver a la escena (/)';
$('frameSelected').after(soloButton);
$('landBrush').closest('label').before(soloTerrain);
soloBack.style.cssText='color:#ffdc99;background:#392f20;border-color:#967340;white-space:nowrap;pointer-events:auto';
soloBack.textContent='Ver todo';
modeBar.append(soloBack);
function setSolo(ids){
 const had=!!soloIds;soloIds=ids?.length?new Set(ids):null;
 if(soloIds&&selected&&!soloIds.has(selected)){
  selectionSet.clear();selectionAnchor=selected=null;
  colliderEditId=null;gizmo.detach();list();inspector()
 }
 soloButton.textContent=soloIds?'Ver todo':'Aislar';
 soloButton.classList.toggle('active',!!soloIds);
 soloButton.setAttribute('aria-pressed',String(!!soloIds));
 soloTerrain.textContent=soloIds?'Ver todo':'Aislar terreno';
 soloBack.style.display=soloIds?'flex':'none';
 syncMode();if(had||soloIds)refreshIsolatedSlabs()
}
function isolate(terrainOnly=false){
 if(transforming||window.heTimeline?.isRecording())return;
 if(soloIds){setSolo(null);return}
 const ids=terrainOnly?data.filter(d=>d.terrain).slice(0,1).map(d=>d.id):selectionIds();
 const visible=ids.filter(id=>meshes.has(id));
 if(!visible.length)return status(terrainOnly?'No hay terreno visible en esta planta':'Selecciona uno o varios objetos visibles');
 setSolo(visible)
}
soloButton.onclick=()=>isolate();
soloTerrain.onclick=()=>isolate(true);
soloBack.onclick=()=>setSolo(null);
setSolo(null);

function ground(e){const b=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);if(mode==='3d'&&['Puerta','Ventana'].includes(tool)){const hits=ray.intersectObjects(group.children.filter(vpAllowed),true);for(const hit of hits){let o=hit.object;while(o&&!o.userData.id)o=o.parent;const d=data.find(v=>v.id===o?.userData.id);if(d?.type==='Pared'&&(d.level||'base')===activeLevel)return new T.Vector3(hit.point.x,0,hit.point.z)}}if(mode==='3d'&&['Caja','Collider','GLB'].includes(tool)&&designSurface){const hits=ray.intersectObjects(group.children.filter(vpAllowed),true);for(const hit of hits){let o=hit.object;if(!o.isMesh||o.userData.colliderOutline||!o.visible)continue;while(o&&!o.userData.id)o=o.parent;const d=data.find(v=>v.id===o?.userData.id);if(!d||['Trigger','Portal','Luz','Sonido','NavPoint','Partículas','Inicio','Personaje','Enfermera'].includes(d.type))continue;const q=new T.Vector3(snap(hit.point.x),0,snap(hit.point.z));q.surfaceY=hit.point.y;return q}}if(!ray.ray.intersectPlane(plane,point))return null;const p=new T.Vector3(snap(point.x),0,snap(point.z));if(tool==='Pared'){let best=.35;for(const d of data.filter(d=>d.type==='Pared'&&(d.level||'base')===activeLevel))for(const sign of [-1,1]){const a=d.rot*Math.PI/180,q=new T.Vector3(d.x+sign*d.w/2*Math.cos(a),0,d.z-sign*d.w/2*Math.sin(a));const dist=Math.hypot(q.x-point.x,q.z-point.z);if(dist<best){best=dist;p.copy(q)}}}return p}
function draft(a,b){const [w,h,depth,color]=defs[tool];let dx=b.x-a.x,dz=b.z-a.z;if(tool==='Pared'){const v=wallVector(a,b,data.filter(w=>w.type==='Pared'&&(w.level||'base')===activeLevel),$('angle').value);dx=v.x;dz=v.z;b=new T.Vector3(a.x+dx,0,a.z+dz)}const d={id:uid(),type:tool,name:tool+' '+(data.length+1),x:a.x,z:a.z,y:tool==='Techo'?2.75:tool==='Luz'?2.4:tool==='Ventana'?1.5:tool==='Suelo'?-.05:tool==='GLB'?0:h/2,w,h,depth,color,rot:0};if(tool==='Ensamblaje'){d.name='Columna paramétrica';d.parametricAssembly={type:'column',height:4,components:{}};d.h=4;d.y=2;d.w=1;d.depth=1;}if(tool==='Enfermera')Object.assign(d,{name:'Sor Inés '+(1+data.filter(x=>x.type==='Enfermera').length),navMode:'wander',navSpeed:.85,navRange:12,navWait:.5,listenInterval:9,listenSeconds:3.4,hearing:5});
if(tool==='Partículas'){d.y=1.5;d.particlePreset='Polvo'}
if(tool==='NavPoint'){
 const prev=data.filter(o=>o.type==='NavPoint');
 d.navGroup=prev.at(-1)?.navGroup??1;
 d.navOrder=1+Math.max(0,...prev.filter(o=>o.navGroup===d.navGroup).map(o=>o.navOrder||0));
 d.name='Punto '+d.navGroup+'.'+d.navOrder;
}
if(tool==='Sonido'&&pendingSound){Object.assign(d,pendingSound);d.name=d.audioName;d.y=1.5}
if(tool==='Imagen'&&pendingImage){
 Object.assign(d,pendingImage);d.name=d.imageName;d.w=1.5*Math.min(1,d.imageRatio);d.h=d.w/d.imageRatio;d.y=1.5;
}
if(tool==='Pared'){d.h=Math.max(.1,Number($('wallHeight').value)||2.7);d.y=d.h/2;d.w=Math.hypot(dx,dz);d.x=(a.x+b.x)/2;d.z=(a.z+b.z)/2;d.rot=-Math.atan2(dz,dx)*180/Math.PI;if(!dx&&!dz){d.x=a.x+.25;d.rot=0}}else if(curved(d)){if(Math.abs(dx)>.1&&Math.abs(dz)>.1){d.w=Math.max(.5,Math.abs(dx));d.depth=Math.max(.5,Math.abs(dz));d.x=(a.x+b.x)/2;d.z=(a.z+b.z)/2}d.h=d.type==='Cúpula'?Math.min(d.w,d.depth)/2:d.w/2;d.material="plaster";d.shellThickness=Math.min(.15,d.h*.5);d.y=Math.max(.1,Number($('wallHeight').value)||2.7)+d.h/2}else if(['Suelo','Techo','Mesa','Caja','Collider','Trigger'].includes(tool)){d.w=Math.max(.5,Math.abs(dx));d.depth=Math.max(.5,Math.abs(dz));d.x=(a.x+b.x)/2;d.z=(a.z+b.z)/2}if(['Silla','Cama','Armario'].includes(tool)&&Math.abs(dx)>.15&&Math.abs(dz)>.15){
 d.w=Math.abs(dx);d.depth=Math.abs(dz);d.x=(a.x+b.x)/2;d.z=(a.z+b.z)/2
}
if(tool==='Collider'){d.type='Caja';d.collisionOnly=true;d.blockShape='box';d.colliderShape='box'}if(tool==='Caja'){d.blockShape=blockShape;d.colliderShape=['cylinder','cone','sphere'].includes(blockShape)?blockShape:'box'}if(tool==='Trigger')d.logic=[{event:'enter',condition:'always',once:true,yes:[{type:'message',value:'Trigger activado'}],no:[]}];d.level=activeLevel;const base=levels.find(l=>l.id===activeLevel)?.height||0;d.y+=base;if(['Caja','Collider'].includes(tool)&&designSurface&&Number.isFinite(a.surfaceY))d.y=a.surfaceY+d.h/2;
if(tool==='NavPoint'||tool==='Personaje'||tool==='Enfermera'){
 const t=data.find(o=>o.terrain&&!visualSource(o)&&Math.abs(o.x-d.x)<=o.w/2&&Math.abs(o.z-d.z)<=o.depth/2);
 if(t&&activeLevel==='base')d.y=t.y+terrainHeight(t,d.x-t.x,d.z-t.z)+d.h/2;
}
if(tool==='GLB'&&pending){Object.assign(d,pending);d.y=base+d.h/2}if(connection(d)){const target=levels.find(l=>l.id===$('targetLevel').value);d.base=base;d.rise=target?target.height-base:0;d.targetLevel=target?.id;d.w=Math.max(.5,Math.hypot(dx,dz));d.x=(a.x+b.x)/2;d.z=(a.z+b.z)/2;d.rot=-Math.atan2(dz,dx)*180/Math.PI;d.h=Math.max(.05,d.rise);d.y=base+d.rise/2}return d}
function clearGhost(){if(ghost){scene.remove(ghost);ghost.geometry.dispose();ghost.material.dispose();ghost=null}}
let canvas=renderer.domElement;
const viewportEvents=[];
clothEditor=createClothEditor(T,{scene,getRoot:id=>meshes.get(id),getCamera:()=>camera,getCanvas:()=>canvas,checkpoint,save,refresh:inspector,status,clips:d=>assetClips(visualSource(d)),play:(id,name)=>animationCommand(meshes.get(id),'clipPlay',name,{loop:true,fade:.15})});
for(const ev of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])onViewport(ev,e=>clothEditor.pointer(e),true);
onViewport('pointerdown',beginDragCopy,true);
onViewport('pointercancel',e=>{if(pendingShiftCopy?.pointerId===e.pointerId)cancelDragCopy()},true);
function onViewport(...args){viewportEvents.push(args);canvas.addEventListener(...args)}
function swapViewport(next){clothEditor?.detach();if(surfaceActive)stopSurface();
 const old=canvas;
 if(old===next)return;
 if($('brushPanel')?.dataset.ready)finishBrush();
 orbit.disconnect();gizmo.disconnect();
 for(const args of viewportEvents)old.removeEventListener(...args);
 next.className=old.className;next.id=old.id;next.style.cssText=old.style.cssText;
 old.replaceWith(next);canvas=next;
 orbit.connect(next);gizmo.connect(next);
 for(const args of viewportEvents)next.addEventListener(...args);
 fingers.clear();pinch=null;gesture=null;panDrag=null;flyLook=null;navKeys.clear();
 if(gizmo.dragging)gizmo.dragging=false;
 gizmo.enabled=!panMode;orbit.enabled=mode==='3d';attachGizmo();
}

bindSurface();
onViewport('dragover',ev=>{if(Array.from(ev.dataTransfer.types).includes('application/x-he-asset')){ev.preventDefault();ev.dataTransfer.dropEffect='copy'}});
onViewport('drop',ev=>{const id=ev.dataTransfer.getData('application/x-he-asset');if(!id)return;ev.preventDefault();clearReplacementPreview();const asset=libraryModels.find(m=>m.id===id);if(!asset)return;const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1),camera);for(const hit of ray.intersectObjects(group.children.filter(vpAllowed),true)){let o=hit.object,valid=true;while(o&&o!==group){if(!o.visible||o.userData.colliderOutline){valid=false;break}if(o.userData.id)break;o=o.parent}if(!valid)continue;const d=data.find(v=>v.id===o?.userData.id);if(!d||!bridgePiece(d))continue;chosenAsset=asset;selected=d.id;selectionAnchor=selected;selectionSet=new Set([selected]);choose('Seleccionar');applyReplacement([d],asset,replacementFit());assetCards();return}status('Suelta el asset sobre un objeto compatible')});
for(const ev of ['pointercancel','lostpointercapture'])onViewport(ev,e=>{if(gesture?.id===e.pointerId){gesture=null;clearGhost()}});
let wallHover=null;
onViewport('pointermove',e=>{
 if(mode!=='3d'||tool!=='Seleccionar'||!materialModeActive||panMode||transforming||gizmo.dragging){clearWallHover();return;}
 const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);
 let found=null;
 for(const hit of ray.intersectObjects(group.children.filter(vpAllowed),true)){
  const obj=hit.object;let owner=obj;while(owner&&owner!==group&&!owner.userData.id)owner=owner.parent;
  if(!owner?.userData.id||data.find(d=>d.id===owner.userData.id)?.type!=='Pared')continue;
  const side=hit.face?.materialIndex===4?'front':hit.face?.materialIndex===5?'back':null;
  if(side&&Array.isArray(obj.material))found={obj,side};break;
 }
 if(wallHover?.obj===found?.obj&&wallHover?.side===found?.side)return;
 if(wallHover){const {obj,side,original,clone}=wallHover;obj.material[side==='front'?4:5]=original;clone.dispose();wallHover=null}
 if(found){const index=found.side==='front'?4:5,original=found.obj.material[index],clone=original.clone();if(clone.emissive){clone.emissive.set(0x35d6c5);clone.emissiveIntensity=.75}else if(clone.color)clone.color.offsetHSL(0,.15,.22);found.obj.material[index]=clone;wallHover={...found,original,clone}}
});
onViewport('pointerdown',e=>{if((mode==='3d'&&touchNav!=='edit')||panMode||spacePan||panDrag||transforming||gizmo.dragging||gesture||e.button!==0||(mode==='3d'&&fingers.size>1))return;const a=ground(e);if(!a&&tool!=='Seleccionar')return;gesture={id:e.pointerId,a:tool==='Pared'&&$('chain').checked&&chainEnd?chainEnd.clone():a,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
onViewport('pointermove',e=>{if(gesture?.id!==e.pointerId||tool==='Seleccionar')return;const b=ground(e);if(!b)return;const d=draft(gesture.a,b);clearGhost();ghost=new T.Mesh(curved(d)?shell(T,d):d.blockShape?blockGeometry(T,d):box(d.w,d.h,d.depth),new T.MeshBasicMaterial({color:0x55ccff,transparent:true,opacity:.45,depthWrite:false}));ghost.position.set(d.x,d.y,d.z);ghost.rotation.y=d.rot*Math.PI/180;scene.add(ghost);status(d.w.toFixed(2)+' × '+d.depth.toFixed(2)+' m')});
onViewport('pointerup',e=>{if(gesture?.id!==e.pointerId)return;const a=gesture.a,clickDistance=Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y);gesture=null;clearGhost();const b=ground(e);if(modulePlacing){if(b&&clickDistance<=8)modulePlaceAt(b.x,b.z);return}if(tool==='Seleccionar'){if(clickDistance>8||transforming||gizmo.dragging)return;if(materialModeActive){const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);let hit=null,wallFace=null;for(const intersection of ray.intersectObjects(group.children.filter(vpAllowed),true)){let o=intersection.object,valid=true;while(o&&o!==group){if(!o.visible||o.userData.colliderOutline){valid=false;break}if(o.userData.id)break;o=o.parent}if(valid&&o?.userData.id&&data.find(d=>d.id===o.userData.id)?.type==='Pared'){hit=o;const mi=intersection.face?.materialIndex;wallFace=mi===4?'front':mi===5?'back':null;break}}if(!hit||!wallFace){status('Selecciona una de las dos caras de una pared');return}const wall=data.find(d=>d.id===hit.userData.id);wallMaterialPicker(value=>{checkpoint();wall.wallMaterials={...(wall.wallMaterials||{}),[wallFace]:value};build();status('Material aplicado a '+(wallFace==='front'?'cara A (+Z)':'cara B (−Z)'))});return}let hit=null,wallFace=null;for(const intersection of ray.intersectObjects(group.children.filter(vpAllowed),true)){let o=intersection.object,valid=true;while(o&&o!==group){if(!o.visible||o.userData.colliderOutline){valid=false;break}if(o.userData.id)break;o=o.parent}if(valid&&o?.userData.id){hit=o;if(o.userData.type==='Pared'||data.find(d=>d.id===o.userData.id)?.type==='Pared'){const mi=intersection.face?.materialIndex;wallFace=mi===4?'front':mi===5?'back':null}break}}if(hit&&wallFace){const wall=data.find(d=>d.id===hit.userData.id);selectHit(wall.id,e);wallMaterialPicker(value=>{checkpoint();wall.wallMaterials={...(wall.wallMaterials||{}),[wallFace]:value};build();status('Material aplicado a '+(wallFace==='front'?'cara A (+Z)':'cara B (−Z)'))});return}if(window.heTimeline?.isRecording()){if(hit?.userData.id===window.heRecordTarget)attachGizmo();return}selectHit(hit?.userData.id||null,e);return}if(!b)return;if(tool==='GLB'){if(!placementSession.active){status('Selecciona un modelo GLB');return}const result=placementSession.tap({x:b.x,z:b.z,level:activeLevel,scene:activeSceneId,rows:data,base:levels.find(l=>l.id===activeLevel)?.height||0,surfaceY:Number.isFinite(b.surfaceY)?b.surfaceY:undefined});if(result)commitPlacedAsset(result);else status('Posición reservada · esperando al modelo');return}const d=draft(a,b);if(connection(d)&&d.rise<=0){status('Selecciona una planta superior');return}if(['Puerta','Ventana'].includes(tool)){let best=null;for(const w of data.filter(v=>v.type==='Pared'&&(v.level||'base')===activeLevel)){const a=w.rot*Math.PI/180,dx=b.x-w.x,dz=b.z-w.z,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);if(Math.abs(u)<=w.w/2&&Math.abs(v)<.8&&(!best||Math.abs(v)<best.dist))best={w,u,dist:Math.abs(v)}}if(!best){status('Coloca el vano sobre una pared');return}const w=best.w;d.y=w.y-w.h/2+(tool==='Puerta'?d.h/2:1.5);if(tool==='Ventana')d.windowGlass=true;try{Object.assign(d,placeOpening(d,w,data,best.u))}catch(e){status(e.message);return}}if(tool==='GLB'){d.visualScale=1;}checkpoint();data.push(d);if(tool==='Pared'&&$('chain').checked){const a=d.rot*Math.PI/180;chainEnd=new T.Vector3(d.x+d.w/2*Math.cos(a),0,d.z-d.w/2*Math.sin(a))}selected=d.id;build();status('Elemento creado')});
function cancel(e){if(gesture?.id===e.pointerId){gesture=null;clearGhost()}}onViewport('pointercancel',cancel);onViewport('lostpointercapture',cancel);
function touchMetrics(){const [a,b]=[...fingers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}}
let multi3D=false,navTouchPrev=null;
function touchCenter(){const p=[...fingers.values()];return {x:p.reduce((s,v)=>s+v.x,0)/p.length,y:p.reduce((s,v)=>s+v.y,0)/p.length,d:p.length===2?Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)):1,n:p.length}}
function updateTouchCamera(n,p){if(!p||n.n!==p.n)return;const dx=n.x-p.x,dy=n.y-p.y,offset=perspective.position.clone().sub(orbit.target);if(n.n>=3){const spherical=new T.Spherical().setFromVector3(offset);spherical.theta-=dx*2*Math.PI/Math.max(1,host.clientHeight);spherical.phi=T.MathUtils.clamp(spherical.phi-dy*2*Math.PI/Math.max(1,host.clientHeight),.015,Math.PI-.015);perspective.position.copy(orbit.target).add(new T.Vector3().setFromSpherical(spherical));perspective.lookAt(orbit.target)}else if(n.n===2){const scale=2*offset.length()*Math.tan(perspective.fov*Math.PI/360)/Math.max(1,host.clientHeight),right=new T.Vector3(1,0,0).applyQuaternion(perspective.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(perspective.quaternion),delta=right.multiplyScalar(-dx*scale).addScaledVector(up,dy*scale);orbit.target.add(delta);offset.setLength(T.MathUtils.clamp(offset.length()*p.d/n.d,.15,2000));perspective.position.copy(orbit.target).add(offset);perspective.lookAt(orbit.target)}}
onViewport('pointerdown',e=>{if(e.pointerType!=='touch')return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size>1)finishBrush();if(mode==='3d'){if(fingers.size>=2||multi3D){multi3D=true;gesture=null;clearGhost();gizmo.enabled=false;orbit.enabled=false;navTouchPrev=touchCenter();try{canvas.setPointerCapture(e.pointerId)}catch{}e.preventDefault();e.stopImmediatePropagation()}return}if(fingers.size===2){gesture=null;clearGhost();pinch=touchMetrics();gizmo.enabled=false;e.stopImmediatePropagation()}else if($('penOnly').checked)e.stopImmediatePropagation()},true);
onViewport('pointermove',e=>{if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(mode==='3d'){if(multi3D){const n=touchCenter();updateTouchCamera(n,navTouchPrev);navTouchPrev=n;e.preventDefault();e.stopImmediatePropagation()}return}if(pinch&&fingers.size===2){const n=touchMetrics(),scale=16/(host.clientHeight*zoom);top.position.x-=(n.x-pinch.x)*scale;top.position.z-=(n.y-pinch.y)*scale;zoom=T.MathUtils.clamp(zoom*n.d/pinch.d,.015,32);top.zoom=zoom;top.updateProjectionMatrix();pinch=n;e.stopImmediatePropagation()}},true);
for(const ev of ['pointerup','pointercancel','lostpointercapture'])onViewport(ev,e=>{if(!fingers.has(e.pointerId))return;fingers.delete(e.pointerId);if(multi3D){navTouchPrev=fingers.size?touchCenter():null;if(!fingers.size){multi3D=false;orbit.enabled=mode==='3d'&&!transforming;gizmo.enabled=touchNav==='edit'&&!panMode;orbit.update()}return}if(pinch){e.stopImmediatePropagation();if(!fingers.size){pinch=null;gizmo.enabled=true}}},true);
onViewport('wheel',e=>{if(mode!=='plan')return;e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.015,32);top.zoom=zoom;top.updateProjectionMatrix()},{passive:false});
$('duplicate').onclick=()=>designDuplicate(false);$('cloneLinked').onclick=()=>designDuplicate(true);
$('resetChain').onclick=()=>{chainEnd=null;status('Nuevo tramo')};
function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);top.left=-8*w/h;top.right=8*w/h;top.updateProjectionMatrix();perspective.aspect=w/h;perspective.updateProjectionMatrix()}new ResizeObserver(resize).observe(host);
function view(m){if(surfaceActive)stopSurface();if(typeof stopFly==='function'&&typeof flyLook!=='undefined')stopFly();if($('brushPanel')?.dataset.ready)finishBrush();mode=m;panToggle(false);if(mode==='plan'&&touchNav!=='edit')setTouchNav('edit');camera=m==='plan'?top:perspective;orbit.enabled=m==='3d';attachGizmo();build();if(m==='3d'&&data.some(d=>d.type==='Entorno')&&$('fitView').onclick)$('fitView').click();$('plan').classList.toggle('active',m==='plan');$('persp').classList.toggle('active',m==='3d')} $('plan').onclick=()=>view('plan');$('persp').onclick=()=>view('3d');view('plan');
$('undo').onclick=()=>{if(history.length){const snap=history.pop(),s=JSON.parse(snap.meta);data=snap.rows.map(row=>JSON.parse(row));window.dispatchEvent(new Event('he-change'));levels=s.levels;activeLevel=s.activeLevel;if(JSON.stringify(s.player)!==JSON.stringify(post.player??null)){localPost.player=post.player=s.player??undefined;storePost()}refreshLevels();selected=null;build()}};$('del').onclick=()=>{const ids=new Set(selectionIds());if(!ids.size)return;checkpoint();unlinkDeletedWindows(data,ids);data=data.filter(d=>!ids.has(d.id)&&!ids.has(d.wallId));for(const d of data)if(d.parentId&&!data.some(p=>p.id===d.parentId))delete d.parentId;selected=null;build()};$('clear').onclick=()=>{if(confirm('¿Vaciar escena?')){checkpoint();data=[];selected=null;build()}};
window.heSaveProject=()=>save();function save(){
 for(const d of data){
  if(!compound(d)||!visualSource(d))continue;
  const g=meshes.get(d.id)?.children.find(n=>n.userData.proxySource);
  if(g)try{proxyBoxes(T,d,g,visualSource(d))}catch(err){console.warn('Collider',d.name,err)}
 }
 const keys=['horror-level','horror-levels','horror-draft-post','horror-world','horror-active-scene'],before=keys.map(k=>localStorage.getItem(k));try{localStorage.setItem('horror-level',JSON.stringify(data));localStorage.setItem('horror-levels',JSON.stringify(levels));localStorage.setItem('horror-draft-post',JSON.stringify(post));if(!activeSceneId&&data.length){if(!adoptDraft())throw Error('Guardado cancelado')}else persistActiveScene();status('Escena guardada en este navegador');return true}catch(e){try{for(let i=0;i<keys.length;i++){if(localStorage.getItem(keys[i])===before[i])continue;if(before[i]===null)localStorage.removeItem(keys[i]);else localStorage.setItem(keys[i],before[i])}}catch(rollback){console.error('No se pudo restaurar la copia local',rollback)}status('No se guardó la escena: '+e.message+' · Exporta el proyecto JSON');return false}}$('save').onclick=save;
$('export').onclick=async()=>{try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(await portable({version:3,objects:data,levels,post}),null,2)],{type:'application/json'}));a.download='level.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}catch(e){status(e.message)}};
$('load').onclick=()=>$('file').click();$('file').onchange=async()=>{try{const v=await portable(JSON.parse(await $('file').files[0].text()),true);if(!Array.isArray(v.objects)||v.objects.some(d=>!defs[d.type]||!['x','y','z','w','h','depth','rot','color'].every(k=>Number.isFinite(d[k]))))throw Error();checkpoint();data=v.objects;loadPost(v.post);levels=v.levels||[{id:'base',name:'Planta baja',height:0}];activeLevel=levels[0].id;refreshLevels();selected=null;build()}catch{status('JSON no válido')}};
async function openGame(url){if(leavingEditor)return;leavingEditor=true;status('Liberando GPU del editor…');renderer.setAnimationLoop(null);shutdownShelf();await settleGPU(renderer,500);editorFX?.dispose?.();editorFX=null;releaseRenderer(renderer);location.href=url}window.addEventListener('pageshow',e=>{if(e.persisted&&leavingEditor)location.reload()});
$('play').onclick=async()=>{const b=$('play');b.disabled=true;try{status('Preparando prueba…');await testDraft({objects:data,post,levels,id:activeSceneId||'draft'});await openGame('./play-016.html?v=6649&mode=draft&temporary=2')}catch(e){assetError('No se puede guardar la prueba en IndexedDB: '+e.message)}finally{b.disabled=false}};
function refreshLevels(){$('level').replaceChildren();for(const l of levels){const o=document.createElement('option');o.value=l.id;o.textContent=l.name+' · '+l.height+' m';$('level').append(o)}$('level').value=activeLevel;const h=levels.find(l=>l.id===activeLevel)?.height||0;$('targetLevel').replaceChildren();for(const l of levels.filter(l=>l.height>h)){const o=document.createElement('option');o.value=l.id;o.textContent=l.name;$('targetLevel').append(o)}top.position.y=h+30;plane.constant=-h;scene.children.find(o=>o.type==='GridHelper').position.y=h}
$('level').onchange=()=>{activeLevel=$('level').value;selected=null;chainEnd=null;refreshLevels();build()};$('addLevel').onclick=()=>{const name=prompt('Nombre de la planta','Planta '+levels.length);if(!name)return;const raw=prompt('Cota en metros',String(Math.max(...levels.map(l=>l.height))+3));if(raw===null||!Number.isFinite(Number(raw)))return;checkpoint();activeLevel=uid();levels.push({id:activeLevel,name,height:Number(raw)});selected=null;chainEnd=null;refreshLevels();build()};
try{const m=localWorld().scenes[localStorage.getItem('horror-active-scene')];data=structuredClone(m?.objects??JSON.parse(localStorage.getItem('horror-level')||'[]'));levels=structuredClone(m?.levels??JSON.parse(localStorage.getItem('horror-levels')||'null')??levels);activeLevel=levels[0].id}catch{}
$('generate').onclick=()=>{if(data.length&&!confirm('¿Sustituir el edificio completo? Puedes deshacer.'))return;const num=(id,min,max)=>Math.max(min,Math.min(max,Math.round(Number($(id).value)||min)));const themeChoice=$('generatorTheme').value;const o={theme:themeChoice==='none'?null:themeChoice==='auto'?undefined:[...builtinThemes,...customThemes].find(t=>t.id===themeChoice),model:$('model').value,lightDensity:num('lightDensity',0,100),variation:Math.max(0,Math.min(100,Number($('variation').value)||0)),floors:num('floors',1,4),rooms:num('roomCount',2,20),length:num('corridor',2,10),branches:num('branches',0,4),corners:$('corners').checked,stairs:num('stairs',1,2),doors:num('doors',1,2),items:num('items',0,100),objects:[...$('itemTypes').selectedOptions].map(v=>v.value)};checkpoint();const result=generateBuilding(o,uid,defs);data=result.data;levels=result.levels;activeLevel=levels[0].id;selected=null;chainEnd=null;refreshLevels();choose('Seleccionar');build();status('Edificio generado · '+(o.theme?.name||(o.theme===null?'Sin tema':o.model))+' · Pulsa Guardar para jugar')};
const shadeButtons=[...document.querySelectorAll('#viewportShade button')];
let viewportStyle=$('lighting').checked?'full':'texture';
const shadeWire=new T.MeshBasicMaterial({color:0x9bdcd6,wireframe:true,side:T.DoubleSide,fog:false});
const shadeClay=new T.MeshMatcapMaterial({color:0xc2c8ce,side:T.DoubleSide,fog:false});
const shadeStack=[];
window.addEventListener('he-map-error',()=>status('Falta una textura local. Vuelve a cargar el mapa en Material.'));
const reliefMaterials=new Map(),savedSun=new T.Vector3();
const reliefUsed=new Set();
function reliefMaterial(source){
 if(Array.isArray(source))return source.map(reliefMaterial);
 if(!source?.normalMap)return reliefPlain;
 if(!reliefMaterials.has(source)){
  const mat=new T.MeshStandardMaterial({color:0xaaaaaa,roughness:.65,side:source.side,normalMap:source.normalMap});
  reliefMaterials.set(source,mat)
 }
 reliefUsed.add(source);
 const mat=reliefMaterials.get(source);
 mat.normalScale.copy(source.normalScale);
 return mat
}
const reliefPlain=new T.MeshStandardMaterial({color:0xaaaaaa,roughness:.65,side:T.DoubleSide});
function clearRelief(){
 for(const mat of reliefMaterials.values())mat.dispose();
 reliefMaterials.clear();reliefUsed.clear()
}
function shadeUI(){vpNotice();
 for(const button of shadeButtons)button.setAttribute('aria-pressed',String(button.dataset.shade===viewportStyle));
}
function chooseStyle(style){
 if(viewportStyle==='relief')clearRelief();
 if(style==='relief'){
  if(blockView){blockView=false;$('blockView').value=[...$('blockView').options].find(o=>o.value!=='block').value;build()}
  status('Relieve · compara −1, 0 y +1. Pulsa Texturas para volver al color.')
 }
 viewportStyle=style;
 $('lighting').checked=style==='full';
 shadeUI();
 if(mode!=='3d'){view('3d');return}
 outdoorLighting(scene,data,$('lighting').checked);
 workLight.visible=sun.visible=style!=='full';
}
for(const button of shadeButtons)button.onclick=()=>{chooseStyle(button.dataset.shade);button.blur()};
$('lighting').onchange=()=>{
 const full=$('lighting').checked;
 if(mode==='3d')chooseStyle(full?'full':'texture');
 else{viewportStyle=full?'full':'texture';shadeUI();build()}
};
shadeUI();
const terrainClayHidden=new T.MeshBasicMaterial({visible:false});
function drawViewport(){
 if(mode!=='3d'||viewportStyle==='full'||viewportStyle==='texture'){renderer.render(scene,camera);return}
 const replacement=viewportStyle==='wire'?shadeWire:shadeClay;
 const oldShadows=renderer.shadowMap.enabled;
 const relief=viewportStyle==='relief',ambient=workLight.intensity,power=sun.intensity;
 savedSun.copy(sun.position);
 try{
  if(relief){
   reliefUsed.clear();const angle=performance.now()*.00085;
   sun.position.set(Math.cos(angle),Math.sin(angle),.38).applyQuaternion(camera.quaternion);
   sun.intensity=4;workLight.intensity=.35
  }
  renderer.shadowMap.enabled=false;
  group.traverseVisible(o=>{
   if(o.userData.terrainPaint){shadeStack.push(o,o.material);o.material=terrainClayHidden;return}
   if(!o.isMesh||o.material?.visible===false||o.material?.opacity===0||o.material?.isMeshBasicMaterial&&!o.material.map)return;
   shadeStack.push(o,o.material);
   o.material=relief?reliefMaterial(o.material):replacement;
  });
  renderer.render(scene,camera);
 }finally{
  if(relief){for(const [src,mat] of reliefMaterials)if(!reliefUsed.has(src)){mat.dispose();reliefMaterials.delete(src)}sun.position.copy(savedSun);sun.intensity=power;workLight.intensity=ambient}
  renderer.shadowMap.enabled=oldShadows;
  while(shadeStack.length){const original=shadeStack.pop();shadeStack.pop().material=original}
 }
}for(const m of catalog.models||[]){const o=document.createElement('option');o.value=m.path;o.textContent=m.name;$('modelAsset').append(o)}$('modelAsset').onchange=()=>{const path=$('modelAsset').value;if(path)void placeCustom(libraryModels.find(m=>m.path===path)||{path,name:path})};refreshLevels();choose(tool);build();resize();status(startupSafe?'Modo seguro: modelos, sombras y efectos desactivados':modelMigrationWarning||'Editor listo');const perfOutdoor=outdoorPerformance(T);const air=atmosphere(T,scene);let editorFX=null,fxFailed=startupSafe;let editorQuality=resolveProfile(localWorld().postGlobal?.gameGraphicsProfiles);const vpControls=[...document.querySelectorAll('#vpPanel [data-vp]')],vpPrefs={},vp={};
let vpFast=false;
try{const saved=JSON.parse(localStorage.getItem('he.viewport.1')||'{}');for(const el of vpControls)if(typeof saved?.[el.dataset.vp]==='boolean')vpPrefs[el.dataset.vp]=saved[el.dataset.vp]}catch{}
function vpNotice(){
 const lit=$('lighting').checked;
 $('vpEffects').disabled=!lit;
 $('vpHint').textContent=lit?'GI y reflejos se pueden probar aquí. Los demás efectos dependen de la escena.':'Texturas usa luz de trabajo y sombras de 512 px. Activa iluminación completa para ver las luces y efectos de la escena.';
}
function vpSync(){
 for(const el of vpControls){
  const k=el.dataset.vp,def=k==='GI'?!!post.gi:k==='SSR'?!!post.ssr:true;
  el.checked=vp[k]=vpFast&&['Particles','Shadows','GI','SSR','Fog','Dust','Post'].includes(k)?false:vpPrefs[k]??def;
 }
 $('vpFast').textContent=vpFast?'Volver a mi vista':'Vista ligera';
 $('vpFast').setAttribute('aria-pressed',String(vpFast));
 vpNotice();
 editorFX?.setEnabled(vp.GI);editorFX?.setReflections(vp.SSR);editorFX?.setPost(previewQualityPost(post));
}
function vpSave(){try{localStorage.setItem('he.viewport.1',JSON.stringify(vpPrefs))}catch{}vpSync()}
for(const el of vpControls)el.onchange=()=>{
 if(vpFast&&!['Grid','Trees','Scatter','Zones','Markers'].includes(el.dataset.vp))vpFast=false;
 vpPrefs[el.dataset.vp]=el.checked;vpSave()
};
$('vpFast').onclick=()=>{vpFast=!vpFast;vpSync()};
$('vpReset').onclick=()=>{for(const k of Object.keys(vpPrefs))delete vpPrefs[k];vpFast=false;vpSave()};
function vpCategory(d){
 if(d.outdoorKind==='tree')return 'Trees';
 if(d.scatterSource||d.outdoorKind==='scatter')return 'Scatter';
 if(d.type==='Portal'||d.type==='Trigger')return 'Zones';
 if(d.type==='Sonido'||d.type==='NavPoint')return 'Markers';
}
function vpAllowed(o){if(soloIds)return soloIds.has(o.userData.id);return !o.userData.vpClass||vp[o.userData.vpClass]!==false}
function vpPost(v){
 const p={...v,gi:vp.GI,ssr:vp.SSR,fog:v.fog&&vp.Fog,dust:v.dust&&vp.Dust};
 if(!vp.Post)Object.assign(p,{vignette:false,grading:false,grain:false,bloom:false,dirt:false,auto:false,exposure:1,toneMapping:'aces'});
 return p
}
const vpHidden=[];
const workDirection=new T.Vector3(4,8,5).normalize().multiplyScalar(44);
let lastWorkShadow=-Infinity;
sun.shadow.mapSize.set(512,512);
sun.shadow.autoUpdate=false;
sun.shadow.normalBias=.035;
sun.shadow.bias=-.00045;
Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:96});
sun.shadow.camera.updateProjectionMatrix();
function textureLighting(now){
 // Keep the light list stable as assets arrive. Markers stay selectable.
 for(const {l} of animatedLights)if(l.visible){vpHidden.push(l);l.visible=false}
 for(const l of scene.children)if(l.userData.particleLight&&l.visible){vpHidden.push(l);l.visible=false}
 sun.castShadow=renderer.shadowMap.enabled&&!gpuReduced;
 if(!sun.castShadow){lastWorkShadow=-Infinity;return}
 // Move the shadow camera in whole metres, retaining the previous map between refreshes.
 const p=orbit.target,t=sun.target.position;
 if(now-lastWorkShadow>=160||t.distanceToSquared(p)>16||transforming){
  t.set(Math.round(p.x),Math.round(p.y),Math.round(p.z));
  sun.target.updateMatrixWorld(true);
  sun.position.copy(t).add(workDirection);
  sun.shadow.needsUpdate=true;
  lastWorkShadow=now;
 }
}
function restoreWorkLight(){
 sun.castShadow=false;lastWorkShadow=-Infinity;
 sun.position.set(4,8,5);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld(true);
}
// Editor-only selection cage. Projection stays outside the scene, raycasts and shadow passes.
const selectionHUD=document.createElementNS('http://www.w3.org/2000/svg','svg');
selectionHUD.style.cssText='position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:2';
selectionHUD.setAttribute('aria-hidden','true');
selectionHUD.innerHTML='<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path stroke="#091b21" stroke-opacity=".85" stroke-width="3"/><path stroke="#64ffe5" stroke-width="1.4"/></g>';
host.append(selectionHUD);
const selectionBounds=new WeakMap(),cagePoints=Array.from({length:8},()=>new T.Vector3());
const cageMatrix=new T.Matrix4(),clipPoint=new T.Vector3(),screenPoint=new T.Vector3();
let cagePath='';
function localSelectionBounds(root,d){
 const model=root.children.find(c=>c.userData.proxySource);
 const previous=selectionBounds.get(root);
 if(previous&&previous.model===model)return previous.box;
 const box=new T.Box3();
 if(model){
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert(),temp=new T.Box3(),relative=new T.Matrix4();
  model.traverseVisible(o=>{
   if(!o.isMesh||!o.geometry||/^(COLLIDER_|TRIGGER_|SOCKET_)/i.test(o.name))return;
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   if(o.geometry.boundingBox)box.union(temp.copy(o.geometry.boundingBox).applyMatrix4(relative.multiplyMatrices(inverse,o.matrixWorld)))
  })
 }
 if(box.isEmpty())box.setFromCenterAndSize(new T.Vector3(),new T.Vector3(d.w||.25,d.h||.25,d.depth||.25));
 box.expandByScalar(.012);
 selectionBounds.set(root,{box,model,d});
 return box
}
function drawSelectionHUD(){
 let path='';
 if(selected&&!edgeEdit&&!colliderEditId&&tool==='Seleccionar'&&!modulePlacing&&$('landBrush').value==='none'){
  camera.updateMatrixWorld();
  const width=host.clientWidth,height=host.clientHeight;
  const ids=selectionAnchor===selected&&selectionSet.size?selectionSet:[selected];
  const near=-camera.near;
  function xy(p){
   const q=screenPoint.copy(p).applyMatrix4(camera.projectionMatrix);
   return ((q.x+1)*width*.5).toFixed(1)+' '+((1-q.y)*height*.5).toFixed(1)
  }
  for(const id of ids){
   const root=meshes.get(id);
   if(!root?.visible||!vpAllowed(root))continue;
   const d=selectionBounds.get(root)?.d||data.find(x=>x.id===id);
   if(!d)continue;
   const {min,max}=localSelectionBounds(root,d);
   root.updateWorldMatrix(true,false);cageMatrix.multiplyMatrices(camera.matrixWorldInverse,root.matrixWorld);
   for(let i=0;i<8;i++)cagePoints[i].set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z).applyMatrix4(cageMatrix);
   for(let i=0;i<8;i++)for(const bit of [1,2,4]){
    if(i&bit)continue;
    let a=cagePoints[i],b=cagePoints[i|bit];
    if(a.z>near&&b.z>near||a.z< -camera.far&&b.z< -camera.far)continue;
    if(a.z>near||b.z>near){
     clipPoint.copy(a).lerp(b,(near-a.z)/(b.z-a.z));
     if(a.z>near)a=clipPoint;else b=clipPoint
    }
    path+='M'+xy(a)+'L'+xy(b)
   }
  }
 }
 if(path===cagePath)return;
 cagePath=path;
 for(const stroke of selectionHUD.firstChild.children)stroke.setAttribute('d',path)
}

function vpDraw(dt){
 drawSelectionHUD();
 edgeController?.update();
 flushTerrainPaint(false);
 updateSkyBody(scene,camera);
 if(!gpuReduced){const outside=data.some(d=>d.type==='Entorno');if(mode==='3d')perfOutdoor.tick(camera,meshes,performance.now(),outside,true);}
 const shadows=renderer.shadowMap.enabled;
 try{
  if(!vp.Shadows)renderer.shadowMap.enabled=false;
  if(mode==='3d'&&viewportStyle==='texture')textureLighting(performance.now());else if(lastWorkShadow!==-Infinity||sun.castShadow||sun.target.position.lengthSq())restoreWorkLight();
  if(!vp.Grid&&vpGrid.visible){vpHidden.push(vpGrid);vpGrid.visible=false}
  if(soloIds||!vp.Trees||!vp.Scatter||!vp.Zones||!vp.Markers)for(const o of group.children)if(!vpAllowed(o)){
   if(o.visible){vpHidden.push(o);o.visible=false}
   const helper=o.userData.navSkeletonHelper;if(helper?.visible){vpHidden.push(helper);helper.visible=false}
  }
  // The paint mode and selection mode now use the same high-resolution PBR
  // objects and renderer path. Only the mask textures change during painting.
  const surfaceMode=['paint','unpaint','rough'].includes($('landBrush').value);
  if(surfaceMode){
   if(mode==='3d'&&vpGrid.visible){vpHidden.push(vpGrid);vpGrid.visible=false}
   for(const root of meshes.values())prepareTerrainPaint(root,renderer);
  }
  if(gpuReduced){particlePreview?.hide?.();drawViewport()}
  else{
   if(vp.Particles&&!soloIds)particlePreview?.tick(camera,dt,mode==='3d');else particlePreview?.hide?.();
   renderEditor(vpPost(post));
  }
 }finally{
  renderer.shadowMap.enabled=shadows;
  while(vpHidden.length)vpHidden.pop().visible=true
 }
}
function previewQualityPost(v){return applyProfile(vpPost(v),editorQuality)}const postFields={giDenoise:'postGIDenoise',giTemporal:'postGITemporal',giDenoiseRadius:'postGIDenoiseRadius',giDenoiseStrength:'postGIDenoiseStrength',lampShadowMode:'postLampMode',lampShadowSoftness:'postLampSoftness',softShadows:'postSoftShadows',shadowSoftness:'postShadowSoftness',...{"vignette":"postVignette","vignetteStrength":"postVignetteStrength","vignetteRadius":"postVignetteRadius","vignetteSoftness":"postVignetteSoftness","grading":"postGrading","gradeTint":"postGradeTint","gradeSaturation":"postGradeSaturation","gradeContrast":"postGradeContrast","gradeStrength":"postGradeStrength","grain":"postGrain","grainStrength":"postGrainStrength","grainSize":"postGrainSize"},bloom:'postBloom',dirt:'postDirt',auto:'postAuto',strength:'postStrength',threshold:'postThreshold',bloomKnee:'postBloomKnee',bloomRadius:'postBloomRadius',exposure:'postExposure',toneMapping:'postToneMapping',dirtStrength:'postDirtStrength',fog:'postFog',fogMode:'postFogMode',volumeQuality:'postVolumeQuality',volumeShadows:'postVolumeShadows',volumeView:'postVolumeView',volumeExtinction:'postVolumeExtinction',volumeAmbient:'postVolumeAmbient',volumeStrength:'postVolumeStrength',volumeSky:'postVolumeSky',volumeAnisotropy:'postVolumeAnisotropy',volumeLayer:'postVolumeLayer',fogBase:'postFogBase',fogHeight:'postFogHeight',fogFade:'postFogFade',fogDistance:'postFogDistance',fogDensity:'postFogDensity',fogColor:'postFogColor',dust:'postDust',dustCount:'postDustCount',dustSize:'postDustSize',dustOpacity:'postDustOpacity'};const postDefaults={giDenoise:false,giTemporal:false,giDenoiseRadius:2,giDenoiseStrength:1,...extraPost,fog:false,fogMode:'',volumeQuality:'low',volumeShadows:true,volumeView:'normal',volumeExtinction:.15,volumeAmbient:.12,volumeStrength:1,volumeSky:1,volumeAnisotropy:.35,volumeLayer:false,fogBase:0,fogHeight:2.5,fogFade:1,fogDistance:100,fogDensity:.055,fogColor:'#45484b',dust:false,dustCount:180,dustSize:.025,dustOpacity:.3,bloom:false,dirt:false,auto:false,strength:.35,threshold:1,bloomKnee:.3,bloomRadius:.45,exposure:1,toneMapping:'aces',dirtStrength:.3,gi:false,ssr:false};let post={...postDefaults};try{const id=localStorage.getItem('horror-active-scene');const saved=localWorld().scenes[id]?.post;post={...postDefaults,...(saved??JSON.parse(localStorage.getItem('horror-draft-post')||localStorage.getItem('horror-post')||'{}'))}}catch{}post=effective(post,localWorld().postGlobal);setSoftness(post);let localPost={...post};function loadPost(v){editorQuality=resolveProfile(localWorld().postGlobal?.gameGraphicsProfiles);localPost={...postDefaults,...v};post=effective(localPost,localWorld().postGlobal);setSoftness(post);for(const key of Object.keys(groups)){const el=$('global_'+key);if(el)el.checked=!!localWorld().postGlobal?.[key]}for(const [k,id] of Object.entries(postFields)){const el=$(id);if(el.type==='checkbox')el.checked=!!post[k];else el.value=post[k]}$('editorGI').checked=!!post.gi;$('editorSSR').checked=!!post.ssr;vpSync()}function storePost(){setSoftness(post);try{const w=localWorld();w.postGlobal??={};for(const key of Object.keys(groups)){if(w.postGlobal[key])w.postGlobal[key]=capture(post,key);else Object.assign(localPost,capture(post,key))}if(activeSceneId&&w.scenes[activeSceneId]&&!window.heRestoringProject)Object.assign(w.scenes[activeSceneId],{objects:data,levels,post});saveWorld(w);localStorage.setItem('horror-draft-post',JSON.stringify(post))}catch(e){status('No se pudo guardar ambiente')}}for(const [k,id] of Object.entries(postFields)){const el=$(id);if(post[k]!==undefined){if(el.type==='checkbox')el.checked=post[k];else el.value=post[k]}el.onchange=()=>{post[k]=el.type==='checkbox'?el.checked:el.type==='color'||el.tagName==='SELECT'?el.value:k==='fogBase'?Number(el.value)||0:Math.max(0,Number(el.value)||0);storePost();editorFX?.setPost(previewQualityPost(post));el.blur()}}function renderEditor(post){if(previewId)audition.update(camera,meshes,mode==='plan');air.tick(camera,performance.now()/1000,post,mode==='3d'&&$('lighting').checked);if(!vpFast&&mode==='3d'&&$('lighting').checked&&((editorQuality.settings?.antialias&&editorQuality.settings.antialias!=='off')||(post.fog&&post.fogMode==='volume')||vp.GI||vp.SSR||post.vignette||post.grading||post.grain||post.bloom||post.dirt||post.auto||post.exposure!==1||post.toneMapping!=='aces')&&!fxFailed){try{if(!editorFX){editorFX=createGI(renderer,scene,perspective);editorFX.setEnabled(vp.GI);editorFX.setReflections(vp.SSR);setEffectQuality(editorFX,previewQualityPost(post));editorFX.setPost(previewQualityPost(post))}editorFX.render();return}catch(e){if(isGPUFault(e))throw e;console.warn(e);editorFX?.dispose?.();editorFX=null;fxFailed=true;status('GI/SSR no disponibles; render directo')}}drawViewport()}for(const id of ['editorGI','editorSSR'])$(id).onchange=()=>{post.gi=$('editorGI').checked;post.ssr=$('editorSSR').checked;storePost();delete vpPrefs[id==='editorGI'?'GI':'SSR'];vpSave();$(id).blur()};for(const key of Object.keys(groups)){$('global_'+key).onchange=()=>{const w=localWorld();w.postGlobal??={};if($('global_'+key).checked)w.postGlobal[key]=capture(post,key);else delete w.postGlobal[key];saveWorld(w);loadPost(localPost);storePost()}}loadPost(post);const navKeys=new Set(),navCodes=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight']);let navLast=performance.now();
function editingText(){return !!document.activeElement?.closest('input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select,[contenteditable="true"]')}
window.addEventListener('keydown',e=>{if(mode!=='3d'||editingText()||e.ctrlKey||e.metaKey||e.altKey||!navCodes.has(e.code))return;e.preventDefault();navKeys.add(e.code)});
window.addEventListener('keyup',e=>navKeys.delete(e.code));window.addEventListener('blur',()=>navKeys.clear());document.addEventListener('visibilitychange',()=>navKeys.clear());document.addEventListener('focusin',()=>{if(editingText())navKeys.clear()});
const navForward=new T.Vector3(),navRight=new T.Vector3(),navDelta=new T.Vector3();
const profileParams=new URLSearchParams(location.search);let profiler=profileParams.get('profiler')==='1'||profileParams.get('gpuProfile')==='1'?createProfiler(renderer,'Editor',()=>meshes,()=>scene,()=>data):{begin(){},mark(){},end(){}};let gpuRetryPending=false,gpuReduced=startupSafe,gpuAwaitFrame=false,gpuStopped=false;
let gate=null,lastRestart=-Infinity;
function watchDevice(current){
 const device=current.backend?.device;
 gate=frameGate(current,error=>{if(current===renderer)recoverGPU(error)},touchGPU);
 device?.lost?.then(info=>{
  if(current===renderer&&!leavingEditor&&!gpuRetryPending)recoverGPU(new Error('GPU device lost: '+(info?.message||info?.reason||'desconocido')));
 }).catch(console.warn);
}
function recoverGPU(error){
 if(!isGPUFault(error))return false;
 if(leavingEditor||gpuRetryPending||gpuStopped)return true;
 const previous=renderer,previousFX=editorFX;
 console.error('WebGPU Studio',error);
 try{sessionStorage.setItem('he-editor-gpu',JSON.stringify({error:String(error),stack:String(error?.stack||'').slice(0,2000),selected,time:Date.now()}))}catch{}
 gate?.close();gpuRetryPending=true;shutdownShelf();
 if(performance.now()-lastRestart<30000){
  gpuStopped=true;gpuRetryPending=false;previous.setAnimationLoop(null);
  assetError('GPU: '+String(error?.message||error)+' · Segundo fallo. Guarda o exporta antes de recargar.');return true;
 }
 lastRestart=performance.now();gpuReduced=true;fxFailed=true;editorFX=null;
 status('Reiniciando WebGPU en modo ligero…');
 void (async()=>{
  try{
   await previous.setAnimationLoop(null);
   await settleGPU(previous,400);
   if(leavingEditor)return;
   disposeGPUResources([previousFX]);releaseRenderer(previous);
   // A canvas already bound to WebGPU cannot switch to a WebGL2 context.
   const fresh=await createRenderer(.5,{safe:true,retry:false,forceWebGL:forceEditorWebGL});
   if(leavingEditor){releaseRenderer(fresh);return}
   await configureModelRenderer(fresh);swapViewport(fresh.domElement);renderer=fresh;profiler={begin(){},mark(){},end(){}};setupRenderer(fresh);fresh.shadowMap.enabled=false;
   scene.fog=null;scene.fogNode=null;particlePreview?.hide?.();resize();
   flushTerrainPaint();for(const root of meshes.values())refreshTerrainPaint(root);
   fresh.render(scene,camera);await waitGPUReady(fresh,5000);
   if(leavingEditor)return;
   watchDevice(fresh);navLast=performance.now();gpuAwaitFrame=true;gpuRetryPending=false;
   await fresh.setAnimationLoop(editorFrame);
  }catch(e){
   gpuStopped=true;gpuRetryPending=false;
   console.error('Reinicio WebGPU',e);
   assetError('GPU: '+String(e?.message||e)+' · No se pudo reiniciar. Puedes guardar o exportar antes de recargar.');
  }
 })();
 return true;
}
window.heRecoverGPU=recoverGPU;
const editorBudget=monitor($('profileMode').closest('section'),true);
function editorFrame(){if(textureConversionBusy||leavingEditor||gpuRetryPending||gpuStopped||document.hidden||!gate?.ready())return;const now=performance.now();profiler.begin(now);const dt=Math.min(.05,(now-navLast)/1000);navLast=now;padTick(now);tickAnimations(group,dt);clothEditor?.tick(dt);profiler.mark('Animaciones e input');if(mode!=='3d'||editingText())navKeys.clear();else if(!transforming&&navKeys.size){perspective.getWorldDirection(navForward);if(!flyLook)navForward.y=0;if(navForward.lengthSq()<1e-8)navForward.set(0,0,-1);navForward.normalize();navRight.crossVectors(navForward,perspective.up).normalize();navDelta.set(0,0,0).addScaledVector(navForward,Number(navKeys.has('KeyW'))-Number(navKeys.has('KeyS'))).addScaledVector(navRight,Number(navKeys.has('KeyD'))-Number(navKeys.has('KeyA')));navDelta.y=Number(navKeys.has('KeyE'))-Number(navKeys.has('KeyQ'));if(navDelta.lengthSq()>0){navDelta.normalize().multiplyScalar(dt*(navKeys.has('ShiftLeft')||navKeys.has('ShiftRight')?15:5));perspective.position.add(navDelta);orbit.target.add(navDelta)}}if(orbit.enabled)orbit.update();if(mode!=='3d'||viewportStyle!=='texture')for(const {d,l} of animatedLights)animateLight(T,l,d,now/1000);profiler.mark('Cámara y luces');try{vpDraw(dt);gate.submitted();profiler.mark('Envío render CPU');profiler.end();editorBudget(now,renderer,meshes,data,editorQuality.id);if(gpuAwaitFrame){gpuAwaitFrame=false;recovery.style.display='none';status('GPU: render recuperado en modo ligero (modelos visibles; sin efectos ni sombras).')}}catch(e){if(!recoverGPU(e)){renderer.setAnimationLoop(null);console.error('Render del editor',e);assetError((isGPUFault(e)?'GPU: ':'Editor: ')+String(e?.message||e)+' · Render detenido. Intenta modo seguro o guarda y recarga.')}}}watchDevice(renderer);renderer.setAnimationLoop(editorFrame);
let shared=null;async function refreshLibrary(){shared=await library();const el=$('published');el.replaceChildren();for(const [id,v] of Object.entries(shared.scenes)){const o=document.createElement('option');o.value=id;o.textContent=v.name+(id===shared.initial?' (inicial)':'');el.append(o)}}async function action(fn){try{await fn()}catch(e){status(e.message)}}$('refreshPublished').onclick=()=>action(refreshLibrary);$('openPublished').onclick=()=>action(async()=>{await refreshLibraryIfNeeded();const v=shared.scenes[$('published').value];if(!v)return;if(data.length&&!confirm('¿Abrir nivel publicado y sustituir el borrador actual?'))return;checkpoint();const imported=await portable(v,true);data=imported.objects;levels=structuredClone(v.levels);loadPost(imported.post);activeLevel=levels[0].id;selected=null;chainEnd=null;refreshLevels();build();save()});async function refreshLibraryIfNeeded(){if(!shared)await refreshLibrary()}$('publishLevel').onclick=()=>action(async()=>{if(!data.length)throw Error('Escena vacía');const name=prompt('Nombre del nivel publicado');if(!name)return;const id=name.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(!id)throw Error('Nombre no válido');await refreshLibraryIfNeeded();if(shared.scenes[id]&&!confirm('¿Actualizar nivel existente?'))return;if(await publish(id,await portable({name,version:3,objects:data,levels,post}),$('makeInitial').checked))status('Publicado en GitHub. Espera al despliegue y pulsa Actualizar biblioteca')});$('setInitial').onclick=()=>action(async()=>{if(await publish($('published').value,null,true))status('Nivel inicial actualizado; pendiente de despliegue')});$('playPublished').onclick=()=>{if($('published').value)void openGame('./play-016.html?v=6649&level='+encodeURIComponent($('published').value))};action(refreshLibrary);

const customModels=[];try{customModels.push(...JSON.parse(localStorage.getItem('horror-custom-models')||'[]'))}catch{}
const libraryModels=registerAssets([...(catalog.models||[]),...customModels]);let chosenAsset=null;
function designRoots(){const ids=new Set(selectionIds());return data.filter(d=>ids.has(d.id)&&blockEligible(d)&&!d.wallId&&!ids.has(d.parentId))}
function designMove(d,x,y,z){const before={...d};Object.assign(d,{x,y,z});moveChildren(data,d,before)}
function designAlign(axis,distribute){const ds=designRoots();if(ds.length<(distribute?3:2)){status('Selecciona '+(distribute?3:2)+' objetos compatibles');return}const sorted=ds.slice().sort((a,b)=>a[axis]-b[axis]),lo=sorted[0][axis],hi=sorted.at(-1)[axis],ref=ds.find(d=>d.id===selected)||ds[0];checkpoint();sorted.forEach((d,i)=>{const pos={x:d.x,y:d.y,z:d.z};pos[axis]=distribute?lo+(hi-lo)*i/(sorted.length-1):ref[axis];designMove(d,pos.x,pos.y,pos.z)});finishModelChange(distribute?'Objetos distribuidos':'Objetos alineados')}
function supportRoots(){
 const sel=new Set(selectionIds());
 return data.filter(d=>sel.has(d.id)&&!d.wallId&&!d.terrain&&!d.structure?.locked&&!sel.has(d.parentId)&&
  (blockEligible(d)||['Silla','Cama','Armario','Imagen','Personaje','Enfermera'].includes(d.type)))
}
function supportHit(raycaster,excluded,maxY=Infinity){
 const candidates=group.children.filter(r=>vpAllowed(r)&&r.visible&&!excluded.has(r.userData.id));
 const ignore=['Trigger','Portal','Luz','Sonido','NavPoint','Partículas','Inicio','Personaje','Enfermera'];
 for(const hit of raycaster.intersectObjects(candidates,true)){
  let o=hit.object;if(!o.isMesh||!hit.face||o.userData.colliderOutline||hit.point.y>maxY)continue;
  while(o&&o.visible&&!o.userData.id)o=o.parent;
  if(!o?.visible)continue;
  const d=data.find(v=>v.id===o.userData.id);
  if(d&&!ignore.includes(d.type)&&!excluded.has(d.id))return hit
 }
}
function applySupport(d,pose){
 const before={...d};
 Object.assign(d,{x:pose.position.x,y:pose.position.y,z:pose.position.z});
 if(freeRotation(d))saveEntityRotation(T,d,pose.q);
 moveChildren(data,d,before)
}
function designDrop(){
 if(transforming||window.heRecordTarget)return;
 stopSurface();
 const ds=supportRoots(),excluded=new Set(multiMembers().map(d=>d.id)),ray=new T.Raycaster(),moves=[];
 group.updateMatrixWorld(true);
 for(const d of ds){
  const root=meshes.get(d.id),corners=contactCorners(T,root,d),q=entityQuaternion(T,d);
  ray.set(new T.Vector3(d.x,d.y+.002,d.z),new T.Vector3(0,-1,0));
  const hit=supportHit(ray,excluded,d.y+.002);
  const target=hit?.point||new T.Vector3(d.x,levels.find(l=>l.id===(d.level||'base'))?.height||0,d.z);
  const n=hit?faceNormal(T,hit,ray.ray):new T.Vector3(0,1,0);
  if(n.y<.03)continue;
  const pose=contactPose(T,target,n,q,corners,toolSettings.normal&&freeRotation(d));
  const height=pose.position.clone().sub(target).dot(n)/n.y;
  pose.position.set(d.x,target.y+height,d.z);moves.push([d,pose]);
 }
 if(!moves.length)return status('Selecciona un objeto móvil para apoyarlo.');
 checkpoint();for(const [d,pose] of moves)applySupport(d,pose);
 finishModelChange('Objetos apoyados: '+moves.length)
}
function stopSurface(){
 const p=surfaceDrag;surfaceDrag=null;surfaceActive=false;
 if(p){
  p.root.position.copy(p.start);p.root.quaternion.copy(p.rotation);p.root.updateMatrixWorld(true);
  if(canvas.hasPointerCapture(p.pointer))canvas.releasePointerCapture(p.pointer);
 }
}
function surfaceToggle(){
 if(surfaceActive){stopSurface();attachGizmo();status('Movimiento con gizmo');return}
 if(transforming||selectionIds().length!==1||!supportRoots().length||window.heRecordTarget)return;
 surfaceActive=true;attachGizmo();status('Arrastra sobre la superficie de destino · Suelta para colocar · Esc cancela')
}
function supportSample(e){
 const p=surfaceDrag;if(!p)return;
 const rect=canvas.getBoundingClientRect();
 const r=new T.Raycaster();
 r.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
 const hit=supportHit(r,p.excluded);
 if(!hit){p.pose=null;status('No hay superficie visible en este punto');return}
 const normal=faceNormal(T,hit,r.ray);
 p.pose=contactPose(T,hit.point,normal,p.rotation,p.corners,toolSettings.normal&&freeRotation(p.d),toolSettings.translate?toolSettings.translateStep:0);
 p.root.position.copy(p.pose.position);p.root.quaternion.copy(p.pose.q);p.root.updateMatrixWorld(true);
 status('Sobre cara · '+p.pose.position.toArray().map(n=>n.toFixed(2)).join(' / ')+' m')
}
function bindSurface(){
 onViewport('pointerdown',e=>{
  if(!surfaceActive||e.button!==0||spacePan||panMode||touchNav!=='edit')return;
  e.preventDefault();e.stopImmediatePropagation();
  if(surfaceDrag||!e.isPrimary||e.pointerType==='touch'&&$('penOnly').checked)return;
  const d=supportRoots()[0],root=d&&meshes.get(d.id);if(!root)return;
  group.updateMatrixWorld(true);
  surfaceDrag={pointer:e.pointerId,d,root,start:root.position.clone(),rotation:root.quaternion.clone(),corners:contactCorners(T,root,d),excluded:new Set(multiMembers().map(o=>o.id))};
  canvas.setPointerCapture(e.pointerId);supportSample(e)
 },true);
 onViewport('pointermove',e=>{
  if(!surfaceDrag||surfaceDrag.pointer!==e.pointerId)return;
  e.preventDefault();e.stopImmediatePropagation();supportSample(e)
 },true);
 onViewport('pointerup',e=>{
  const p=surfaceDrag;if(!p||e.pointerId!==p.pointer)return;
  e.preventDefault();e.stopImmediatePropagation();supportSample(e);
  stopSurface();
  if(!p.pose||!data.includes(p.d)||selected!==p.d.id){attachGizmo();status('Colocación cancelada');return}
  checkpoint();applySupport(p.d,p.pose);finishModelChange('Objeto colocado sobre la superficie')
 },true);
 function cancel(){if(surfaceActive){stopSurface();attachGizmo();status('Colocación cancelada')}}
 for(const name of ['pointercancel','lostpointercapture'])onViewport(name,e=>{if(surfaceDrag?.pointer===e.pointerId)cancel()},true);
 window.addEventListener('blur',cancel);
 window.addEventListener('keydown',e=>{if(surfaceActive&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel()}},true);
}
function designDuplicate(linked=false){const ds=multiMembers().filter(d=>!d.wallId);if(!ds.length)return;if(linked&&!ds.every(cloneEligible))return status('La selección incluye elementos no compatibles con clones vinculados');checkpoint();const ids=new Map(ds.map(d=>[d.id,uid()])),step=Number($('gridSize').value)||.5;const names=new Set(data.map(d=>d.name));const copies=ds.map(d=>{const q=JSON.parse(JSON.stringify(d));q.id=ids.get(d.id);delete q.duplicateFamily;if(linked){d.cloneGroup??=uid();delete d.duplicateFamily;q.cloneGroup=d.cloneGroup}else delete q.cloneGroup;const base=(d.name||d.type).replace(/(?:\s+copia(?:\s+\d+)?|\.\d{3,})+$/i,'');let n=1;do{q.name=base+'.'+String(n++).padStart(3,'0')}while(names.has(q.name));names.add(q.name);q.x+=step;q.z+=step;if(ids.has(q.parentId))q.parentId=ids.get(q.parentId);for(const rule of q.logic||[])for(const a of [...(rule.yes||[]),...(rule.no||[])])if(ids.has(a.target))a.target=ids.get(a.target);return q});data.push(...copies);selectionSet=new Set(copies.map(d=>d.id));selected=selectionAnchor=copies.at(-1).id;scaleScope=linked?'family':'single';finishModelChange((linked?'Clones vinculados: ':'Duplicados independientes: ')+copies.length)}
function clearReplacementPreview(){replacementToken++;if(replacementPreview){replacementPreview.root.visible=true;scene.remove(replacementPreview.model);releaseAssetTree(replacementPreview.model);replacementPreview.model.traverse(o=>o.userData.animationController?.stop());replacementPreview=null}}
function replacementFit(){return $('replacementFit').value}
function applyReplacement(ds,asset,fit){if(!ds.length||!asset)return;clearReplacementPreview();checkpoint();for(const d of ds){if(d.terrain)d.visual={src:asset.path,assetId:asset.id};else if(setVisual(d,asset.path,asset.id)){d.visual.fit=bridgePiece(d)?fit:'stretch';d.visual.rotation=asset.rotation||[0,0,0];d.visualScale=1;syncCloneData(d,['visual','src','visualScale'])}}finishModelChange('Visuales sustituidos; entidades y colliders conservados')}
async function previewReplacement(){clearReplacementPreview();const d=data.find(v=>v.id===selected),asset=chosenAsset,root=d&&meshes.get(d.id);if(!d||!root||!asset||!bridgePiece(d)){status('Selecciona una pieza y un modelo');return}const token=replacementToken;try{const model=await fittedAsset({...d,src:asset.path,visual:{src:asset.path,assetId:asset.id,fit:replacementFit(),rotation:asset.rotation||[0,0,0]},visualScale:1});if(token!==replacementToken||meshes.get(d.id)!==root||selected!==d.id){releaseAssetTree(model);return}const holder=new T.Group();holder.position.copy(root.position);holder.rotation.copy(root.rotation);holder.add(model);scene.add(holder);root.visible=false;replacementPreview={root,model:holder};status('Previsualización temporal: confirma con Sustituir selección o cancela')}catch(err){status('Error de previsualización: '+err.message)}}
function moduleRefresh(){const el=$('designModule'),old=el.value;el.replaceChildren();for(const p of readModules())el.add(new Option(p.name+' · '+(p.entities?.length||1)+' entidades',p.id));if([...el.options].some(o=>o.value===old))el.value=old}
function moduleSelection(){const ids=new Set(selectionIds());let changed=true;while(changed){changed=false;for(const d of data)if((ids.has(d.parentId)||ids.has(d.wallId))&&!ids.has(d.id)){ids.add(d.id);changed=true}}return data.filter(d=>ids.has(d.id)&&!['Inicio','Entorno'].includes(d.type)&&!d.terrain)}
function modulePlaceAt(x,z){const p=readModules().find(p=>p.id===$('designModule').value);if(!p)return;const src=p.entities?.length?p.entities:[p.entity],root=src[0],base=levels.find(l=>l.id===activeLevel)?.height||0,low=Math.min(...src.map(d=>d.y-d.h/2));const copies=instantiatePrefab(p,{x,y:base+root.y-low,z,level:activeLevel});const groups=new Map();for(const d of copies)for(const k of ['cloneGroup','duplicateFamily'])if(d[k]){const old=k+':'+d[k];if(!groups.has(old))groups.set(old,uid());d[k]=groups.get(old)}const a=Number($('designModuleAngle').value)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);for(const d of copies){const dx=d.x-x,dz=d.z-z;d.x=x+cs*dx+sn*dz;d.z=z-sn*dx+cs*dz;d.rot=(d.rot||0)+a*180/Math.PI}checkpoint();data.push(...copies);selected=selectionAnchor=copies[0].id;selectionSet=new Set(copies.map(d=>d.id));finishModelChange('Módulo colocado: '+p.name)}
const levelDesign=document.createElement('details');levelDesign.open=true;levelDesign.innerHTML='<summary>Diseño de niveles · Blockout</summary><label>Vista <select id="blockView"><option value="assets">Assets</option><option value="block">Blockout</option></select></label><label>Primitiva <select id="blockShape"><option value="box">Caja</option><option value="cylinder">Cilindro</option><option value="sphere">Esfera</option><option value="cone">Cono</option><option value="capsule">Cápsula</option></select></label><button id="blockCreate">Dibujar primitiva</button><button id="blockApply">Cambiar primitiva de selección</button><button id="blockRestore">Restaurar primitiva (quitar asset)</button><p>El asset se elige en la biblioteca. Sustituir selección conserva ID, lógica y collider.</p>';
$('assetReplace').parentElement.prepend(levelDesign);
$('blockView').onchange=()=>{blockView=$('blockView').value==='block';build()};
$('blockShape').onchange=()=>{blockShape=$('blockShape').value};
$('blockCreate').onclick=()=>choose('Caja');
const spatial=document.createElement('div');spatial.innerHTML='<hr><b>Edición espacial</b><label><input id="designSnap" type="checkbox"> Activar los tres tipos de snap</label><label><input id="designLocal" type="checkbox"> Ejes locales</label><label><input id="designSurface" type="checkbox"> Dibujar sobre superficie (3D)</label><button id="designDrop">Apoyar en superficie inferior</button><label>Eje <select id="designAxis"><option>x</option><option>y</option><option>z</option></select></label><button id="designAlign">Alinear centros</button><button id="designDistribute">Distribuir centros</button><button id="designDuplicate">Duplicar independiente</button><button id="designClone">Clonar vinculado</button>';levelDesign.append(spatial);const replacementUI=document.createElement('div');replacementUI.innerHTML='<hr><b>Encaje visual del asset</b><label>Modo <select id="replacementFit"><option value="bridge">Origen de Blender · 1:1</option><option value="stretch">Ajustar al volumen</option><option value="contain" selected>Proporcional dentro del bloque</option><option value="original">Tamaño original (solo visual)</option></select></label><button id="replacementPreview">Previsualizar selección</button><button id="replacementCancel">Cancelar previsualización</button><p>En PC, arrastra un asset de la biblioteca sobre un bloque. En táctil, selecciona el bloque y usa Sustituir selección.</p>';levelDesign.append(replacementUI);const modular=document.createElement('div');modular.innerHTML='<hr><b>Construcción modular</b><label>Módulo <select id="designModule"></select></label><button id="moduleRefresh">Actualizar biblioteca</button><button id="moduleCapture">Guardar selección como módulo</button><label>Rotación <select id="designModuleAngle"><option>0</option><option>90</option><option>180</option><option>270</option></select></label><button id="modulePlace">Colocar módulo en escena</button><button id="moduleStop">Cancelar colocación</button><button id="modulePublish">Publicar propiedades del objeto vinculado</button><button id="moduleSync">Actualizar instancias del módulo</button>';levelDesign.append(modular);moduleRefresh();$('moduleRefresh').onclick=moduleRefresh;$('moduleCapture').onclick=()=>{try{const ds=moduleSelection();if(!ds.length)return status('Selecciona objetos');if(new Set(ds.map(d=>d.level||'base')).size>1)return status('Selecciona un módulo de una sola planta');const name=prompt('Nombre del módulo',ds[0].name);if(!name?.trim())return;const p=storeModule(ds,name.trim());moduleRefresh();customRefresh();$('designModule').value=p.id;status('Módulo guardado: '+ds.length+' entidades')}catch(err){status(err.message)}};$('modulePlace').onclick=()=>{if(!$('designModule').value)return;choose('Seleccionar');modulePlacing=true;syncMode();status('Toca la escena para colocar el módulo; Esc cancela')};$('moduleStop').onclick=()=>{exitMode();status('Colocación cancelada')};$('modulePublish').onclick=()=>{const d=data.find(v=>v.id===selected);try{if(!d?.prefabLink)return status('Selecciona una instancia vinculada');if(!confirm('Publicar propiedades compartidas en la plantilla?'))return;publishPrefabProperties(d);status('Plantilla actualizada')}catch(err){status(err.message)}};$('moduleSync').onclick=()=>{try{const id=$('designModule').value;if(!id)return;checkpoint();const n=syncPrefabProperties(data,id);finishModelChange(n+' entidades sincronizadas')}catch(err){status(err.message)}};$('replacementPreview').onclick=previewReplacement;$('replacementCancel').onclick=()=>{clearReplacementPreview();status('Previsualización cancelada')};$('replacementFit').onchange=()=>{if(replacementPreview)previewReplacement()};
function settingsChanged(){
 designSnap=toolSettings.translate;designLocal=toolSettings.local;
 $('designLocal').checked=designLocal;
 const total=['translate','rotate','scale'].filter(k=>toolSettings[k]).length;
 $('designSnap').checked=total===3;$('designSnap').indeterminate=total>0&&total<3;
 try{localStorage.setItem('he-transform-options-v1',JSON.stringify(toolSettings))}catch{}
 attachGizmo()
}
try{
 const stored=JSON.parse(localStorage.getItem('he-transform-options-v1')||'{}');
 for(const k of Object.keys(toolSettings))if(typeof stored[k]===typeof toolSettings[k]&&(!k.endsWith('Step')||stored[k]>0))toolSettings[k]=stored[k]
}catch{}
refreshTransformBar=transformBar({armCopy:()=>{copyArmed=!copyArmed;syncMode()},bar:document.querySelector('.studioTools'),primary:$('move').parentElement,settings:toolSettings,changed:settingsChanged,drop:designDrop,place:surfaceToggle});
settingsChanged();
$('designSnap').onchange=()=>{
 const enabled=$('designSnap').checked;
 toolSettings.translate=toolSettings.rotate=toolSettings.scale=enabled;
 toolSettings.translateStep=Number($('gridSize').value)||.5;
 toolSettings.rotateStep=Number($('angle').value)||15;settingsChanged()
};
$('gridSize').addEventListener('change',()=>{toolSettings.translateStep=Number($('gridSize').value)||.5;settingsChanged()});
$('angle').addEventListener('change',()=>{if(Number($('angle').value)){toolSettings.rotateStep=Number($('angle').value);settingsChanged()}});
$('designLocal').onchange=()=>{toolSettings.local=$('designLocal').checked;settingsChanged()};$('designSurface').onchange=()=>designSurface=$('designSurface').checked;$('designDrop').onclick=designDrop;$('designAlign').onclick=()=>designAlign($('designAxis').value,false);$('designDistribute').onclick=()=>designAlign($('designAxis').value,true);$('designDuplicate').onclick=()=>designDuplicate(false);$('designClone').onclick=()=>designDuplicate(true);
window.addEventListener('keydown',ev=>{if((ev.shiftKey||ev.altKey)&&!ev.ctrlKey&&!ev.metaKey&&ev.code==='KeyD'&&!editingText()&&!transforming&&!ev.repeat){ev.preventDefault();designDuplicate(ev.altKey&&!ev.shiftKey)}});

$('blockApply').onclick=()=>{const ds=data.filter(d=>selectionIds().includes(d.id)&&blockEligible(d));if(!ds.length)return;checkpoint();for(const d of ds){d.blockShape=blockShape;syncCloneData(d,['blockShape'])}finishModelChange('Primitivas actualizadas')};
$('blockRestore').onclick=()=>{const ds=data.filter(d=>selectionIds().includes(d.id)&&blockEligible(d));if(!ds.length)return;checkpoint();for(const d of ds){d.blockShape??='box';resetVisual(d);syncCloneData(d,['blockShape','visual','src'])}finishModelChange('Primitivas restauradas')};

function assetCards(){const el=$('assetCards');shelfUI.clear(el);const q=$('assetSearch').value.toLowerCase();for(const m of libraryModels){if(!m.name.toLowerCase().includes(q))continue;const b=document.createElement('button');b.textContent=m.name+(/^[a-f0-9]{64}$/.test(versionOf(m.path))?' · '+versionOf(m.path).slice(0,8):'')+' · '+data.filter(d=>d.visual?.assetId===m.id||(!d.visual?.assetId&&visualSource(d)===m.path)).length+' usos';b.classList.toggle('active',chosenAsset===m);b.draggable=true;b.ondragstart=ev=>{ev.dataTransfer.setData('application/x-he-asset',m.id);ev.dataTransfer.effectAllowed='copy'};b.onclick=()=>{chosenAsset=m;assetCards();$('assetSelected').textContent=m.name;void placeCustom(m);Promise.all([assetSockets(m.path),assetStats(m.path)]).then(([names,stats])=>{if(chosenAsset===m)$('assetSelected').textContent=m.name+' · '+modelCostLabel(stats)+' · '+(names.join(', ')||'Sin sockets');refreshModelMemory()}).catch(console.warn)};el.append(b);shelfUI.thumbnail(b,m)}}
function refreshModelMemory(){
 const el=$('modelMemorySummary'),list=$('modelMemoryList');if(!el||!list)return;
 const r=modelMemoryReport();el.textContent=formatMiB(r.total)+' estimados · '+formatMiB(r.active)+' en uso · '+formatMiB(r.idle)+' caché libre · objetivo '+formatMiB(r.limitBytes)+(r.active>r.limitBytes?' · Por encima del objetivo (modelos activos protegidos)':'')+' · '+r.pending+' cargas'+(r.decode?' · Imágenes: '+r.decode.active+' en proceso / '+r.decode.pending+' en cola':'');
 list.replaceChildren();for(const row of r.rows.slice(0,20)){
  const line=document.createElement('div'),name=libraryModels.find(m=>m.path===row.src)?.name||data.find(d=>visualSource(d)===row.src)?.name||'GLB';
  line.textContent=name+' · '+modelCostLabel(row)+' · '+row.instances+' instancias';line.style.overflowWrap='anywhere';list.append(line);
 }
}
if($('modelMemoryRefresh'))$('modelMemoryRefresh').onclick=refreshModelMemory;
$('modelMemory')?.addEventListener('toggle',()=>{if($('modelMemory').open)refreshModelMemory()});
setInterval(()=>{if($('modelMemory')?.open&&!document.hidden)refreshModelMemory()},2500);
function nativeDimensions(size){return {w:Math.max(.001,size.x),h:Math.max(.001,size.y),depth:Math.max(.001,size.z),visualScale:1}}
async function prepareAsset(m){const size=await assetSize(m.path);return {src:m.path,visual:{slot:'body',assetId:m.id,src:m.path,fit:'stretch'},name:m.name,...nativeDimensions(size)}}
$('assetSearch').oninput=assetCards;$('assetPlace').onclick=()=>{if(chosenAsset)void placeCustom(chosenAsset)};
$('assetReplace').onclick=()=>{const ds=data.filter(d=>selectionIds().includes(d.id)&&(visualSlot(d)||d.terrain));if(!ds.length||!chosenAsset){status('Selecciona objetos compatibles y un modelo');return}choose('Seleccionar');applyReplacement(ds,chosenAsset,replacementFit())};
async function replaceAcrossProject(d,model,stats,fit){
 const old=visualSource(d),oldId=d.visual?.assetId;
 const match=v=>!!(visualSlot(v)||v.terrain)&&((oldId&&v.visual?.assetId===oldId)||(old&&versionOf(visualSource(v))===versionOf(old))||(!old&&sameVisual(v,d)));
 const world=localWorld(),next=structuredClone(data),notes=[],missing=new Set();
 let total=0,repaired=0;
 function patch(list,name){
  if(!Array.isArray(list))return;
  if(fit)for(const v of list)if(match(v)&&!v.terrain){v.visual={...v.visual,fit:bridgePiece(v)?fit:'stretch'};v.visualScale=1}
  const result=updateGroup(list,match,model,stats.clips);
  if(result.count)notes.push(name+' × '+result.count);
  total+=result.count;repaired+=result.repaired;
  result.missing.forEach(v=>missing.add(v));
 }
 patch(next,world.scenes[activeSceneId]?.name||'Escena actual');
 for(const [id,m] of Object.entries(world.scenes))if(id!==activeSceneId)patch(m.objects,m.name);
 const modules=readModules();
 for(const p of modules){
  const list=p.entities?.length?p.entities:[p.entity];patch(list,'Prefab '+p.name);p.entity=list[0];
 }
 const presets=readPrefabs();
 for(const p of presets)if(p.values&&match({...p.values,type:p.type})){
  p.values.visual={...p.values.visual,src:model.path,assetId:model.id};
  if(p.values.src!==undefined)p.values.src=model.path;
  notes.push('Plantilla '+p.name);total++;
 }
 if(!total)return status('No se encontraron instancias');
 const warning=missing.size?'\nClips ausentes que debes reasignar: '+[...missing].slice(0,8).join(', '):'';
 if(!confirm('Actualizar todo el proyecto con '+model.name+' · '+versionOf(model.path).slice(0,8)+'?\n'+notes.join('\n')+'\nAnimaciones: '+stats.clips.length+' · Referencias reasignadas: '+repaired+warning+'\nDeshacer solo afecta a la escena activa.'))return;
 const keys=['horror-world','horror-custom-models','he-prefabs-v1','horror-prefabs-v1','horror-level','horror-levels','horror-draft-post','horror-active-scene'];
 const before=keys.map(k=>localStorage.getItem(k)),prev=data;
 const fresh=!libraryModels.some(m=>m.id===model.id);
 try{
  if(fresh)localStorage.setItem('horror-custom-models',JSON.stringify([...customModels,model]));
  localStorage.setItem('he-prefabs-v1',JSON.stringify(modules));savePrefabs(presets);
  saveWorld(world);data=next;
  if(!save())throw Error('No se pudo guardar la sustitución local');
 }catch(e){
  data=prev;
  keys.forEach((k,i)=>{if(localStorage.getItem(k)!==before[i])localStorage.removeItem(k)});
  keys.forEach((k,i)=>{if(before[i]!==null&&localStorage.getItem(k)!==before[i])localStorage.setItem(k,before[i])});
  throw e;
 }
 data=prev;checkpoint();data=next;
 if(fresh){registerAsset(model);customModels.push(model);libraryModels.push(model)}
 prefabList=presets;chosenAsset=model;clearReplacementPreview();moduleRefresh();customRefresh();assetCards();build();
 status('Actualizado localmente · '+total+' referencias · Guarda el proyecto en la nube'+warning);
}
$('assetReplaceAll').onclick=async()=>{
 const d=data.find(v=>v.id===selected),model=chosenAsset;if(!d||!visualSlot(d)||!model)return;if(!visualSource(d)&&builtIn(d))return status('Asigna antes un GLB a la pieza para actualizar sus instancias');
 const old=visualSource(d);
 try{const stats=await assetStats(model.path);if(!data.includes(d)||visualSource(d)!==old)throw Error('La selección cambió');await replaceAcrossProject(d,model,stats,replacementFit())}catch(e){status(e.message)}
};
// The binary has already committed to IndexedDB before the library metadata is written.
function addLocalModel(path,name){
 const existing=libraryModels.find(m=>m.path===path);if(existing)return existing;
 const entry={id:'local:'+path.slice('heglb:'.length),name,path};
 localStorage.setItem('horror-custom-models',JSON.stringify([...customModels,entry]));
 const m=registerAsset(entry);customModels.push(m);libraryModels.push(m);customRefresh();return m;
}
function finishModelChange(message,keepRoot=false){
 if(keepRoot){list();inspector()}else build();
 const saved=save();
 status(saved?message+' · Guardado local confirmado':message+' · NO GUARDADO: exporta el proyecto JSON antes de recargar');
 window.dispatchEvent(new Event('he-change'));
 return saved;
}

// Project palette: reuse the existing GLB store and linked module library.
const customBody=$('customBody'), customTools=$('customTools');
customBody.innerHTML=`<button id="customImport">+ Importar GLB</button><button id="customBridge">Actualizar por ID · Blender</button><button id="customCapture">+ Guardar selección</button>
<div id="customForm" hidden><label>Nombre<input id="customName" maxlength="80"></label><button id="customSave" class="primary">Guardar</button> <button id="customCancel">Cancelar</button></div>
<div id="customList"></div>`;
function placeShelfModule(p){
   moduleRefresh();$('designModule').value=p.id;
   if(!$('designModule').value)return status('Este objeto ya no está disponible');
   if(mode!=='plan')view('plan');
   $('modulePlace').click();$('toolHint').textContent=p.name+' · Toca para colocar';
   if(innerWidth<=700)document.body.classList.add('hide-panel');
}
function removeShelfAsset(item){
 const ci=customModels.indexOf(item)>=0?customModels.indexOf(item):customModels.findIndex(m=>sameShelfAsset(m,item)&&m.name===item.name);
 if(ci<0)return status('Los recursos incluidos con el motor no se eliminan');
 const asset=customModels[ci],li=libraryModels.indexOf(item)>=0?libraryModels.indexOf(item):libraryModels.findIndex(m=>sameShelfAsset(m,asset)&&m.name===asset.name);
 if(li<0)return status('El recurso no está en la biblioteca');
 const next=customModels.filter((_,i)=>i!==ci),remaining=libraryModels.filter((_,i)=>i!==li);
 try{
  const w=localWorld(),scopes=[{name:'Escena actual',value:{objects:data,post}},{name:'Prefabs y plantillas',value:[readModules(),readPrefabs()]},{name:'Ajustes globales',value:w.postGlobal}];
  for(const [id,m] of Object.entries(w.scenes||{}))if(id!==activeSceneId)scopes.push({name:m.name||id,value:m});
  const impact=shelfRemovalImpact(asset,remaining,scopes);
  if(impact.length){status('Recurso en uso: '+impact.join(', '));alert('No se puede quitar «'+asset.name+'»: está referenciado en '+impact.join(', ')+'. Sustituye sus instancias primero.');return}
  if(!confirm('¿Quitar «'+asset.name+'» de la biblioteca del proyecto? No se borrarán objetos de las escenas ni el archivo GLB almacenado.'))return;
  localStorage.setItem('horror-custom-models',JSON.stringify(next));
  customModels.splice(ci,1);libraryModels.splice(li,1);
  if(chosenAsset&&sameShelfAsset(chosenAsset,asset)){chosenAsset=null;clearReplacementPreview();if(tool==='GLB')choose('Seleccionar')}
  if(pending&&(pending.src===asset.path||pending.visual?.src===asset.path)){assetRequest++;placementSession.cancel();pending=null;clearGhost()}
  customRefresh();assetCards();window.dispatchEvent(new Event('he-change'));
  status('Recurso quitado · Guardado local · Sincroniza el proyecto para aplicar en la nube');
 }catch(e){status('No se pudo quitar el recurso · '+e.message)}
}
function describeVersion(items){
 const groups=new Map(),result=new Map();
 for(const m of items){
  if(!m.path||!m.name)continue;
  const name=m.name.trim().toLocaleLowerCase();
  if(!groups.has(name))groups.set(name,[]);
  groups.get(name).push(m)
 }
 for(const group of groups.values())if(group.length>1){
  const tags=group.map(m=>{const v=versionOf(m.path);return /^[a-f0-9]{64}$/.test(v)?v.slice(0,8):''});
  group.forEach((m,i)=>{
   const tag=tags[i]&&tags.indexOf(tags[i])===tags.lastIndexOf(tags[i])?tags[i]:'Ficha '+(i+1);
   result.set(m,{tag,details(){
    const match=d=>d.visual?.assetId&&m.id===d.visual.assetId||versionOf(visualSource(d))===versionOf(m.path);
    const rows=[m.name+' · '+tag,'Escena abierta · '+data.filter(match).length+' usos directos'];
    const saved=[];
    for(const scene of Object.values(localWorld().scenes||{})){
     const hits=(scene.objects||[]).filter(match);
     if(hits.length)saved.push(scene.name+' · '+hits.map(d=>d.name||d.id).join(', '))
    }
    rows.push('Escenas guardadas',...saved.length?saved:['Sin usos directos encontrados']);
    rows.push('No incluye referencias indirectas de prefabs, lógica ni otras bibliotecas.');
    return rows.join('\n')
   }})
  })
 }
 return result
}
const shelfUI=createShelf({T,describeVersion,models:libraryModels,custom:customModels,modules:readModules,source:visualSource,fit:fittedPreviewAsset,geometry:blockGeometry,place:placeCustom,placeModule:placeShelfModule,canRemove:item=>customModels.some(m=>sameShelfAsset(m,item)),remove:removeShelfAsset,releasePreview:releaseAssetTree,afterPreview:item=>trimModels(new Set([...data.map(visualSource),pending?.src,chosenAsset?.path].filter(Boolean)),item.path?[item.path]:(item.entities||[]).map(visualSource).filter(Boolean)),previewsEnabled:()=>!textureConversionBusy&&!assetSafe&&!gpuReduced&&!leavingEditor});shutdownShelf=()=>shelfUI.suspend();
function customRefresh(){
 document.querySelector('#inspector [data-character-models]')?.refreshCharacterModels?.();
 shelfUI.refresh();
 const list=$('customList');shelfUI.clear(list);
 const add=(name,kind,action,item)=>{
  const button=document.createElement('button'),title=document.createElement('span'),tag=document.createElement('small');
  title.textContent=name;tag.textContent=kind;button.append(title,tag);button.onclick=action;list.append(button);shelfUI.thumbnail(button,item);
 };
 for(const p of readModules()){
  const count=p.entities?.length||1;
  add(p.name,count>1?count+' piezas':'Prefab',()=>{
   placeShelfModule(p);
  },{...p,entities:p.entities?.length?p.entities:[p.entity]});
 }
 for(const m of customModels)add(m.name,'GLB',()=>placeCustom(m),m);
 if(!list.children.length)list.textContent='Importa un GLB o guarda uno o varios objetos de la escena.';
}
function commitPlacedAsset({prepared,point}){
 if(tool!=='GLB'||point.level!==activeLevel||point.scene!==activeSceneId||point.rows!==data){status('Selecciona el nivel y vuelve a colocar el modelo');return}
 try{const d=createPlacedGLB(prepared,point,uid());checkpoint();data.push(d);selected=d.id;selectionAnchor=d.id;selectionSet=new Set([d.id]);build();status(d.name+' colocado · toca para otra copia')}catch(e){assetError(e)}
}
async function placeCustom(m){
 const request=++assetRequest,token=placementSession.begin(m);pending=null;
 chosenAsset=m;choose('GLB');$('toolHint').textContent=m.name+' · Preparando modelo';
 status('Preparando '+m.name+'… · puedes tocar la escena para colocarlo');
 if(innerWidth<=700)document.body.classList.add('hide-panel');
 try{
  const prepared=await prepareAsset(m);
  if(request!==assetRequest||!placementSession.current(token)||tool!=='GLB')return;
  pending=prepared;const tap=placementSession.ready(token,prepared);
  $('toolHint').textContent=m.name+' · Toca para colocar';
  if(tap)commitPlacedAsset(tap);else status('Toca la escena para colocar '+m.name);
 }catch(e){if(request===assetRequest&&placementSession.current(token)){choose('Seleccionar');assetError(e)}}
}

$('customCapture').onclick=()=>{
 const ds=moduleSelection();
 if(!ds.length)return status('Selecciona un objeto o grupo de la escena');
 $('customForm').hidden=false;$('customName').value=ds[0].name||ds[0].type;
 $('customName').focus();$('customName').select();
};
$('customCancel').onclick=()=>$('customForm').hidden=true;
$('customSave').onclick=()=>{
 const name=$('customName').value.trim(),ds=moduleSelection();
 if(!name||!ds.length)return status('Indica un nombre y selecciona objetos');
 if(new Set(ds.map(d=>d.level||'base')).size>1)return status('Selecciona objetos de una sola planta');
 if(readModules().some(p=>p.name.toLowerCase()===name.toLowerCase()))return status('Ya existe un prefab con ese nombre');
 try{
  const p=storeModule(ds,name);moduleRefresh();$('designModule').value=p.id;
  $('customForm').hidden=true;customRefresh();status(name+' guardado en Custom · Sincroniza el proyecto para subirlo');
 }catch(e){status('No se pudo guardar: '+e.message)}
};
$('customImport').onclick=()=>$('assetImport').click();
document.querySelector('[data-tab="0"]').addEventListener('click',()=>{if(customTools.open)customRefresh()});
customTools.ontoggle=()=>{if(customTools.open)customRefresh()};
customRefresh();
$('assetImport').onchange=async()=>{const fromCustom=!customTools.closest('[data-panel]').hidden&&customTools.open;const f=$('assetImport').files[0];$('assetImport').value='';if(!f)return;try{status('Guardando GLB en IndexedDB…');const path=await storeModel(f);const stats=await assetStats(path);chosenAsset=addLocalModel(path,f.name.replace(/\.glb$/i,''));assetCards();$('assetSelected').textContent=chosenAsset.name;status('GLB guardado: '+modelCostLabel(stats));window.dispatchEvent(new Event('he-change'));customRefresh();if(fromCustom)await placeCustom(chosenAsset)}catch(e){status('No se pudo importar el GLB: '+e.message)}};
let textureConversionController=null;
if($('assetKTX2'))$('assetKTX2').onclick=async()=>{
 if(textureConversionBusy)return;
 const source=chosenAsset;if(!source){status('Selecciona un GLB en la biblioteca de modelos');return}
 const progress=$('assetKTX2Status'),button=$('assetKTX2'),cancel=$('assetKTX2Cancel');
 const controller=new AbortController();textureConversionController=controller;textureConversionBusy=true;button.disabled=true;cancel.hidden=false;
 const update=message=>{progress.textContent=message;status(message)};
 try{
  update('Leyendo GLB original…');
  const original=await readModelBinary(source.path);controller.signal.throwIfAborted();
  const {convertTexturesToKTX2}=await import('./ktx2-converter.js?v=6562');
  const maxSize=Number($('assetKTX2Size').value);
  const result=await convertTexturesToKTX2(original,{maxSize,signal:controller.signal,onProgress:p=>update('KTX2 · mapa '+(p.index+1)+'/'+p.total+' · '+p.name+' (puede tardar varios minutos)')});
  controller.signal.throwIfAborted();update('Validando copia KTX2…');
  const path=await storeModel(result.blob);const stats=await assetStats(path);controller.signal.throwIfAborted();
  chosenAsset=addLocalModel(path,source.name+' · KTX2 '+(maxSize/1024)+'K');$('assetSelected').textContent=chosenAsset.name+' · '+modelCostLabel(stats);
  window.dispatchEvent(new Event('he-change'));
  update('Copia creada · '+result.maps.length+' mapas KTX2'+(result.skip.length?' · '+result.skip.length+' sin cambios':'')+' · '+formatMiB(result.blob.size)+' GLB · '+formatMiB(stats.bytes)+' memoria estimada. '+(stats.compressedTextures?'':'KTX2 no disponible en este renderizador; usando mapas de respaldo. ')+'Original conservado. Usa Sustituir en todo el proyecto si quieres actualizar las instancias.');
 }catch(e){update(e?.name==='AbortError'?'Conversión cancelada · Original conservado':'No se pudo crear KTX2: '+e.message+' · Original conservado')}
 finally{textureConversionController=null;textureConversionBusy=false;button.disabled=false;cancel.hidden=true;assetCards();customRefresh();refreshModelMemory()}
};
if($('assetKTX2Cancel'))$('assetKTX2Cancel').onclick=()=>textureConversionController?.abort();
$('assetSend').onclick=()=>sendBridge(false);
async function sendBridge(baseOnly){
 const d=data.find(v=>v.id===selected),src=!baseOnly&&d&&visualSource(d);
 if(!d||selectionIds().length!==1||(!src&&!bridgePiece(d)))return status('Selecciona una sola pieza compatible');
 try{
  status('Preparando GLB…');
  const sceneId=activeSceneId;
  const raw=src?await readModelBinary(src):await (await import('./bridge-kit.js?v=6636')).exportReference(d,data);
  const blob=await labelGLB(raw,d,sceneId,!src);
  const header=new DataView(await blob.slice(0,12).arrayBuffer());
  if(header.byteLength<12||header.getUint32(0,true)!==0x46546c67)throw Error('GLB no válido');
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=(d.name||d.type).replace(/[^a-zA-Z0-9_-]/g,'_')+'_'+String(d.id).slice(0,8)+'.glb';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  status(src?'GLB original descargado':'Referencia local en metros · conserva el origen en Blender')
 }catch(e){status('Error de exportación: '+e.message)}
};
const bridgeInput=document.createElement('input');bridgeInput.type='file';bridgeInput.accept='.glb';bridgeInput.hidden=true;document.body.append(bridgeInput);
let bridgeTarget=null;
function beginBridge(project){
 const d=data.find(v=>v.id===selected);
 if(!d||selectionIds().length!==1||!visualSlot(d)||(!visualSource(d)&&!bridgePiece(d)))return status('Selecciona una sola pieza compatible');
 if(project&&!visualSource(d))return status('Primero asigna un GLB');
 bridgeTarget={d,old:visualSource(d),project};bridgeInput.value='';bridgeInput.click()
}
function autoBridge(){
 bridgeTarget={auto:true,scene:activeSceneId};bridgeInput.value='';bridgeInput.click()
}
$('customBridge').onclick=autoBridge;
$('bridgeAuto').onclick=autoBridge;
$('assetUpdate').onclick=()=>beginBridge(false);
bridgeInput.onchange=async()=>{
 const f=bridgeInput.files[0],request=bridgeTarget;let {d,old,project,auto}=request;bridgeInput.value='';if(!f)return;
 try{
  status('Analizando GLB…');
  const link=await readLink(f);
  if(auto){
   if(request.scene!==activeSceneId)throw Error('La escena ha cambiado');
   d=linkedTarget(link,activeSceneId,data);
   if(!visualSlot(d))throw Error('Esta entidad no admite sustitución');
   old=visualSource(d)
  }else if(link&&(link.id!==String(d.id)||link.type!==d.type||link.scene&&link.scene!==String(activeSceneId||''))){
   throw Error('El vínculo no corresponde a la selección. Usa Actualizar por ID o importa como modelo de biblioteca')
  }
  const path=await storeModel(f),stats=await assetStats(path);
  if(!data.includes(d)||(!auto&&selected!==d.id)||visualSource(d)!==old||(auto&&request.scene!==activeSceneId))throw Error('La selección o el modelo han cambiado');
  const name=f.name.replace(/\.glb$/i,'');
  const existing=libraryModels.find(m=>versionOf(m.path)===versionOf(path));
  if(project)return await replaceAcrossProject(d,existing||{id:'local:'+versionOf(path),name,path},stats);
  const peers=d.cloneGroup?linkedPeers(d):[];
  if(peers.length&&!confirm('Se actualizarán también '+peers.length+' clones vinculados. ¿Continuar?'))return;
  const model=existing||addLocalModel(path,name);
  if(auto){choose('Seleccionar');selected=selectionAnchor=d.id;selectionSet=new Set([d.id])}
  clearReplacementPreview();checkpoint();
  setVisual(d,model.path,model.id);
  if(!old||link?.base===true){d.visual.fit='bridge';d.visual.rotation=[0,0,0];d.visualScale=1}
  syncCloneData(d,['visual','src','visualScale']);
  const result=updateGroup(data,o=>o===d||peers.includes(o),model,stats.clips);
  chosenAsset=model;assetCards();$('assetSelected').textContent=model.name;
  if(blockView){blockView=false;$('blockView').value=[...$('blockView').options].find(o=>o.value!=='block')?.value}
  finishModelChange('GLB aplicado · '+(d.name||d.type)+' · '+result.count+' pieza(s)'+(result.missing.length?' · Revisa clips: '+result.missing.join(', '):''))
 }catch(e){status('Error al actualizar: '+e.message)}
};
assetCards();
function previewWindowRun(plan,source){
 const old=data.filter(d=>d.id===source.id||d.windowSource===source.id);
 const walls=new Set([...old,...plan.created].map(d=>d.wallId));
 const release=[],ghost=new T.Group();
 function clear(){
  scene.remove(ghost);
  ghost.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.userData.windowGlass)o.material.dispose()});
  for(const fn of release)fn?.();
 }
 try{
  for(const wallId of walls)release.push(previewOpeningWall(wallId,plan.next));
  for(const d of old){
   const root=meshes.get(d.id);if(!root)continue;
   const visible=root.visible;root.visible=false;release.push(()=>root.visible=visible);
  }
  for(const d of plan.created){
   const root=new T.Group();root.position.set(d.x,d.y,d.z);root.rotation.y=(d.rot||0)*Math.PI/180;
   ghost.add(root);windowAssembly(T,root,d,material(d),{allowAsset:false});
  }
  scene.add(ghost);return clear;
 }catch(e){clear();throw e}
}
function windowRunPanel(el,d){
 const rows=data;
 const focus=id=>{selected=selectionAnchor=id;selectionSet=new Set([id]);choose('Seleccionar');build()};
 windowInspector(el,d,rows,{uid,focus,preview:previewWindowRun,current:()=>data===rows&&data.includes(d)&&selected===d.id,
  release:id=>{checkpoint();releaseArray(data,id);finishModelChange('Ventanas independientes')},
  apply:(plan,id)=>{
   checkpoint();data=plan.next;
   selected=selectionAnchor=id;selectionSet=new Set([id]);choose('Seleccionar');
   finishModelChange('Array aplicado · '+plan.created.length+' ventanas');
  }
 });
}
function previewOpeningWall(wallId,rows){
 const wall=rows.find(d=>d.id===wallId),root=meshes.get(wallId);if(!wall||!root||blockView)return;
 const originals=root.children.filter(o=>o.isMesh&&!o.userData.colliderOutline),mat=originals[0]?.material;if(!mat)return;
 const visibility=originals.map(o=>o.visible),preview=new T.Group();
 for(const p of wallParts(wall,rows)){const m=new T.Mesh(wallBox(wall,p),mat);m.position.set(p.x,p.y,0);m.castShadow=true;m.receiveShadow=true;preview.add(m)}
 archMasonry(T,preview,wall,rows,mat);addTrim(T,preview,wall,rows,material);
 originals.forEach(o=>o.visible=false);root.add(preview);
 return ()=>{root.remove(preview);preview.traverse(o=>o.geometry?.dispose());originals.forEach((o,i)=>o.visible=visibility[i])}
}
edgeController=architectureHandleUI({T,host,
 canRepeat:d=>d.type==='GLB'&&!d.terrain&&!d.wallId&&!d.physicsDynamic&&!isPickup(d)&&(!d.navMode||d.navMode==='off')&&!!visualSource(d),
 previewWall:previewOpeningWall,getCanvas:()=>canvas,getCamera:()=>camera,getObjects:()=>data,getSelection:()=>data.find(d=>d.id===selected)?.windowSource?[]:selectionIds(),isActive:()=>edgeEdit&&tool==='Seleccionar'&&$('landBrush').value==='none'&&!modulePlacing&&!panMode&&!spacePan&&touchNav==='edit'&&!transforming&&!window.heRecordTarget&&!leavingEditor&&!gpuStopped&&!document.querySelector('dialog[open]'),getRoot:id=>meshes.get(id),getGrid:()=>designSnap?toolSettings.translateStep:0,commit:next=>{checkpoint();data=next;build();window.dispatchEvent(new Event('he-change'))},status});
if(!$('edgeEdit')){const b=document.createElement('button');b.id='edgeEdit';b.textContent='Bordes';$('scale').after(b)}
$('edgeEdit').onclick=()=>{
 if(edgeEdit){choose('Seleccionar');return}
 multiSelect=false;multiButton.classList.remove('active');multiButton.setAttribute('aria-pressed','false');
 if(selectionIds().length>1&&!selectionIds().every(id=>data.some(d=>d.id===id&&d.type==='Pared'))){selectionSet=new Set(selected?[selected]:[]);selectionAnchor=selected}
 choose('Seleccionar');edgeEdit=true;syncMode();edgeController.update();
 status('Bordes · Arrastra ↕ para cambiar la altura. Bóveda: ● apoyos · ■ longitud · ↕ altura.');
};
const structuralGhost=new T.Group();scene.add(structuralGhost);
function clearStructuralGhost(){for(const o of [...structuralGhost.children]){o.geometry.dispose();o.material.dispose();structuralGhost.remove(o)}}
function previewStructuralGhost(before,after){clearStructuralGhost();const old=new Map(before.map(d=>[d.id,d]));for(const d of after){const b=old.get(d.id);if(!b||!['x','y','z','w','h','depth','rot'].some(k=>d[k]!==b[k]))continue;const geo=new T.BoxGeometry(d.w,d.h,d.depth),edges=new T.EdgesGeometry(geo);geo.dispose();const line=new T.LineSegments(edges,new T.LineBasicMaterial({color:0x55ffcc,depthTest:false,transparent:true,opacity:.85}));line.position.set(d.x,d.y,d.z);line.rotation.y=d.rot*Math.PI/180;line.renderOrder=999;structuralGhost.add(line)}}
$('structuralEdit').onclick=structuralPanel({getObjects:()=>data,getLevels:()=>levels,getSelected:()=>selected,apply:next=>{checkpoint();data=next;build()},status,previewScene:previewStructuralGhost,clearPreview:clearStructuralGhost});
$('structureGroups').onclick=structureUI({objects:()=>data,selected:()=>selected,level:()=>activeLevel,commit:next=>{checkpoint();data=next;build()},select:id=>{selected=id;activeLevel=data.find(d=>d.id===id)?.level||'base';refreshLevels();build()},status,resize:()=>$('structuralEdit').click()});

function inventoryObjectOptions(){const opts={'':'Por nombre (compatible)'};for(const d of data.filter(isPickup))opts[d.id]=d.name+' · '+(d.item||d.name);try{for(const scene of Object.values(localWorld().scenes||{}))for(const d of scene.objects||[])if(isPickup(d)&&!opts[d.id])opts[d.id]=scene.name+' / '+d.name+' · '+(d.item||d.name)}catch{}return opts}
function renderLogic(){queueMicrotask(()=>timelineRefresh());const el=$('logicRules');if(!el)return;el.replaceChildren();const d=data.find(v=>v.id===selected);$('logicObject').textContent=d?.name||'Selecciona un objeto en la escena';if(!d)return;function field(parent,label,value,opts,change){const l=document.createElement('label'),i=document.createElement(opts?'select':'input');l.textContent=label;if(opts)for(const [v,n] of Object.entries(opts)){const o=document.createElement('option');o.value=v;o.textContent=n;i.append(o)}i.value=value??'';i.onchange=()=>{checkpoint();change(i.value);renderLogic()};l.append(i);parent.append(l)}function button(parent,label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{checkpoint();fn();renderLogic()};parent.append(b)}for(const [idx,r] of (d.logic||[]).entries()){const box=document.createElement('div');box.className='logicRule';el.append(box);field(box,'Evento',r.event,events,v=>{if(r.event==='pickup'&&d.type==='GLB'&&d.pickupEnabled==null&&isPickup(d))d.pickupEnabled=true;r.event=v;delete r.motionSlot;if(v==='pickup'&&d.type==='GLB'&&!d.terrain&&!d.wallId&&(!d.navMode||d.navMode==='off'))d.pickupEnabled=true});if(['motionStart','motionEnd','attackStart'].includes(r.event)){
 const options=choices(d);
 if(r.event==='attackStart')for(const k of Object.keys(options))if(!['attackClip','attack2Clip','attack3Clip'].includes(k))delete options[k];
 field(box,'Acción de personaje',r.motionSlot||'',{'':'Cualquiera',...options},v=>r.motionSlot=v);
}if(r.event==='pickup'){const note=document.createElement('small');note.textContent=isPickup(d)?'Al recoger se añade «'+inventoryName(d)+'» automáticamente. No hace falta Añadir inventario para el mismo objeto; se ignoran los nombres equivalentes.':'Este tipo de objeto no está marcado como recogible.';box.append(note)}field(box,'Condición',r.condition,conditions,v=>r.condition=v);if(['has','selected'].includes(r.condition)){field(box,'Objeto del inventario',r.value,null,v=>r.value=v);field(box,'Objeto concreto',r.itemId||'',inventoryObjectOptions(),v=>r.itemId=v)}else if(r.condition!=='always')field(box,['fearAbove','aggressionAbove','curiosityAbove','chance'].includes(r.condition)?'Umbral (%)':'Variable',r.value,null,v=>r.value=v);field(box,'Una vez',String(!!r.once),{false:'Repetir',true:'Una vez'},v=>r.once=v==='true');for(const branch of ['yes','no']){const h=document.createElement('b');h.textContent=branch==='yes'?'↓ Si se cumple':'↓ Si no se cumple';box.append(h);const list=r[branch]??=[];for(const [i,a] of list.entries()){const row=document.createElement('div');row.className='logicAction';box.append(row);field(row,'Acción',a.type,actions,v=>a.type=v);if(['open','close','toggle','light','show','hide','move','clipPlay','clipStop','clipPause','clipResume','clipReverse','clipSeek','clipSpeed'].includes(a.type))field(row,'Destino',a.target||'',{'':'Este objeto',...Object.fromEntries(data.map(x=>[x.id,x.name]))},v=>a.target=v);if(['listen','resumePatrol','aiFlee','aiChase','aiInvestigate','aiIdle','aiResume'].includes(a.type)){
 field(row,'Personaje',a.target||'',{'':'Este objeto',...Object.fromEntries(data.filter(x=>['Personaje','Enfermera'].includes(x.type)||x.type==='GLB'&&x.navMode&&x.navMode!=='off').map(x=>[x.id,x.name]))},v=>a.target=v);
 if(a.type==='listen')field(row,'Segundos',a.value||3.4,null,v=>a.value=Math.max(.5,Math.min(60,Number(v)||3.4)));
}
if(a.type==='drop')field(row,'Recogible de destino',a.target||'',{'':'Este objeto',...Object.fromEntries(data.filter(isPickup).map(x=>[x.id,x.name+' · '+inventoryName(x)]))},v=>a.target=v);if(['characterAction','characterStop'].includes(a.type)){
 const candidates=data.filter(x=>['Personaje','Enfermera'].includes(x.type)||x.type==='GLB'&&['idle','wander','patrol'].includes(x.navMode));
 field(row,'Personaje',a.target||'',{'':'Este objeto',...Object.fromEntries(candidates.map(x=>[x.id,x.name]))},v=>{a.target=v;a.value=''});
 if(a.type==='characterAction'){
  const dest=data.find(x=>x.id===(a.target||d.id));
  const options=choices(dest);
  field(row,'Movimiento',a.value||'',{'':'Seleccionar acción',...options},v=>a.value=v);
  field(row,'Repetición',String(!!a.loop),{false:'Una vez',true:'Hasta detener'},v=>a.loop=v==='true');
  field(row,'Velocidad',a.speed??1,null,v=>a.speed=Math.max(.01,Number(v)||1));
  field(row,'Mezcla (s)',a.fade??.15,null,v=>a.fade=Math.max(0,Number(v)||0));
  const note=document.createElement('small');note.textContent='Reproduce el gesto sin aplicar daño. La IA retoma el control al finalizar.';row.append(note);
 }
}if(['soundPlay','soundStop'].includes(a.type))field(row,'Sonido',a.target||'',{'':'Este objeto',...Object.fromEntries(data.filter(x=>x.type==='Sonido').map(x=>[x.id,x.name]))},v=>a.target=v);
if(boneActions.includes(a.type)){
 const candidates=data.filter(x=>visualSource(x)||['Personaje','Enfermera'].includes(x.type));
 field(row,'Modelo con armadura',a.target||'',{'':'Este objeto',...Object.fromEntries(candidates.map(x=>[x.id,x.name]))},v=>{a.target=v;delete a.bone});
 const targetId=a.target||d.id,names=boneNames(meshes.get(targetId)),reset=a.type==='boneReset',look=a.type==='boneLookPlayer'||a.type==='boneLookObject';
 const empty=reset?'Todos los controlados':'Cabeza automática';
 if(names.length)field(row,'Hueso',a.bone||'',{'':empty,...Object.fromEntries(names.map(n=>[n,n])),...(a.bone&&!names.includes(a.bone)?{[a.bone]:a.bone+' (no presente)'}:{})},v=>a.bone=v);
 else {field(row,'Hueso exacto (vacío: '+empty.toLowerCase()+')',a.bone||'',null,v=>a.bone=v.trim());let attempts=0;const refresh=()=>{if(!row.isConnected)return;if(boneNames(meshes.get(targetId)).length){renderLogic();return}if(++attempts<8)setTimeout(refresh,400)};setTimeout(refresh,400)}
 const num=(label,key,def,min=-Infinity,max=Infinity)=>field(row,label,a[key]??def,null,v=>{const n=Number(v);a[key]=Number.isFinite(n)?Math.max(min,Math.min(max,n)):def});
 if(look){
  if(a.type==='boneLookObject')field(row,'Mirar hacia',a.lookTarget||'',{'':'Seleccionar objeto',...Object.fromEntries(data.filter(x=>x.id!==targetId).map(x=>[x.id,x.name]))},v=>a.lookTarget=v);
  field(row,'Eje frontal del hueso',a.boneAxis||'auto',{auto:'Automático · frente +Z del personaje','+X':'+X local','-X':'−X local','+Y':'+Y local','-Y':'−Y local','+Z':'+Z local','-Z':'−Z local'},v=>a.boneAxis=v);
  for(const [key,label] of [['yawLeft','Giro máximo izquierda (°)'],['yawRight','Giro máximo derecha (°)'],['pitchUp','Inclinación arriba (°)'],['pitchDown','Inclinación abajo (°)']])num(label,key,humanLook[key],0);
  button(row,'Preset humano',()=>Object.assign(a,humanLook));
  num('Distancia máxima (m; 0 = sin límite)','boneDistance',0,0);
  num('Altura adicional del objetivo (m)','boneTargetOffset',0);
 }else if(!reset){
  for(const axis of ['X','Y','Z'])num(axis+(a.type==='boneRotate'?' · grados locales':' · unidades locales del rig'),'bone'+axis,0);
 }
 if(!reset)num('Influencia (%)','boneWeight',100,0,100);
 num('Suavizado (s)','boneSmooth',.18,0,10);
 const note=document.createElement('small');note.textContent=reset?'Retira gradualmente la capa procedural y conserva la animación.':look?'Se aplica encima de la animación; los límites se miden desde la pose neutra del cuello/cabeza.':'Desplazamiento o rotación aditivos a la pose animada; no se acumulan entre fotogramas.';row.append(note);
}
if(['clipSeek','clipSpeed'].includes(a.type))field(row,a.type==='clipSeek'?'Tiempo (s)':'Velocidad',a.value??1,null,v=>a.value=v);if(['clipPlay','clipReverse'].includes(a.type)){field(row,'Collider del objeto',a.collision||'keep',{'keep':'Mantener','start':'Desactivar al empezar','end':'Desactivar al finalizar'},v=>a.collision=v);field(row,'Último fotograma',String(a.hold!==false),{'true':'Mantener','false':'Restaurar'},v=>a.hold=v==='true');const target=data.find(x=>x.id===(a.target||d.id));if(target&&visualSource(target))assetClips(visualSource(target)).then(clips=>{if(row.isConnected)field(row,'Clip',a.value,{'':'Elegir animación',...Object.fromEntries(clips.map(c=>[c.name,c.name+' · '+c.duration.toFixed(2)+' s']))},v=>a.value=v)}).catch(console.warn);field(row,'Bucle',String(!!a.loop),{'false':'Una vez','true':'Repetir'},v=>a.loop=v==='true');field(row,'Velocidad',a.speed??1,null,v=>a.speed=Math.max(.01,Number(v)||1));field(row,'Mezcla (s)',a.fade??.2,null,v=>a.fade=Math.max(0,Number(v)||0))}if(['message','give','take','equip','set','clear','move','wait'].includes(a.type))field(row,({message:'Mensaje',give:'Objeto',take:'Objeto',equip:'Objeto del inventario',set:'Variable',clear:'Variable',move:'Delta Y (m)',wait:'Segundos'})[a.type],a.value,null,v=>a.value=v);button(row,'Quitar acción',()=>list.splice(i,1))}button(box,'+ Acción',()=>list.push({type:'message',value:''}))}button(box,'Eliminar regla',()=>{if(r.event==='pickup'&&d.type==='GLB'&&d.pickupEnabled==null&&isPickup(d))d.pickupEnabled=true;d.logic.splice(idx,1)})}button(el,'+ Nuevo evento',()=>{(d.logic??=[]).push({event:d.type==='Trigger'?'enter':'interact',condition:'always',value:'',yes:[{type:'message',value:'Hola'}],no:[]})});if(d.type==='Trigger'&&d.logic?.some(r=>r.event==='stay'))field(el,'Permanencia (s)',d.triggerDelay??1,null,v=>d.triggerDelay=Math.max(0,Number(v)||0));if(d.type!=='Trigger'&&d.logic?.some(r=>['enter','exit','stay'].includes(r.event)))field(el,'Radio trigger (m)',d.triggerRadius||1.5,null,v=>d.triggerRadius=Math.max(.1,Number(v)||1.5))}
renderLogic();

function panPixels(dx,dy){const k=16/(Math.max(1,host.clientHeight)*top.zoom);top.position.x-=dx*k;top.position.z-=dy*k;top.updateMatrixWorld(true)}
function panToggle(v){if(v&&surfaceActive){stopSurface();attachGizmo()}if(v)edgeController?.cancel();if(v&&$('landBrush').value!=='none')choose('Seleccionar');if(v&&touchNav!=='edit')setTouchNav('edit');panMode=v;orbit.mouseButtons.LEFT=v?T.MOUSE.PAN:null;orbit.touches.ONE=v?T.TOUCH.PAN:touchNav==='orbit'?T.TOUCH.ROTATE:touchNav==='pan'?T.TOUCH.PAN:null;$('panView').classList.toggle('active',v);canvas.style.cursor=v?'grab':'';gizmo.enabled=!v&&touchNav==='edit';syncMode()}
$('panView').onclick=()=>panToggle(!panMode);
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.target.matches('input,textarea,select,button')){e.preventDefault();spacePan=true}});
window.addEventListener('keyup',e=>{if(e.code==='Space')spacePan=false});window.addEventListener('blur',()=>{spacePan=false;panDrag=null});
onViewport('contextmenu',e=>e.preventDefault());
onViewport('pointerdown',e=>{if(mode!=='plan'||!(panMode||spacePan||e.button===1||e.button===2))return;gesture=null;clearGhost();panDrag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';e.preventDefault();e.stopImmediatePropagation()},true);
onViewport('pointermove',e=>{if(panDrag?.id!==e.pointerId)return;panPixels(e.clientX-panDrag.x,e.clientY-panDrag.y);panDrag.x=e.clientX;panDrag.y=e.clientY;e.stopImmediatePropagation()},true);
for(const ev of ['pointerup','pointercancel','lostpointercapture'])onViewport(ev,e=>{if(panDrag?.id!==e.pointerId)return;panDrag=null;canvas.style.cursor=panMode?'grab':'';e.stopImmediatePropagation()},true);
$('fitView').onclick=()=>{const items=data.filter(d=>(d.level||'base')===activeLevel);if(!items.length){top.position.x=top.position.z=0;zoom=1}else{const bounds=new T.Box3();for(const d of items){const a=(d.rot||0)*Math.PI/180,ex=(Math.abs(Math.cos(a))*d.w+Math.abs(Math.sin(a))*d.depth)/2,ez=(Math.abs(Math.sin(a))*d.w+Math.abs(Math.cos(a))*d.depth)/2;bounds.expandByPoint(new T.Vector3(d.x-ex,0,d.z-ez));bounds.expandByPoint(new T.Vector3(d.x+ex,0,d.z+ez))}const c=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());top.position.x=c.x;top.position.z=c.z;zoom=T.MathUtils.clamp(13/Math.max(1,size.z,size.x*host.clientHeight/Math.max(1,host.clientWidth)),.015,32)}top.zoom=zoom;top.updateProjectionMatrix();top.updateMatrixWorld(true);if(mode==='3d'){const h=levels.find(l=>l.id===activeLevel)?.height||0;orbit.target.set(top.position.x,h,top.position.z);const dist=Math.max(3,16/zoom);perspective.position.copy(orbit.target).add(new T.Vector3(dist*.6,dist*.7,dist*.6));orbit.update()}else view('plan')};

const flyEuler=new T.Euler(0,0,0,'YXZ'),flyDirection=new T.Vector3();
function stopFly(){if(!flyLook)return;flyLook=null;canvas.style.cursor=panMode?'grab':'';orbit.enabled=mode==='3d'&&!transforming}
onViewport('pointerdown',e=>{if(mode!=='3d'||e.button!==2||transforming)return;finishBrush();gesture=null;clearGhost();flyLook={id:e.pointerId,x:e.clientX,y:e.clientY,distance:Math.max(.1,perspective.position.distanceTo(orbit.target))};orbit.enabled=false;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='crosshair';e.preventDefault();e.stopImmediatePropagation()},true);
onViewport('pointermove',e=>{if(flyLook?.id!==e.pointerId)return;const dx=e.clientX-flyLook.x,dy=e.clientY-flyLook.y;flyLook.x=e.clientX;flyLook.y=e.clientY;flyEuler.setFromQuaternion(perspective.quaternion,'YXZ');flyEuler.y-=dx*.003;flyEuler.x=T.MathUtils.clamp(flyEuler.x-dy*.003,-Math.PI/2+.015,Math.PI/2-.015);flyEuler.z=0;perspective.quaternion.setFromEuler(flyEuler);perspective.getWorldDirection(flyDirection);orbit.target.copy(perspective.position).addScaledVector(flyDirection,flyLook.distance);perspective.updateMatrixWorld(true);e.stopImmediatePropagation()},true);
for(const ev of ['pointerup','pointercancel','lostpointercapture'])onViewport(ev,e=>{if(flyLook?.id===e.pointerId){stopFly();e.stopImmediatePropagation()}},true);
window.addEventListener('blur',stopFly);document.addEventListener('visibilitychange',stopFly);

$('regenDoors').onclick=()=>{checkpoint();const n=syncDoors(data);build();status(n+' puertas y ventanas sincronizadas con los vanos')};

let prefabList=readPrefabs();
function prefabUI(){const el=$('prefabList'),old=el.value;el.replaceChildren();for(const p of prefabList){const o=document.createElement('option');o.value=p.id;o.textContent=p.name+' · '+p.type;el.append(o)}if(prefabList.some(p=>p.id===old))el.value=old}
function selectedPrefab(){return prefabList.find(p=>p.id===$('prefabList').value)}
function prefabAction(fn){try{fn()}catch(e){status(e.message)}}
$('prefabCreate').onclick=()=>prefabAction(()=>{const d=data.find(v=>v.id===selected);if(!d)throw Error('Selecciona un objeto');const name=prompt('Nombre del prefab',d.name);if(!name?.trim())return;const p=capturePrefab(d,name.trim());const next=[...prefabList,p];savePrefabs(next);prefabList=next;checkpoint();applyPrefab(d,p);prefabUI();$('prefabList').value=p.id;build();status('Prefab creado')});
$('prefabApply').onclick=()=>prefabAction(()=>{const d=data.find(v=>v.id===selected),p=selectedPrefab();if(!d||!p||d.type!==p.type)throw Error('Selecciona un objeto del mismo tipo');checkpoint();applyPrefab(d,p);build();status('Prefab aplicado')});
$('prefabUpdate').onclick=()=>prefabAction(()=>{const d=data.find(v=>v.id===selected),p=selectedPrefab();if(!d||!p||d.type!==p.type)throw Error('Selecciona un objeto del mismo tipo');if(!confirm('Actualizar plantilla y todas sus instancias en esta escena?'))return;const next=capturePrefab(d,p.name,p.id),list=prefabList.map(v=>v.id===p.id?next:v);savePrefabs(list);prefabList=list;checkpoint();applyPrefab(d,next);for(const v of data)if(v.prefabId===p.id)applyPrefab(v,next);build();status('Prefab e instancias actualizados')});
$('prefabDetach').onclick=()=>{const d=data.find(v=>v.id===selected);if(!d)return;checkpoint();detachPrefab(d);build();status('Instancia desvinculada')};
$('prefabVariant').onclick=()=>prefabAction(()=>{const p=selectedPrefab();if(!p)throw Error('Selecciona un prefab');const name=prompt('Nombre de la variante',p.name+' variante');if(!name?.trim())return;const v={...JSON.parse(JSON.stringify(p)),id:crypto.randomUUID(),name:name.trim(),variantOf:p.id};const list=[...prefabList,v];savePrefabs(list);prefabList=list;prefabUI();$('prefabList').value=v.id;status('Variante independiente creada')});
prefabUI();

let customThemes=readThemes();
function themeUI(){const gen=$('generatorTheme'),prev=gen.value;gen.replaceChildren();for(const [id,name] of [['auto','Según edificio'],['none','Sin tema'],...[...builtinThemes,...customThemes].map(t=>[t.id,t.name])]){const opt=document.createElement('option');opt.value=id;opt.textContent=name;gen.append(opt)}gen.value=[...gen.options].some(o=>o.value===prev)?prev:'auto';const el=$('themeList'),old=el.value;el.replaceChildren();for(const t of [...builtinThemes,...customThemes]){const o=document.createElement('option');o.value=t.id;o.textContent=t.name;el.append(o)}if([...builtinThemes,...customThemes].some(t=>t.id===old))el.value=old}
function selectedTheme(){return [...builtinThemes,...customThemes].find(t=>t.id===$('themeList').value)}
$('themeApply').onclick=()=>{const t=selectedTheme();if(!t)return;checkpoint();let n=0;for(const d of data)if(($('themeScope').value==='all'||d.level===activeLevel)&&applyTheme(d,t))n++;build();status(n+' elementos actualizados; estructura conservada')};
$('themeCreate').onclick=()=>{const name=prompt('Nombre del pack personalizado');if(!name?.trim())return;try{const base=selectedTheme(),t={id:crypto.randomUUID(),name:name.trim(),slots:structuredClone(base?.slots||{})};const next=[...customThemes,t];saveThemes(next);customThemes=next;themeUI();$('themeList').value=t.id;status('Pack creado')}catch(e){status(e.message)}};
$('themeCapture').onclick=()=>{const t=customThemes.find(t=>t.id===$('themeList').value),d=data.find(v=>v.id===selected);if(!t||!d||!themeRole(d)){status('Selecciona un pack personalizado y un objeto compatible');return}try{const next=customThemes.map(v=>v.id===t.id?{...v,slots:{...v.slots,[themeRole(d)]:captureThemeSlot(d)}}:v);saveThemes(next);customThemes=next;status('Categoría guardada: '+themeRole(d))}catch(e){status(e.message)}};
themeUI();

$('generateOutdoor').onclick=()=>{if(data.length&&!confirm('¿Sustituir el nivel? Puedes deshacer.'))return;const n=(id,min,max)=>Math.max(min,Math.min(max,Number($(id).value)||0));checkpoint();const result=generateOutdoor({relief:n('outRelief',0,30),seed:n('outSeed',1,999999),width:n('outWidth',20,500),depth:n('outDepth',20,500),trees:n('outTrees',0,200),cabins:n('outCabins',0,20),animals:n('outAnimals',0,30)},uid);data=result.data;levels=result.levels;activeLevel='base';selected=null;refreshLevels();choose('Seleccionar');build();$('fitView').click();status('Exterior generado')};

let activeSceneId=localStorage.getItem('horror-active-scene')||'';if(!localWorld().scenes[activeSceneId])activeSceneId='';if(!activeSceneId){const matches=Object.entries(localWorld().scenes).filter(([id,m])=>JSON.stringify(m.objects)===JSON.stringify(data)&&JSON.stringify(m.levels)===JSON.stringify(levels));if(matches.length===1){activeSceneId=matches[0][0];localStorage.setItem('horror-active-scene',activeSceneId)}}
function adoptDraft(){const name=prompt('Nombre de la escena actual (se incorporará al mundo)',$('worldName').value||'Asilo');if(!name?.trim())return false;const w=localWorld(),id=crypto.randomUUID();w.scenes[id]={name:name.trim(),objects:structuredClone(data),levels:structuredClone(levels),post:structuredClone(localPost)};w.initial ||=id;saveWorld(w);activeSceneId=id;localStorage.setItem('horror-active-scene',id);$('worldId').value=id;$('worldName').value=name.trim();worldUI();return true}
function persistActiveScene(){if(window.heRestoringProject||!activeSceneId)return;const w=localWorld();if(!w.scenes[activeSceneId])return;w.scenes[activeSceneId]={...w.scenes[activeSceneId],objects:data,levels,post};saveWorld(w)}
async function activateScene(id){if(id===activeSceneId)return;if(soloIds)setSolo(null);if($('landBrush')){$('landBrush').value='none';brushUI()}persistActiveScene();const m=localWorld().scenes[id];if(!m)return;renderer.setAnimationLoop(null);try{await renderer.backend?.device?.queue?.onSubmittedWorkDone?.()}catch(err){console.warn('GPU queue',err)}try{activeSceneId=id;localStorage.setItem('horror-active-scene',id);data=structuredClone(m.objects);levels=structuredClone(m.levels);editorFX?.dispose?.();editorFX=null;fxFailed=assetSafe||gpuReduced;editorQuality=resolveProfile(localWorld().postGlobal?.gameGraphicsProfiles);loadPost(m.post);activeLevel=levels[0].id;selected=null;chainEnd=null;history.length=0;$('worldId').value=id;$('worldName').value=m.name;refreshLevels();build();save();worldUI();$('worldMaps').value=id;if(!$('landscapeSky').closest('section').hidden)landscapeUI()}finally{renderer.setAnimationLoop(editorFrame)}}
function worldUI(){window.heWorldReady=true;window.heLoadScene=id=>action(async()=>activateScene(id));window.heRefreshScenes?.();const w=localWorld(),el=$('worldMaps');el.replaceChildren();for(const [id,m] of Object.entries(w.scenes)){const o=document.createElement('option');o.value=id;o.textContent=m.name+' · '+id+(w.initial===id?' (inicial)':'');el.append(o)}const rows=$('sceneRows');rows.replaceChildren();for(const [id,m] of Object.entries(w.scenes)){const b=document.createElement('button');b.textContent=(m.objects.some(d=>d.type==='Entorno')?'Exterior · ':'Interior · ')+m.name+(w.initial===id?' ★':'');b.classList.toggle('active',id===activeSceneId);b.onclick=()=>action(async()=>activateScene(id));rows.append(b)}if(w.scenes[activeSceneId])el.value=activeSceneId}
$('worldSave').onclick=()=>action(async()=>{const id=$('worldId').value.trim();if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('ID: letras minúsculas, números, guiones');const w=localWorld();if(w.scenes[id]&&!confirm('¿Actualizar mapa '+id+'?'))return;w.scenes[id]={name:$('worldName').value.trim()||id,objects:structuredClone(data),levels:structuredClone(levels),post:structuredClone(post)};w.initial ||=id;saveWorld(w);activeSceneId=id;localStorage.setItem('horror-active-scene',id);worldUI();$('worldMaps').value=id;status('Mapa local guardado')});
$('worldOpen').onclick=()=>action(async()=>activateScene($('worldMaps').value));
$('worldInitial').onclick=()=>action(async()=>{const w=localWorld();if(!w.scenes[$('worldMaps').value])return;w.initial=$('worldMaps').value;saveWorld(w);worldUI()});
$('worldPlay').onclick=()=>{const id=$('worldMaps').value;if(id){persistActiveScene();void openGame('./play-016.html?v=6649&world=local&level='+encodeURIComponent(id))}};
$('worldPortal').onclick=()=>{choose('Portal');status('Coloca portal en el visor')};worldUI();
$('worldNew').onclick=()=>action(async()=>{const name=prompt('Nombre de la nueva escena');if(!name?.trim())return;if(!activeSceneId&&data.length&&!adoptDraft())return;persistActiveScene();const w=localWorld(),id=crypto.randomUUID();w.scenes[id]={name:name.trim(),objects:[],levels:[{id:'base',name:'Planta 0',height:0}],post:{player:{lampItem:'Linterna',lampStartOwned:false}}};w.initial ||=id;saveWorld(w);activateScene(id);showTab(3)});
$('worldRename').onclick=()=>action(async()=>{const w=localWorld(),m=w.scenes[activeSceneId];if(!m)return;const n=prompt('Nombre de escena',m.name);if(!n?.trim())return;m.name=n.trim();saveWorld(w);$('worldName').value=m.name;worldUI()});
$('worldDelete').onclick=()=>action(async()=>{const id=$('worldMaps').value,w=localWorld();if(!w.scenes[id]||!confirm('¿Eliminar esta escena del mundo? Los portales que la referencian dejarán de funcionar.'))return;delete w.scenes[id];if(w.initial===id)w.initial=Object.keys(w.scenes)[0]||'';saveWorld(w);if(activeSceneId===id){activeSceneId='';localStorage.removeItem('horror-active-scene')}worldUI()});
if(activeSceneId){$('worldId').value=activeSceneId;$('worldName').value=localWorld().scenes[activeSceneId].name}
window.addEventListener('pagehide',()=>{if(window.heRestoringProject)return;try{persistActiveScene()}catch(e){console.warn(e)}});


function shadowControls(parent,d,refresh){
 const mode=document.createElement('select'), amount=document.createElement('input');
 const row=document.createElement('label'),radius=document.createElement('label');
 row.textContent='Filtro de sombras';radius.textContent='Suavidad propia';
 for(const [key,name] of [['inherit','Heredar'],['hard','Duras'],['soft','Suaves']])mode.add(new Option(name,key));
 mode.value=d.shadowMode??'inherit';
 Object.assign(amount,{type:'number',min:0,max:2,step:.1,value:d.shadowSoftness??1});
 amount.disabled=mode.value!=='soft';
 mode.onchange=()=>{checkpoint();d.shadowMode=mode.value;amount.disabled=mode.value!=='soft';refresh()};
 amount.onchange=()=>{checkpoint();d.shadowSoftness=Math.max(0,Math.min(2,Number(amount.value)));amount.value=d.shadowSoftness;refresh()};
 row.append(mode);radius.append(amount);parent.append(row,radius);
}
function landscapeUI(){const pick=$('scatterSource'),prev=pick.value;pick.replaceChildren(new Option('Elegir objeto de escena',''));for(const d of data.filter(d=>['GLB','Caja','Mesa'].includes(d.type)&&!d.terrain))pick.add(new Option(d.name,d.id));pick.value=data.some(d=>d.id===prev)?prev:(data.some(d=>d.id===selected)?selected:'');const sky=data.find(d=>d.type==='Entorno'),terrain=data.find(d=>d.terrain),a=$('landscapeSky'),b=$('landscapeTerrain');a.replaceChildren();b.replaceChildren();if(!sky){a.textContent='Abre o genera un mapa exterior';return}function control(parent,d,k,name,type,def,min,max,step){const l=document.createElement('label'),i=document.createElement(type==='select'?'select':'input');l.textContent=name;if(type==='select'){for(const [v,n] of [['none','Sin astro'],['sun','Sol'],['moon','Luna']]){const o=document.createElement('option');o.value=v;o.textContent=n;i.append(o)}}else{i.type=type;if(min!==undefined){i.min=min;i.max=max;i.step=step}}i.value=type==='color'?'#'+(d[k]??def).toString(16).padStart(6,'0'):d[k]??def;let started=false;i.oninput=()=>{if(!started){checkpoint();started=true}d[k]=type==='color'?parseInt(i.value.slice(1),16):type==='select'||type==='text'?i.value:Number(i.value);if(parent===a)outdoorLighting(scene,data,$('lighting').checked);else{snapLandscape();build()}};i.onchange=()=>{started=false};l.append(i);parent.append(l)}
control(a,sky,'skyBody','Astro','select','none');control(a,sky,'skyColor','Color cielo','color',0x18263b);control(a,sky,'sunColor','Color luz','color',0xc4d8ff);control(a,sky,'skyElevation','Elevación °','range',35,-10,90,1);control(a,sky,'skyAzimuth','Azimut °','range',135,0,360,1);control(a,sky,'skyBodySize','Tamaño angular','range',2,.5,12,.5);control(a,sky,'skyIntensity','Ambiente','range',.35,0,3,.05);control(a,sky,'sunIntensity','Luz directa','range',.6,0,5,.05);shadowControls(a,sky,()=>outdoorLighting(scene,data,$('lighting').checked));const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.onchange=async()=>{const f=file.files[0];if(!f)return;if(f.size>1500000){status('Usa una panorámica inferior a 1.5 MB');return}const reader=new FileReader();reader.onload=()=>{checkpoint();sky.skyTexture=reader.result;outdoorLighting(scene,data,$('lighting').checked)};reader.readAsDataURL(f)};a.append('Panorámica equirectangular',file);const clear=document.createElement('button');clear.textContent='Quitar textura de cielo';clear.onclick=()=>{checkpoint();delete sky.skyTexture;outdoorLighting(scene,data,$('lighting').checked)};a.append(clear);if(terrain&&!visualSource(terrain)){control(b,terrain,'relief','Relieve','range',0,0,30,.25);materialPanel(b,terrain,(k,v)=>{checkpoint();if(k==='importTexture'){
 terrain.material='custom_'+uid();terrain.textureImage=v.imageData;terrain.textureLabel=v.imageName;
 delete terrain.materialName;delete terrain.materialTint
}else{terrain[k]=v;if(k==='material'){for(const key of mapKeys)delete terrain[key];delete terrain.textureImage;delete terrain.textureLabel}}
if(k==='relief')snapLandscape();build();landscapeUI()})}}

function followsTerrain(d,t,legacy){
 if(d===t||d.terrain||d.parentId||d.wallId)return false;
 if(d.terrainId!==undefined)return d.terrainId===t.id;
 return legacy&&(d.level||'base')===(t.level||'base')&&
  (['tree','scatter','cabin','animal'].includes(d.outdoorKind)||!!d.scatterSource)
}
function terrainLinkUI(el,d){
 const t=data.find(v=>v.terrain&&!visualSource(v)&&(v.level||'base')===(d.level||'base'));
 if(!t||d.terrain||d.parentId||d.wallId||!['GLB','Caja','Mesa','Inicio'].includes(d.type))return;
 const label=document.createElement('label'),check=document.createElement('input');
 check.type='checkbox';check.checked=followsTerrain(d,t,data.filter(v=>v.terrain).length===1);
 label.append(check,' Seguir relieve del terreno');
 label.title='Ajusta la altura al esculpir. Desmarca para dejar el objeto fijo.';
 check.onchange=()=>{
  checkpoint();d.terrainId=check.checked?t.id:null;
  if(check.checked)settle(t,d);
  build();save()
 };
 el.append(label)
}
function snapLandscape(area){
 const t=data.find(d=>d.terrain);if(!t||visualSource(t))return;
 const legacy=data.filter(d=>d.terrain).length===1;
 for(const d of data){
  if(!followsTerrain(d,t,legacy))continue;
  const x=d.x-t.x,z=d.z-t.z;
  if(Math.abs(x)>t.w/2||Math.abs(z)>t.depth/2)continue;
  if(area&&(x<area.left||x>area.right||z<area.back||z>area.front))continue;
  d.terrainId=t.id;settle(t,d);
  const root=meshes.get(d.id);
  if(area&&root){
   root.position.set(d.x,d.y,d.z);root.rotation.set(0,(d.rot||0)*Math.PI/180,0);
   orientGround(d,root)
  }
 }
}

const uiSlots={lampOn:'Linterna encendida',lampOff:'Linterna apagada',inventory:'Inventario',settings:'Ajustes',interaction:'Interacción',push:'Empujar / acción',run:'Correr',crouch:'Agacharse',jump:'Saltar',reload:'Recargar',back:'Volver al editor'};
let uiDraft={};function refreshGameUI(){uiDraft=structuredClone(localWorld().gameUI||{});$('gameUISize').value=uiDraft.size??32;$('gameUIPlain').checked=!!uiDraft.plain;const host=$('gameUIFields');host.replaceChildren();hudLayoutEditor(host,uiDraft);for(const [key,name] of Object.entries({loadingBackground:'Fondo de carga · 16:9',...uiSlots})){const row=document.createElement('div'),label=document.createElement('label'),img=document.createElement('img'),file=document.createElement('input'),clear=document.createElement('button');label.textContent=name;img.style.cssText='width:44px;height:44px;object-fit:contain;background:#333';if(key==='loadingBackground')img.style.cssText='width:112px;max-width:100%;aspect-ratio:16/9;object-fit:cover';if(uiDraft[key])img.src=uiDraft[key];else img.hidden=true;file.type='file';file.accept='image/png,image/webp,image/jpeg';file.onchange=async()=>{const f=file.files[0];if(!f)return;try{if(f.size>8*1024*1024)throw Error('Imagen superior a 8 MB');const bmp=await createImageBitmap(f);const canvas=document.createElement('canvas'),scale=Math.min(1,(key==='loadingBackground'?1920:256)/Math.max(bmp.width,bmp.height));canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();const url=key==='loadingBackground'?canvas.toDataURL('image/jpeg',.81):canvas.toDataURL('image/webp',.9);uiDraft[key]=url;img.src=url;img.hidden=false;status('Gráfico preparado · aplica la interfaz')}catch(e){status('Error de imagen: '+e.message)}finally{file.value=''}};clear.textContent='Restaurar';clear.onclick=()=>{delete uiDraft[key];img.hidden=true;img.removeAttribute('src')};row.append(label,img,file,clear);host.append(row)}}document.querySelector('[data-tab="13"]').addEventListener('click',refreshGameUI);$('gameUISave').onclick=()=>{try{const w=localWorld();w.gameUI={...uiDraft,size:Math.max(24,Math.min(96,Number($('gameUISize').value)||32)),plain:$('gameUIPlain').checked};saveWorld(w);window.dispatchEvent(new Event('he-change'));status('Interfaz aplicada localmente · pendiente de publicar')}catch(e){status('Error guardando interfaz: '+e.message)}};
let profileDraft=normalizeProfiles(),editingProfile='standard';
function renderProfileFields(){const p=profileDraft.profiles[editingProfile];for(const [key,value] of Object.entries(p))$('profile_'+key).value=String(value);$('profileDetected').textContent='Este dispositivo: '+profileNames[automaticProfile()];}
function readProfileFields(){const p=profileDraft.profiles[editingProfile];for(const [key,value] of Object.entries(p)){const el=$('profile_'+key);p[key]=typeof value==='number'?Number(el.value):el.value;}profileDraft=normalizeProfiles(profileDraft);}
function refreshProfiles(){profileDraft=normalizeProfiles(localWorld().postGlobal?.gameGraphicsProfiles);$('profileMode').value=profileDraft.mode;editingProfile=profileNames[profileDraft.mode]?profileDraft.mode:automaticProfile();$('profileEdit').value=editingProfile;renderProfileFields();}
document.querySelector('[data-tab="13"]').addEventListener('click',refreshProfiles);$('profileEdit').onchange=()=>{readProfileFields();editingProfile=$('profileEdit').value;renderProfileFields()};$('profileMode').onchange=()=>{profileDraft.mode=$('profileMode').value};$('profileReset').onclick=()=>{profileDraft.profiles[editingProfile]={...profileDefaults[editingProfile]};renderProfileFields()};$('profileSave').onclick=()=>{try{readProfileFields();profileDraft.mode=$('profileMode').value;const w=localWorld();w.postGlobal??={};w.postGlobal.gameGraphicsProfiles=normalizeProfiles(profileDraft);saveWorld(w);editorQuality=resolveProfile(w.postGlobal.gameGraphicsProfiles);build();if(editorFX){setEffectQuality(editorFX,previewQualityPost(post));editorFX.setPost(previewQualityPost(post))}window.dispatchEvent(new Event('he-change'));status('Perfiles gráficos guardados en el proyecto');}catch(e){status('Error guardando perfiles: '+e.message)}};
const gameGraphicsDefaults={"gi":true,"giQuality":"high","giResolution":1,"giSampling":"world","giRadius":4,"giIntensity":20,"giMultiplier":1,"aoIntensity":1,"giDenoise":true,"giTemporal":true,"giDenoiseRadius":2,"giDenoiseStrength":1,"ssr":true,"ssrQuality":"optimized","ssrMultiplier":1,"ssrOpacity":1,"renderScale":1};function refreshGameGraphics(){const g=localWorld().postGlobal?.gameGraphics;$('gameGraphicsEnabled').checked=!!g;for(const [k,v] of Object.entries(gameGraphicsDefaults)){const el=$('game_'+k),value=g?.[k]??v;if(el.type==='checkbox')el.checked=!!value;else el.value=value}}document.querySelector('[data-tab="13"]').addEventListener('click',refreshGameGraphics);$('gameGraphicsFields').addEventListener('change',()=>{$('gameGraphicsEnabled').checked=true});$('gameGraphicsSave').onclick=()=>{try{const w=localWorld();w.postGlobal??={};if($('gameGraphicsEnabled').checked){const g={};for(const [k,v] of Object.entries(gameGraphicsDefaults)){const el=$('game_'+k);g[k]=typeof v==='boolean'?el.checked:typeof v==='number'?Math.max(Number(el.min||0),Math.min(Number(el.max||Infinity),Number(el.value)||0)):el.value}w.postGlobal.gameGraphics=g}else delete w.postGlobal.gameGraphics;saveWorld(w);window.dispatchEvent(new Event('he-change'));status($('gameGraphicsEnabled').checked?'Configuración global del juego activa · pendiente de publicar':'Configuración global desactivada · se usan los ajustes de cada escena')}catch(e){status('Error guardando propiedades: '+e.message)}};document.querySelector('[data-tab="12"]').addEventListener('click',landscapeUI);$('landBrush').onchange=()=>{choose('Seleccionar',null,$('landBrush').value);$('landBrush').blur()};
let flattenHeight;
modeStyle.textContent+=`
#brushGrid{container-type:inline-size;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px 4px;margin:10px 0 16px}
#brushGrid section{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-column:span 5;gap:4px;padding:0;min-width:0}
#brushGrid section:nth-child(2){grid-column:span 2;grid-template-columns:repeat(2,minmax(0,1fr))}
#brushGrid section:nth-child(3){grid-column:span 3;grid-template-columns:repeat(3,minmax(0,1fr))}
#brushGrid strong{grid-column:1/-1;color:#a6b5c3;font:600 10px/1.5 system-ui;letter-spacing:.065em;text-transform:uppercase}
#brushGrid button{display:flex;flex-flow:column;justify-content:center;align-items:center;width:100%;min-width:0;min-height:44px;padding:1px 1px 4px;gap:3px;margin:0;border:1px solid #394451;border-radius:7px;background:#1a2028;color:#ced8e2;font:500 clamp(9px,3.8cqi,11px)/1.2 system-ui}
#brushGrid span{display:block;width:100%;aspect-ratio:1;border-radius:5px;background-size:500% 200%;background-repeat:no-repeat;background-image:url(data:image/webp;base64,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)}
@container (max-width:225px){#brushGrid section:first-child{grid-template-columns:repeat(3,minmax(0,1fr))}#brushGrid section:nth-child(2),#brushGrid section:nth-child(3){grid-column:span 5;grid-template-columns:repeat(3,minmax(0,1fr))}}
#brushGrid button:hover{border-color:#90b3bc}
#brushGrid button[aria-pressed=true]{border-color:#63dfce;box-shadow:0 0 0 1px #63dfce;background:#204743;color:#bbfff3}
`;

const brushMenu=$('landBrush'),brushGrid=document.createElement('div');
brushGrid.id='brushGrid';
const shortLabels=['Elevar','Hundir','Aplanar','Suavizar','Surco','Pintar','Borrar','Árboles','Objetos','Borrar','Humedad'];
let tileIndex=0;
for(const group of brushMenu.querySelectorAll('optgroup')){
 const section=document.createElement('section'),heading=document.createElement('strong');
 heading.textContent=group.label;
 section.append(heading);
 for(const option of group.children){
  const i=tileIndex++,button=document.createElement('button'),icon=document.createElement('span');
  button.type='button';button.title=option.textContent;button.dataset.brush=option.value;
  button.setAttribute('aria-label',option.textContent);
  icon.style.backgroundPosition=(i%5*25)+'% '+(i<5?0:100)+'%';
  button.append(icon,shortLabels[i]);
  button.onclick=()=>{
   if(brushMenu.value===option.value){exitMode();return}
   brushMenu.value=option.value;brushMenu.dispatchEvent(new Event('change'))
  };
  section.append(button)
 }
 brushGrid.append(section)
}
brushMenu.closest('label').after(brushGrid);
brushMenu.closest('label').style.display='none';

const ring=document.createElement('div');
ring.style.cssText='position:absolute;display:none;pointer-events:none;z-index:3;border:1.5px solid #93ffe9;box-shadow:0 0 0 1px #0009;border-radius:50%;transform:translate(-50%,-50%);background:#5ef0cf14';

modeStyle.textContent+=`
#brushGrid section:last-child{grid-column:span 5;grid-template-columns:repeat(3,minmax(0,1fr))}
#brushGrid [data-brush=rough]{grid-column:span 3;flex-direction:row;gap:12px;font-size:12px}
#brushGrid [data-brush=rough] span{width:36px;border-radius:50%;background:radial-gradient(circle at 30% 26%,white 2%,#9ad7e7 8%,#4483a0 22%,#142739 60%,#80dbe3)}
#tileList{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:8px 0;max-height:250px;overflow:auto}
#tileList button{padding:3px;display:grid;gap:4px;min-width:0;font:11px system-ui;line-height:1.2;overflow-wrap:anywhere}
#tileList .tileThumb{display:block;width:100%;aspect-ratio:1;border-radius:4px;overflow:hidden}#tileList img{width:100%;height:100%;object-fit:cover;display:block}
#tileList [aria-pressed=true],.wetPresets [aria-pressed=true]{border-color:#65ddcd;color:#abfff2;background:#18443e}
.wetPresets{display:flex;gap:3px}.wetPresets button{min-width:0;flex:1;padding:6px 2px;font:11px system-ui}
#tileFiles[hidden],#removeTile[hidden],#roughPanel[hidden],#brushMaskPanel[hidden],#paintPathSmoothLabel[hidden],#paintPathHelp[hidden]{display:none}
`;
const tileSelect=$('paintTile');
const editTile=document.createElement('button');editTile.type='button';editTile.textContent='Editar material importado';editTile.hidden=true;$('removeTile').before(editTile);
function tileSelection(){
 for(const button of $('tileList').children)button.setAttribute('aria-pressed',String(button.dataset.tile===tileSelect.value));
 $('removeTile').hidden=editTile.hidden=brushMenu.value!=='paint'||!tileSelect.value.startsWith('user-')
}
function terrainPalette(preferred=tileSelect.value){
 const t=data.find(d=>d.terrain);
 for(const o of [...tileSelect.options])if(o.value.startsWith('user-'))o.remove();
 for(const item of t?.terrainTiles||[])tileSelect.add(new Option(item.name,item.id));
 tileSelect.value=preferred;if(!tileSelect.value)tileSelect.value=':road';
 const list=$('tileList');list.replaceChildren();
 for(const o of tileSelect.options){
  if(!o.value.startsWith(':')&&!o.value.startsWith('user-'))continue;
  const btn=document.createElement('button'),c=document.createElement('span'),img=document.createElement('img');
  c.className='tileThumb';img.alt='';img.loading='lazy';img.decoding='async';btn.type='button';btn.dataset.tile=o.value;btn.title=o.text;
  const custom=t?.terrainTiles?.find(q=>q.id===o.value);if(custom)btn.title=o.text+' · '+[custom.map&&'Albedo',custom.normal&&'Normal',custom.roughnessMap&&'Roughness',custom.ao&&'AO',custom.height&&'Height'].filter(Boolean).join(' / ');
  const tile=terrainTile(o.value,t);c.style.background=tile.color;
  tile.src.then(src=>{if(src&&btn.isConnected){img.onerror=()=>img.remove();img.src=src;c.append(img)}}).catch(()=>{});
  btn.append(c,o.text);btn.onclick=()=>{tileSelect.value=o.value;tileSelection()};
  list.append(btn)
 }
 tileSelection()
}
tileSelect.onchange=tileSelection;
const pbrDialog=document.createElement('dialog');
pbrDialog.style.cssText='max-width:min(460px,90vw);max-height:85vh;overflow:auto;background:#20242a;color:#eee;border:1px solid #667;padding:16px';
pbrDialog.innerHTML='<form method="dialog" style="display:grid;gap:10px"><b>Importar material PBR del terreno</b><label>Nombre<input name="name" type="text" placeholder="Material"></label><label>Albedo / color (obligatorio)<input name="map" type="file" accept="image/png,image/jpeg,image/webp" required></label><label>Normal<input name="normal" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Relieve del mapa normal (− invierte)<input name="normalStrength" type="number" step="0.05" min="-5" max="5" value="0.8" required></label><label><input name="normalDX" type="checkbox"> Normal DirectX (invertir canal verde)</label><label>Roughness<input name="roughnessMap" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Ambient occlusion<input name="ao" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Height / desplazamiento<input name="height" type="file" accept="image/png,image/jpeg,image/webp"></label><small>Hasta 2048 px. Los mapas ausentes usan valores neutros; Height mejora las mezclas con calidad de escritorio.</small><output name="message"></output><div style="display:flex;gap:8px"><button type="button" name="cancel">Cancelar</button><button type="submit" class="primary">Importar material</button></div></form>';
document.body.append(pbrDialog);
const pbrForm=pbrDialog.querySelector('form'),pbrFields=pbrForm.elements;let editingTile=null;
function showTerrainMaterial(id=null){
 const t=data.find(d=>d.terrain);if(!t||visualSource(t))return status('Selecciona una escena con terreno generado');
 pbrForm.reset();editingTile=t.terrainTiles?.find(q=>q.id===id)||null;
 pbrFields.map.required=!editingTile;pbrFields.name.value=editingTile?.name||'';pbrFields.normalDX.checked=!!editingTile?.normalDX;pbrFields.normalStrength.value=editingTile?.normalStrength??.8;
 pbrFields.message.textContent=editingTile?'Selecciona solo los mapas que deseas sustituir. Se conservan los trazos.':'';
 pbrDialog.showModal();
}
$('addTile').onclick=()=>showTerrainMaterial();
editTile.onclick=()=>showTerrainMaterial(tileSelect.value);
pbrFields.cancel.onclick=()=>pbrDialog.close();
pbrForm.onsubmit=async e=>{
 e.preventDefault();const t=data.find(d=>d.terrain);if(!t||visualSource(t))return status('Selecciona una escena con terreno generado');
 const button=pbrForm.querySelector('[type=submit]');button.disabled=true;pbrFields.cancel.disabled=true;
 try{
  const map=pbrFields.map.files[0],item={...(editingTile||{id:'user-'+uid(),roughness:.9,normalStrength:.8}),name:pbrFields.name.value.trim()||editingTile?.name||map?.name.replace(/\.[^.]+$/,'')||'Material',normalDX:pbrFields.normalDX.checked,normalStrength:pbrFields.normalStrength.valueAsNumber};
  for(const key of ['map','normal','roughnessMap','ao','height']){
   const file=pbrFields[key].files[0];if(!file)continue;
   pbrFields.message.textContent='Importando '+key+'…';const result=await importMaterialMap(file,key);
   item[key]=result.ref;if(key==='map')item.aspect=result.aspect;
  }
  if(!data.includes(t))throw Error('La escena ha cambiado');
  checkpoint();
  t.terrainTiles=editingTile?t.terrainTiles.map(q=>q.id===item.id?item:q):[...(t.terrainTiles||[]),item];
  if(editingTile&&meshes.has(t.id))updateGround(t,meshes.get(t.id),true);
  terrainPalette(item.id);pbrDialog.close();
  status('Material PBR añadido · Guarda el proyecto para conservarlo');
 }catch(err){pbrFields.message.textContent=err.message}finally{button.disabled=false;pbrFields.cancel.disabled=false}
};
$('tileFiles').onchange=async e=>{
 const files=[...e.target.files];e.target.value='';const t=data.find(d=>d.terrain);
 if(!t||visualSource(t))return status('Selecciona una escena con terreno generado');
 try{
  const incoming=[];
  for(const file of files){const result=await importMaterialMap(file,'map');incoming.push({id:'user-'+uid(),name:file.name.replace(/\.[^.]+$/,''),map:result.ref,aspect:result.aspect})}
  if(!incoming.length||!data.includes(t))return;
  checkpoint();(t.terrainTiles??=[]).push(...incoming);terrainPalette(incoming[0].id);status('Texturas añadidas · '+incoming.length+' · Guarda el proyecto');
 }catch(err){status(err.message)}
};
$('removeTile').onclick=()=>{
 const t=data.find(d=>d.terrain),id=tileSelect.value;
 if(!t||!id.startsWith('user-'))return;
 if(t.paintLayers?.some(v=>v.id===id))return status('Esta textura se usa en los trazos del terreno');
 checkpoint();t.terrainTiles=t.terrainTiles.filter(v=>v.id!==id);terrainPalette()
};
function syncWet(){
 const value=Number($('roughLevel').value);$('roughValue').textContent=value.toFixed(2);
 for(const b of $('roughPanel').querySelectorAll('[data-wet]'))b.setAttribute('aria-pressed',String(Number(b.dataset.wet)===value))
}
for(const b of $('roughPanel').querySelectorAll('[data-wet]'))b.onclick=()=>{$('roughLevel').value=b.dataset.wet;syncWet()};
$('roughLevel').oninput=syncWet;syncWet();

const brushMaskSelect=$('brushMask');
const paintBackend=$('paintBackend');paintBackend.textContent=forceEditorWebGL?'Probar editor WebGPU':'Probar editor WebGL 2';
paintBackend.onclick=()=>{
 finishBrush();if(!save())return;
 const url=new URL(location.href);if(forceEditorWebGL)url.searchParams.delete('backend');else url.searchParams.set('backend','webgl');url.searchParams.delete('safe');url.searchParams.set('v','6574');location.href=url.href;
};

$('paintDiagnostics').onclick=()=>{
 const t=data.find(d=>d.terrain),root=t&&meshes.get(t.id),report=JSON.stringify({studio:'0.66.00',backend:renderer.backend?.isWebGPUBackend?'WebGPU':'WebGL',brush:$('landBrush').value,terrain:terrainPaintDiagnostics(root)},null,2);
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(report).then(()=>status('Diagnóstico de pintura copiado')).catch(()=>prompt('Copia el diagnóstico de pintura',report));
 else prompt('Copia el diagnóstico de pintura',report);
};

function paintStrokeUI(){
 const directional=$('landBrush').value==='paint'&&$('paintStroke').value==='path';
 $('paintPathHelp').hidden=!directional;$('paintPathSmooth').parentElement.hidden=!directional;$('paintRotation').disabled=directional;
 $('brushMaskPanel').hidden=directional||!['paint','unpaint','rough'].includes($('landBrush').value);
}
$('paintStroke').onchange=()=>{finishBrush();paintStrokeUI()};
function brushMaskPreview(){
 const c=$('brushMaskPreview'),ctx=c.getContext('2d');if(!ctx)return;
 const t=data.find(d=>d.terrain),pixels=brushPixels(brushMaskSelect.value,t?.brushMasks),im=ctx.createImageData(BRUSH_SIZE,BRUSH_SIZE);
 const hard=Math.max(0,Math.min(.95,Number($('brushEdge').value)*.95));
 const angle=Number($('brushAngle').value)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 for(let y=0;y<BRUSH_SIZE;y++)for(let x=0;x<BRUSH_SIZE;x++){
  const u=(x+.5)/BRUSH_SIZE*2-1,v=(y+.5)/BRUSH_SIZE*2-1,r=Math.hypot(u,v),xx=Math.floor((u*cos+v*sin+1)*BRUSH_SIZE/2),yy=Math.floor((-u*sin+v*cos+1)*BRUSH_SIZE/2);
  const a=pixels?(xx>=0&&yy>=0&&xx<BRUSH_SIZE&&yy<BRUSH_SIZE?pixels[yy*BRUSH_SIZE+xx]:0):255;
  const i=(y*BRUSH_SIZE+x)*4,value=Math.round(a*Math.max(0,Math.min(1,(1-r)/(1-hard))));
  im.data[i]=im.data[i+1]=im.data[i+2]=value;im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);
}
function brushMaskPalette(preferred=brushMaskSelect.value){
 const t=data.find(d=>d.terrain);
 brushMaskSelect.replaceChildren(...BUILTIN_BRUSHES.map(([id,name])=>new Option(name,id)),...(t?.brushMasks||[]).map(b=>new Option(b.name,b.id)));
 brushMaskSelect.value=preferred;if(!brushMaskSelect.value)brushMaskSelect.value='soft';
 brushMaskPreview();
}
brushMaskSelect.onchange=brushMaskPreview;$('brushAngle').addEventListener('input',brushMaskPreview);$('brushEdge').addEventListener('input',brushMaskPreview);
$('brushMaskImport').onclick=()=>$('brushMaskFile').click();
$('brushMaskFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';const t=data.find(d=>d.terrain);
 if(!file||!t||visualSource(t))return;
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))return status('Selecciona una imagen PNG, JPG o WebP');
 if((t.brushMasks?.length||0)>=16)return status('Máximo de 16 máscaras importadas por terreno');
 const url=URL.createObjectURL(file);
 try{
  const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');c.width=c.height=BRUSH_SIZE;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,BRUSH_SIZE,BRUSH_SIZE);
  const alpha=imageBrush(ctx.getImageData(0,0,BRUSH_SIZE,BRUSH_SIZE).data);
  if(!alpha.some(a=>a>0))throw Error('La máscara está vacía');
  if(!data.includes(t))return;
  checkpoint();const item={id:'alpha-'+uid(),name:file.name.replace(/\.[^.]+$/,''),alpha:encodeBrush(alpha)};
  (t.brushMasks??=[]).push(item);brushMaskPalette(item.id);status('Máscara de pincel importada · Guarda el proyecto');
 }catch(err){status(err.message)}finally{URL.revokeObjectURL(url)}
};
host.append(ring);$('brushPanel').dataset.ready='1';brushUI();
const val=(id,min,max)=>Math.max(min,Math.min(max,Number($(id).value)||0));
function brushUI(){
 for(const button of brushGrid.querySelectorAll('[data-brush]'))button.setAttribute('aria-pressed',String(button.dataset.brush===brushMenu.value));
 const kind=$('landBrush').value,distribution=['scatter','trees','erase'].includes(kind);
 ring.style.display='none';
 $('brushPanel').hidden=kind==='none';
 $('edgePanel').hidden=distribution;
 $('scatterPanel').hidden=kind!=='scatter';
 $('normalPanel').hidden=!['trees','scatter'].includes(kind);
 $('paintPanel').hidden=kind!=='paint';
 $('roughPanel').hidden=kind!=='rough';
 if(kind==='paint')terrainPalette();else $('removeTile').hidden=editTile.hidden=true;
 const opacity=['paint','unpaint','rough'].includes(kind);
 $('brushMaskPanel').hidden=!opacity;if(opacity)brushMaskPalette();paintStrokeUI();
 $('landStrength').max=opacity?1:5;
 if(opacity&&Number($('landStrength').value)>1)$('landStrength').value=1;
 $('landStrength').parentElement.hidden=kind==='erase';
 $('strengthLabel').textContent=distribution?'Densidad':opacity?'Opacidad (0–1)':'Fuerza';
 $('brushHelp').textContent=({flatten:'El primer toque fija la altura de todo el trazo.',smooth:'Pasa varias veces para reducir irregularidades.',crease:'Excava una hendidura con bordes elevados.',scatter:'Elige un objeto de la escena. El giro parte de su orientación.',paint:'Pinta materiales PBR repetibles. Ajusta la repetición en metros; la humedad se pinta por separado.',rough:'Menos rugosidad da más brillo. Usa Iluminación completa y una luz lateral para ver el efecto.',unpaint:'Recupera la superficie original.'})[kind]||'Arrastra en planta o en 3D. Deshacer revierte el último trazo.'
}
for(const [id,m] of Object.entries(catalog.materials))if(typeof m.map==='string')$('paintTile').add(new Option(m.name||id.replaceAll('_',' '),id));
$('brushStop').onclick=exitMode;
const brushRay=new T.Raycaster(),brushNDC=new T.Vector2(),cursorVertex=new T.Vector3();
const footprint=document.createElementNS('http://www.w3.org/2000/svg','svg');
footprint.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none;z-index:3;filter:drop-shadow(0 1px 1px #000)';
footprint.innerHTML='<path fill="none" stroke="#93ffe9" stroke-width="2" stroke-linejoin="round"/>';
host.append(footprint);
let hoverEvent=null,hoverFrame=0,pendingTouch=null,pathDraft=null,lastPaintUpload=-Infinity;
const pathGuide=document.createElementNS('http://www.w3.org/2000/svg','svg');
pathGuide.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;display:none';
pathGuide.innerHTML='<path fill="none" stroke="#93ffe9" stroke-width="2.5" stroke-dasharray="6 4" stroke-linecap="round" stroke-linejoin="round"/>';host.append(pathGuide);
function isDirectionalStroke(){return $('landBrush').value==='paint'&&$('paintStroke').value==='path'}
function addPathPoint(t,x,z){
 if(!pathDraft)pathDraft={terrain:t,points:[],settings:{id:tileSelect.value,meters:val('paintMeters',.25,40),r:val('landRadius',.25,30),hard:val('brushEdge',0,1),alpha:val('landStrength',.05,1)}};
 if(pathDraft.terrain!==t||pathDraft.closed)return;
 const pts=pathDraft.points,last=pts.at(-1),r=pathDraft.settings.r;
 if(last&&Math.hypot(x-last.x,z-last.z)<Math.max(.05,r*.035))return;
 if(last&&Math.hypot(x-last.x,z-last.z)>r*5){pathDraft.closed=true;return}
 if(pts.length>=4096){pathDraft.closed=true;return}
 pts.push({x,z});
 const root=meshes.get(t.id),base=root?.children.find(o=>o.userData.terrainBase);if(!base)return;
 base.updateWorldMatrix(true,false);camera.updateMatrixWorld();const b=canvas.getBoundingClientRect();
 const q=cursorVertex.set(x,terrainHeight(t,x,z),z).applyMatrix4(base.matrixWorld).project(camera);
 const line=(pts.length>1?pathGuide.firstChild.getAttribute('d')+' L':'M')+((q.x+1)*b.width/2).toFixed(1)+' '+((1-q.y)*b.height/2).toFixed(1);
 pathGuide.firstChild.setAttribute('d',line);pathGuide.style.display='block';
}
function hideBrush(){
 hoverEvent=null;ring.style.display=footprint.style.display='none'
}
function canPaint(){
 return !gpuRetryPending&&!gpuStopped&&$('landBrush').value!=='none'&&!multi3D&&!pinch&&!panMode&&!spacePan&&!panDrag&&!flyLook&&!transforming&&fingers.size<2&&(mode==='plan'||touchNav==='edit')
}
// Muestrea los dos triángulos de cada celda de PlaneGeometry, incluidos los cambios del trazo actual.
function footprintPath(mesh,x,z,r,b){
 const {width:w,height:h,widthSegments:n,heightSegments:m}=mesh.geometry.parameters;
 const pos=mesh.geometry.attributes.position;
 let path='',join=false;
 for(let k=0;k<=72;k++){
  const a=k*Math.PI/36,u=x+r*Math.cos(a),v=z+r*Math.sin(a);
  const gx=(u/w+.5)*n,gz=(v/h+.5)*m;
  if(gx<0||gx>n||gz<0||gz>m){join=false;continue}
  const i=Math.min(n-1,Math.floor(gx)),j=Math.min(m-1,Math.floor(gz)),idx=j*(n+1)+i;
  const dx=gx-i,dz=gz-j,A=pos.getY(idx),B=pos.getY(idx+1),C=pos.getY(idx+n+1),D=pos.getY(idx+n+2);
  const y=dx+dz<=1?A+(B-A)*dx+(C-A)*dz:D+(C-D)*(1-dx)+(B-D)*(1-dz);
  const q=cursorVertex.set(u,y,v).applyMatrix4(mesh.matrixWorld).project(camera);
  if(!Number.isFinite(q.z)||Math.abs(q.z)>1){join=false;continue}
  path+=(join?'L':'M')+((q.x+1)*b.width/2).toFixed(1)+' '+((1-q.y)*b.height/2).toFixed(1);join=true
 }
 return path
}
function brushPoint(e){
 const t=data.find(d=>d.terrain),root=t&&meshes.get(t.id);
 if(!root||!vpAllowed(root)||visualSource(t)){hideBrush();return null}
 const b=canvas.getBoundingClientRect(),r=val('landRadius',.25,30);
 const px=e.clientX-b.left,py=e.clientY-b.top;
 if(px<0||py<0||px>b.width||py>b.height){hideBrush();return null}
 camera.updateMatrixWorld();
 brushNDC.set(px/b.width*2-1,1-py/b.height*2);
 if(mode==='plan'){
  footprint.style.display='none';
  const size=2*r*top.zoom*b.height/(top.top-top.bottom);
  Object.assign(ring.style,{display:'block',width:size+'px',height:size+'px',left:px+'px',top:py+'px'});
  return new T.Vector3(brushNDC.x,brushNDC.y,0).unproject(top)
 }
 ring.style.display='none';
 const mesh=root.children.find(o=>o.userData.terrainBase);
 if(!mesh){hideBrush();return null}
 mesh.updateWorldMatrix(true,false);
 brushRay.setFromCamera(brushNDC,camera);
 const hit=brushRay.intersectObject(mesh,false)[0];
 if(!hit){hideBrush();return null}
 const local=mesh.worldToLocal(hit.point);
 footprint.firstChild.setAttribute('d',footprintPath(mesh,local.x,local.z,r,b));
 footprint.style.display='block';
 return local.set(local.x+t.x,0,local.z+t.z)
}
onViewport('pointerleave',hideBrush);
orbit.addEventListener('change',()=>{if(brushPointer===null&&hoverEvent)hideBrush()});
onViewport('pointermove',e=>{
 if(brushPointer!==null)return;
 if(!canPaint()||e.buttons){hideBrush();return}
 hoverEvent=e;
 if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{
  hoverFrame=0;
  if(hoverEvent&&canPaint()&&brushPointer===null)brushPoint(hoverEvent)
 })
},true);
// Multiple Pencil events can arrive before a single GPU frame. Keep every
// stroke in the scene immediately, but rasterize and upload just once per frame.
function flushTerrainPaint(force=true){
 if(!pendingTerrainPaint.size)return;
 const now=performance.now();if(!force&&now-lastPaintUpload<80)return;lastPaintUpload=now;
 for(const d of pendingTerrainPaint){
  if(data.includes(d)&&meshes.has(d.id)){const root=meshes.get(d.id);updateGround(d,root,true)}
 }
 pendingTerrainPaint.clear();
}
function paintLandscape(p){
 const t=data.find(d=>d.terrain);if(!t||visualSource(t))return;
 const r=val('landRadius',.25,30),strength=val('landStrength',.05,5),kind=$('landBrush').value,hard=val('brushEdge',0,1);
 const x=p.x-t.x,z=p.z-t.z;
 if(Math.abs(x)>t.w/2||Math.abs(z)>t.depth/2){lastBrush=null;if(pathDraft)pathDraft.closed=true;return}
 if(isDirectionalStroke()){addPathPoint(t,x,z);return}
 const dist=lastBrush?Math.hypot(p.x-lastBrush.x,p.z-lastBrush.z):0;
 const surface=['paint','unpaint','rough'].includes(kind),spacing=surface?r*2*val('brushSpacing',5,75)/100:r*.32;
 if(lastBrush&&dist<spacing*.6875)return;
 const from=lastBrush||p;lastBrush=p;
 if(['paint','unpaint','rough','raise','lower','smooth','flatten','crease'].includes(kind)){
  const paint=kind==='paint'||kind==='unpaint'||kind==='rough',steps=Math.max(1,Math.ceil(dist/spacing));
  if(flattenHeight==null)flattenHeight=terrainHeight(t,x,z);
  for(let i=1;i<=steps;i++){
   const u=from.x+(p.x-from.x)*i/steps-t.x,v=from.z+(p.z-from.z)*i/steps-t.z;
   const mask=brushMaskSelect.value||'soft',meters=val('paintMeters',.25,40),rotation=kind==='paint'?Number($('paintRotation').value):0;
   const angle=val('brushAngle',-180,180)+(Math.random()*2-1)*val('brushAngleRandom',0,180)+stampMaterialRotation(u,v,t.w,t.depth,meters,rotation);
   const stamp=mask==='soft'?{}:{mask,angle:Math.round(angle*10)/10};
   if(kind==='rough')(t.roughStrokes??=[]).push({x:u,z:v,r,hard,alpha:Math.min(strength,1),value:val('roughLevel',.04,1),...stamp});
   else if(paint)(t.paintLayers??=[]).push({x:u,z:v,r,hard,alpha:Math.min(strength,1),id:kind==='unpaint'?':clear':$('paintTile').value,meters,rotation,rotationSync:rotation!==0,...stamp});
   else sculpt(t,kind,u,v,r,strength,hard,flattenHeight)
  }
  if(paint)pendingTerrainPaint.add(t);else updateGround(t,meshes.get(t.id),false);
  if(!paint){
   const margin=r+3*Math.max(1,t.w/160,t.depth/160);
   snapLandscape({left:Math.min(from.x,p.x)-t.x-margin,right:Math.max(from.x,p.x)-t.x+margin,back:Math.min(from.z,p.z)-t.z-margin,front:Math.max(from.z,p.z)-t.z+margin})
  }
  return
 }
 function distribute(q){
  q.terrainId=t.id;q.alignGround=$('groundAlign').checked;
  q.scatterOffset=val('scatterOffset',-100,100);
  if(settle(t,q)<=val('slopeLimit',0,90))data.push(q)
 }
 if(kind==='erase'){data=data.filter(d=>!['tree','scatter'].includes(d.outdoorKind)||Math.hypot(d.x-p.x,d.z-p.z)>r)}else if(kind==='scatter'){const src=data.find(d=>d.id===$('scatterSource').value);if(!src)return;const spacing=Math.max(.05,Number($('scatterSpacing').value)||.5),lo=Math.max(.05,Number($('scatterMin').value)||1),hi=Math.max(lo,Number($('scatterMax').value)||1);for(let i=0;i<Math.ceil(strength*3);i++){const angle=Math.random()*Math.PI*2,dist=Math.sqrt(Math.random())*r,xx=p.x+Math.cos(angle)*dist,zz=p.z+Math.sin(angle)*dist;if(Math.abs(xx-t.x)>t.w/2||Math.abs(zz-t.z)>t.depth/2||data.some(d=>(d.scatterSource||d.id===src.id||d.outdoorKind==='tree')&&Math.hypot(d.x-xx,d.z-zz)<spacing))continue;const q=JSON.parse(JSON.stringify(src)),s=lo+Math.random()*(hi-lo);Object.assign(q,{id:uid(),scatterSource:src.scatterSource||src.id,outdoorKind:src.outdoorKind==='tree'?'tree':'scatter',x:xx,z:zz,w:src.w*s,h:src.h*s,depth:src.depth*s,rot:$('scatterRotate').checked?(src.rot||0)+(Math.random()*2-1)*val('yawLimit',0,180):src.rot,level:t.level||'base'});q.y=t.y+terrainHeight(t,xx-t.x,zz-t.z)+q.h/2;delete q.parentId;delete q.prefabLink;delete q.logic;distribute(q)}}else if(kind==='trees'){for(let i=0;i<Math.ceil(strength*3);i++){const angle=Math.random()*Math.PI*2,dist=Math.sqrt(Math.random())*r,xx=p.x+Math.cos(angle)*dist,zz=p.z+Math.sin(angle)*dist;if(Math.abs(xx-t.x)>t.w/2||Math.abs(zz-t.z)>t.depth/2||data.some(d=>d.outdoorKind&&Math.hypot(d.x-xx,d.z-zz)<(d.outdoorKind==='cabin'?Math.hypot(d.w,d.depth)/2+1:2)))continue;const h=6+Math.random()*7,w=3+Math.random()*2;distribute({id:uid(),type:'GLB',name:'Árbol',x:xx,z:zz,y:t.y+terrainHeight(t,xx-t.x,zz-t.z)+h/2,w,h,depth:w,rot:Math.random()*360,color:0x405737,level:'base',outdoorKind:'tree',treeType:Math.random()<.6?'pine':'broadleaf',seed:Math.floor(Math.random()*1e8),themeRole:'outdoor.tree'})}}build()}
function finishBrush(commitPath=false){
 const rebuild=brushPointer!==null&&!pendingTouch&&['raise','lower','smooth','flatten','crease'].includes($('landBrush').value);
 if(pathDraft){
  const {terrain,points,settings}=pathDraft;
  if(commitPath===true&&points.length>=2&&data.includes(terrain)){
   (terrain.paintLayers??=[]).push({...settings,path:$('paintPathSmooth').checked?smoothPath(points):points});pendingTerrainPaint.add(terrain);status('Trazo direccional aplicado');
  }
  pathDraft=null;pathGuide.style.display='none';
 }
 pendingTouch=null;brushPointer=lastBrush=null;hideBrush();flushTerrainPaint();
 if(rebuild)build()
}
onViewport('pointerdown',e=>{
 if(!canPaint()||e.button!==0||brushPointer!==null)return;
 e.stopImmediatePropagation();e.preventDefault();
 if(e.pointerType==='touch'&&$('penOnly').checked)return;
 const terrain=data.find(d=>d.terrain);
 if(!terrain||visualSource(terrain))return status('Se necesita un terreno generado sin modelo de sustitución');
 if(!meshes.has(terrain.id)||!vpAllowed(meshes.get(terrain.id)))return status('Muestra el terreno o sal del aislamiento');
 if($('landBrush').value==='paint'&&tileSelect.value.startsWith('user-')&&!terrain.terrainTiles?.some(v=>v.id===tileSelect.value))return status('Selecciona una textura del terreno');
 if(brushMaskSelect.value.startsWith('alpha-')&&!terrain.brushMasks?.some(b=>b.id===brushMaskSelect.value))brushMaskPalette('soft');
 if($('landBrush').value==='scatter'&&!$('scatterSource').value)return status('Elige el objeto de origen');
 hoverEvent=null;const p=brushPoint(e);if(!p)return;
 flattenHeight=null;brushPointer=e.pointerId;lastBrush=null;canvas.setPointerCapture(e.pointerId);
 // Esperar al arrastre o al toque completo evita pintar al iniciar el zoom.
 if(e.pointerType==='touch'){pendingTouch={x:e.clientX,y:e.clientY,p};return}
 checkpoint();paintLandscape(p)
},true);
onViewport('pointermove',e=>{
 if(brushPointer!==e.pointerId)return;
 e.stopImmediatePropagation();
 if(!canPaint()){finishBrush();return}
 if(pendingTouch){
  if(Math.hypot(e.clientX-pendingTouch.x,e.clientY-pendingTouch.y)<5)return;
  const start=pendingTouch.p;pendingTouch=null;checkpoint();paintLandscape(start)
 }
 const p=brushPoint(e);
 if(!p){lastBrush=null;if(pathDraft)pathDraft.closed=true;return}
 if(mode==='3d'&&lastBrush&&p.distanceTo(lastBrush)>val('landRadius',.25,30)*5)lastBrush=null;
 paintLandscape(p)
},true);
for(const ev of ['pointerup','pointercancel','lostpointercapture'])onViewport(ev,e=>{
 if(brushPointer!==e.pointerId)return;
 e.stopImmediatePropagation();
 if(ev==='pointerup'&&pendingTouch&&canPaint()){
  const start=pendingTouch.p;pendingTouch=null;checkpoint();paintLandscape(start)
 }
 if(ev==='pointerup'&&pathDraft&&canPaint()){const p=brushPoint(e);if(p)paintLandscape(p)}
 finishBrush(ev==='pointerup'&&canPaint())
},true);
window.addEventListener('blur',finishBrush);


const previewBases=new Map();function beginRecord(id){if(!meshes.has(id))return;window.heRecordTarget=id;choose('Seleccionar',transformMode||'translate')}function endRecord(){window.heRecordTarget=null;attachGizmo()}function capturePose(id){const root=meshes.get(id),d=data.find(v=>v.id===id);if(!root||!d)return null;return {x:root.position.x-d.x,y:root.position.y-d.y,z:root.position.z-d.z,rx:root.rotation.x*180/Math.PI-(d.rotX||0),ry:root.rotation.y*180/Math.PI-d.rot,rz:root.rotation.z*180/Math.PI-(d.rotZ||0),sx:root.scale.x,sy:root.scale.y,sz:root.scale.z}}function restorePreview(){for(const [root,b] of previewBases){root.position.copy(b.p);root.rotation.copy(b.r);root.scale.copy(b.s)}previewBases.clear()}function previewKeys(clips,t){restorePreview();for(const c of clips){if(c.a.type!=='animate'||c.at>t)continue;const root=meshes.get(c.a.target);if(!root)continue;if(!previewBases.has(root))previewBases.set(root,baseTransform(root));applyKeys(root,baseTransform(root),sampleKeys(c.a.keys||[],t-c.at))}}let timelineOwner=null;let timeline=null;function timelineRefresh(){if(window.heTimeline&&!$('timelinePanel').hidden)timeline.render()}timeline=window.heTimeline=createTimeline($('timelineContent'),{selected:()=>data.find(d=>d.id===timelineOwner),followSelection:()=>{timelineOwner=selected},actions,checkpoint,targets:()=>data.filter(d=>['GLB','Objeto','Mesa','Caja'].includes(d.type)),preview:previewKeys,restore:restorePreview,beginRecord,endRecord,capture:capturePose,changed:()=>renderLogic()});$('toggleTimeline').onclick=()=>{const p=$('timelinePanel');p.hidden=!p.hidden;if(p.hidden){timeline.stop();timelineOwner=null}else{timelineOwner=selected;timeline.render()}window.dispatchEvent(new Event('resize'))};$('closeTimeline').onclick=()=>$('toggleTimeline').click();


function frameSelected(){
 const id=window.heRecordTarget||(selected===playerRow.id?playerStart(data,post.player)?.id:selected),d=data.find(v=>v.id===id);if(!d){status('Selecciona un objeto para encuadrar');return}
 if(transforming||flyLook)return;
 const root=meshes.get(id),bounds=new T.Box3();
 if(root){root.updateWorldMatrix(true,true);bounds.setFromObject(root)}
 if(bounds.isEmpty()){const a=(d.rot||0)*Math.PI/180,ex=(Math.abs(Math.cos(a))*d.w+Math.abs(Math.sin(a))*d.depth)/2,ez=(Math.abs(Math.sin(a))*d.w+Math.abs(Math.cos(a))*d.depth)/2;bounds.min.set(d.x-ex,d.y-d.h/2,d.z-ez);bounds.max.set(d.x+ex,d.y+d.h/2,d.z+ez)}
 const c=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
 if(mode==='plan'){top.position.x=c.x;top.position.z=c.z;zoom=T.MathUtils.clamp(11/Math.max(.15,size.z,size.x*host.clientHeight/Math.max(1,host.clientWidth)),.015,32);top.zoom=zoom;top.updateProjectionMatrix();top.updateMatrixWorld(true)}
 else{const dir=perspective.position.clone().sub(orbit.target);if(dir.lengthSq()<1e-8)dir.set(1,.7,1);dir.normalize();const vf=perspective.fov*Math.PI/360,hf=Math.atan(Math.tan(vf)*perspective.aspect),radius=Math.max(.15,size.length()/2),dist=Math.max(.35,radius/Math.sin(Math.min(vf,hf))*1.2);orbit.target.copy(c);perspective.position.copy(c).addScaledVector(dir,dist);orbit.update()}
 status('Encuadrado: '+d.name)
}
$('frameSelected').onclick=frameSelected;
window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||editingText())return;if(e.code==='KeyF'||e.code==='NumpadDecimal'){e.preventDefault();frameSelected()}});

window.heHasDraft=()=>data.length>0;window.heCaptureProject=storage=>{
 const world=localWorld();
 let id=activeSceneId;
 if(!id||!world.scenes[id]){
  if(!data.length&&Object.keys(world.scenes).length)return storage;
  const name=prompt('Nombre de la escena actual',$('worldName').value||'Asilo');
  if(!name?.trim())throw Error('Captura cancelada');
  id=crypto.randomUUID();
  world.scenes[id]={name:name.trim()};
  world.initial ||=id;
 }
 const scene=world.scenes[id];
 Object.assign(scene,structuredClone({objects:data,levels,post}));
 return {...storage,'horror-world':world,'horror-active-scene':id,'horror-level':scene.objects,
  'horror-levels':scene.levels,'horror-draft-post':scene.post,'horror-custom-models':structuredClone(customModels)};
};
window.heProjectReady=true;

function setTouchNav(v){if(surfaceActive&&v!=='edit'){stopSurface();attachGizmo()}if(v!=='edit')edgeController?.cancel();finishBrush();touchNav=v;syncMode();gesture=null;clearGhost();if(v!=='edit'&&panMode)panToggle(false);orbit.touches.ONE=v==='orbit'?T.TOUCH.ROTATE:v==='pan'?T.TOUCH.PAN:null;orbit.touches.TWO=T.TOUCH.DOLLY_PAN;orbit.mouseButtons.LEFT=v==='orbit'?T.MOUSE.ROTATE:v==='pan'?T.MOUSE.PAN:null;gizmo.enabled=v==='edit'&&!panMode;for(const b of document.querySelectorAll('[data-touch-nav]'))b.classList.toggle('active',b.dataset.touchNav===v);status(v==='edit'?'Editar · Pencil o dedo':v==='orbit'?'Órbita · arrastra con un dedo':'Desplazar · arrastra con un dedo')}
for(const b of document.querySelectorAll('[data-touch-nav]'))b.onclick=()=>{if(mode!=='3d')view('3d');setTouchNav(b.dataset.touchNav)};
const navPad=document.getElementById('touchNavPad');let padPointer=null,padLast=0,padDirection=null;
function padStop(){padPointer=null;padDirection=null}
for(const b of navPad.querySelectorAll('[data-fly]')){b.addEventListener('pointerdown',e=>{e.preventDefault();if(mode!=='3d')view('3d');padPointer=e.pointerId;padDirection=b.dataset.fly;padLast=performance.now();try{b.setPointerCapture(e.pointerId)}catch{}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,padStop)}
window.addEventListener('blur',padStop);document.addEventListener('visibilitychange',padStop);
function padTick(now){if(!padDirection||mode!=='3d')return;const dt=Math.min(.05,(now-padLast)/1000);padLast=now;const v=new T.Vector3(),right=new T.Vector3();perspective.getWorldDirection(v);v.y=0;if(v.lengthSq()<.0001)v.set(0,0,-1);v.normalize();right.crossVectors(v,perspective.up).normalize();if(padDirection==='back')v.negate();else if(padDirection==='left')v.copy(right).negate();else if(padDirection==='right')v.copy(right);else if(padDirection==='up')v.set(0,1,0);else if(padDirection==='down')v.set(0,-1,0);v.multiplyScalar(dt*Number(document.getElementById('touchNavSpeed').value));perspective.position.add(v);orbit.target.add(v)}

function audioInspector(el,d){
 const panel=document.createElement('details');panel.className='matCard';const heading=document.createElement('summary');heading.textContent='Audio · '+(d.sounds?.length||0)+' sonidos';panel.append(heading);el.append(panel);
 const button=(parent,label,fn)=>{const b=document.createElement('button');b.textContent=label;b.style.width='100%';b.onclick=fn;parent.append(b);return b};
 function render(){panel.replaceChildren(heading);heading.textContent='Audio · '+(d.sounds?.length||0)+' sonidos';
 for(const a of d.sounds||[]){const card=document.createElement('details');card.className='matCard';const title=document.createElement('summary');title.textContent=(a.audioName||'Sin archivo')+' · '+(events[a.event]||a.event);card.append(title);panel.append(card);
 const set=(k,v)=>{checkpoint();a[k]=v;title.textContent=(a.audioName||'Sin archivo')+' · '+(events[a.event]||a.event)};
 const field=(k,label,def,opts)=>{const l=document.createElement('label'),i=document.createElement(opts?'select':'input');l.textContent=label;if(opts){for(const [v,n] of opts)i.add(new Option(n,v));i.value=a[k]??def}else{i.type=typeof def==='boolean'?'checkbox':'number';i.step='any';if(i.type==='checkbox')i.checked=a[k]??def;else i.value=a[k]??def}i.onchange=()=>set(k,opts?i.value:i.type==='checkbox'?i.checked:Math.max(0,Number(i.value)||0));l.append(i);card.append(l)};
 button(card,'Asignar archivo',()=>chooseClip(info=>{if(!data.includes(d)||!d.sounds.includes(a))return;checkpoint();delete a.audioData;Object.assign(a,info);title.textContent=a.audioName+' · '+(events[a.event]||a.event)},status));
 const ev={start:'Inicio',interact:'Interactuar',enter:'Entrar en zona',exit:'Salir de zona',stay:'Permanecer en zona',pickup:'Recoger',open:'Abrir',close:'Cerrar',seePlayer:'Detectar jugador',losePlayer:'Perder jugador',chaseStart:'Perseguir',chaseEnd:'Fin persecución',attackStart:'Atacar',listenStart:'Escuchar',listenEnd:'Fin escucha',light:'Alternar luz'};
 field('event','Evento','interact',Object.entries(ev));field('audioMode','Modalidad','3D',[['3D','Espacial 3D'],['Ambiental','Ambiental'],['Extradiegético','Extradiegético']]);field('audioVolume','Volumen (0–1)',.8);field('audioLoop','Bucle',false);field('audioPitch','Tono',1);field('audioFade','Fundido (s)',0);field('audioNear','Distancia plena (m)',1);field('audioFar','Alcance (m)',15);
 button(card,'Eliminar sonido',()=>{checkpoint();d.sounds=d.sounds.filter(x=>x!==a);render()});
 }
 button(panel,'+ Añadir sonido',()=>{checkpoint();(d.sounds??=[]).push({id:crypto.randomUUID(),event:'interact',audioMode:'3D',audioVolume:.8,audioLoop:false});render();panel.lastElementChild.previousElementSibling.open=true});
 }render();
}

function replaceSummary(d,matches,next){const names=new Map();for(const v of matches){const name=v.name||v.type;names.set(name,(names.get(name)||0)+1)}return 'Sustituir '+matches.length+' objeto(s) por '+next+'?\nOrigen: '+(d.name||d.type)+'\nObjetos afectados:\n'+[...names].map(([n,c])=>n+' × '+c).join('\n')+'\nSe incluyen recursos idénticos y árboles procedurales de la misma variante (pino o frondoso).'}
