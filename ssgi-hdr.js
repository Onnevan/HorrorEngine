// Adapted from Three.js r183 SSGINode.js (MIT), Copyright Three.js Authors.
// https://github.com/mrdoob/three.js/blob/r183/LICENSE
import { Matrix4, HalfFloatType, RenderTarget, Vector2, TempNode, QuadMesh, NodeMaterial, RendererUtils, MathUtils } from 'three/webgpu';
import { texture, mix, clamp, normalize, reference, Fn, NodeUpdateType, uniform, vec4, passTexture, uv, logarithmicDepthToViewZ, viewZToPerspectiveDepth, getViewPosition, screenCoordinate, float, sub, fract, dot, vec2, rand, vec3, Loop, mul, PI, cos, sin, uint, cross, acos, sign, pow, luminance, If, max, abs, Break, sqrt, HALF_PI, div, ceil, shiftRight, convertToTexture, bool, getNormalFromDepth, countOneBits, interleavedGradientNoise } from 'three/tsl';

const _quadMesh = /*@__PURE__*/ new QuadMesh();
const _size = /*@__PURE__*/ new Vector2();

// From Activision GTAO paper: https://www.activision.com/cdn/research/s2016_pbs_activision_occlusion.pptx
const _temporalRotations = [ 60, 300, 180, 240, 120, 0 ];
const _spatialOffsets = [ 0, 0.5, 0.25, 0.75 ];

let _rendererState;

/**
 * Post processing node for applying Screen Space Global Illumination (SSGI) to a scene.
 *
 * References:
 * - {@link https://github.com/cdrinmatane/SSRT3}.
 * - {@link https://cdrinmatane.github.io/posts/ssaovb-code/}.
 * - {@link https://cdrinmatane.github.io/cgspotlight-slides/ssilvb_slides.pdf}.
 *
 * The quality and performance of the effect mainly depend on `sliceCount` and `stepCount`.
 * The total number of samples taken per pixel is `sliceCount` * `stepCount` * `2`. Here are some
 * recommended presets depending on whether temporal filtering is used or not.
 *
 * With temporal filtering (recommended):
 *
 * - Low: `sliceCount` of `1`, `stepCount` of `12`.
 * - Medium: `sliceCount` of `2`, `stepCount` of `8`.
 * - High: `sliceCount` of `3`, `stepCount` of `16`.
 *
 * Use for a higher slice count if you notice temporal instabilities like flickering. Reduce the sample
 * count then to mitigate the performance lost.
 *
 * Without temporal filtering:
 *
 * - Low: `sliceCount` of `2`, `stepCount` of `6`.
 * - Medium: `sliceCount` of `3`, `stepCount` of `8`.
 * - High: `sliceCount` of `4`, `stepCount` of `12`.
 *
 * @augments TempNode
 * @three_import import { ssgi } from 'three/addons/tsl/display/SSGINode.js';
 */
class SSGINode extends TempNode {

	static get type() {

		return 'SSGINode';

	}

	/**
	 * Constructs a new SSGI node.
	 *
	 * @param {TextureNode} beautyNode - A texture node that represents the beauty or scene pass.
	 * @param {TextureNode} depthNode - A texture node that represents the scene's depth.
	 * @param {TextureNode} normalNode - A texture node that represents the scene's normals.
	 * @param {PerspectiveCamera} camera - The camera the scene is rendered with.
	 */
	constructor( beautyNode, depthNode, normalNode, camera ) {

		super( 'vec4' );

		/**
		 * A texture node that represents the beauty or scene pass.
		 *
		 * @type {TextureNode}
		 */
		this.beautyNode = beautyNode;

		/**
		 * A node that represents the scene's depth.
		 *
		 * @type {TextureNode}
		 */
		this.depthNode = depthNode;

		/**
		 * A node that represents the scene's normals. If no normals are passed to the
		 * constructor (because MRT is not available), normals can be automatically
		 * reconstructed from depth values in the shader.
		 *
		 * @type {TextureNode}
		 */
		this.normalNode = normalNode;

		/**
		 * The `updateBeforeType` is set to `NodeUpdateType.FRAME` since the node renders
		 * its effect once per frame in `updateBefore()`.
		 *
		 * @type {string}
		 * @default 'frame'
		 */
		this.updateBeforeType = NodeUpdateType.FRAME;

		/**
		 * Number of per-pixel hemisphere slices. This has a big performance cost and should be kept as low as possible.
		 * Should be in the range `[1, 4]`.
		 *
		 * @type {UniformNode<uint>}
		 * @default 1
		 */
		this.sliceCount = uniform( 1, 'uint' );

		/**
		 * Number of samples taken along one side of a given hemisphere slice. This has a big performance cost and should
		 * be kept as low as possible.  Should be in the range `[1, 32]`.
		 *
		 * @type {UniformNode<uint>}
		 * @default 12
		 */
		this.stepCount = uniform( 12, 'uint' );

		/**
		 * Power function applied to AO to make it appear darker/lighter. Should be in the range `[0, 4]`.
		 *
		 * @type {UniformNode<float>}
		 * @default 1
		 */
		this.aoIntensity = uniform( 1, 'float' );

		/**
		 * Intensity of the indirect diffuse light. Should be in the range `[0, 100]`.
		 *
		 * @type {UniformNode<float>}
		 * @default 10
		 */
		this.giIntensity = uniform( 10, 'float' );

		/**
		 * Effective sampling radius in world space. AO and GI can only have influence within that radius.
		 * Should be in the range `[1, 25]`.
		 *
		 * @type {UniformNode<float>}
		 * @default 12
		 */
		this.radius = uniform( 12, 'float' );

		/**
		 * Makes the sample distance in screen space instead of world-space (helps having more detail up close).
		 *
		 * @type {UniformNode<bool>}
		 * @default false
		 */
		this.useScreenSpaceSampling = uniform( true, 'bool' );

		/**
		 * Controls samples distribution. It's an exponent applied at each step get increasing step size over the distance.
		 * Should be in the range `[1, 3]`.
		 *
		 * @type {UniformNode<float>}
		 * @default 2
		 */
		this.expFactor = uniform( 2, 'float' );

		/**
		 * Constant thickness value of objects on the screen in world units. Allows light to pass behind surfaces past that thickness value.
		 * Should be in the range `[0.01, 10]`.
		 *
		 * @type {UniformNode<float>}
		 * @default 1
		 */
		this.thickness = uniform( 1, 'float' );

		/**
		 * Whether to increase thickness linearly over distance or not (avoid losing detail over the distance).
		 *
		 * @type {UniformNode<bool>}
		 * @default false
		 */
		this.useLinearThickness = uniform( false, 'bool' );

		/**
		 * How much light backface surfaces emit.
		 * Should be in the range `[0, 1]`.
		 *
		 * @type {UniformNode<float>}
		 * @default 0
		 */
		this.backfaceLighting = uniform( 0, 'float' );

		/**
		 * Whether to use temporal filtering or not. Setting this property to
		 * `true` requires the usage of `TRAANode`. This will help to reduce noise
		 * although it introduces typical TAA artifacts like ghosting and temporal
		 * instabilities.
		 *
		 * If setting this property to `false`, a manual denoise via `DenoiseNode`
		 * is required.
		 *
		 * @type {boolean}
		 * @default true
		 */
		this.useTemporalFiltering = true;

		// private uniforms

		/**
		 * The resolution of the effect.
		 *
		 * @private
		 * @type {UniformNode<vec2>}
		 */
		this._resolution = uniform( new Vector2() );this.resolutionScale=1;

		/**
		 * Used to compute the effective step radius when viewSpaceSampling is `false`.
		 *
		 * @private
		 * @type {UniformNode<vec2>}
		 */
		this._halfProjScale = uniform( 1 );

		/**
		 * Temporal direction that influences the rotation angle for each slice.
		 *
		 * @private
		 * @type {UniformNode<float>}
		 */
		this._temporalDirection = uniform( 0 );

		/**
		 * Temporal offset added to the initial ray step.
		 *
		 * @private
		 * @type {UniformNode<float>}
		 */
		this._temporalOffset = uniform( 0 );

		/**
		 * Represents the projection matrix of the scene's camera.
		 *
		 * @private
		 * @type {UniformNode<mat4>}
		 */
		this._cameraProjectionMatrix = uniform( camera.projectionMatrix );

		/**
		 * Represents the inverse projection matrix of the scene's camera.
		 *
		 * @private
		 * @type {UniformNode<mat4>}
		 */
		this._cameraProjectionMatrixInverse = uniform( camera.projectionMatrixInverse );

		/**
		 * Represents the near value of the scene's camera.
		 *
		 * @private
		 * @type {ReferenceNode<float>}
		 */
		this._cameraNear = reference( 'near', 'float', camera );

		/**
		 * Represents the far value of the scene's camera.
		 *
		 * @private
		 * @type {ReferenceNode<float>}
		 */
		this._cameraFar = reference( 'far', 'float', camera );

		/**
		 * A reference to the scene's camera.
		 *
		 * @private
		 * @type {PerspectiveCamera}
		 */
		this._camera = camera;

		/**
		 * The render target the GI is rendered into.
		 *
		 * @private
		 * @type {RenderTarget}
		 */
		this._ssgiRenderTarget = new RenderTarget( 1, 1, { depthBuffer: false, type: HalfFloatType } );
		this._ssgiRenderTarget.texture.name = 'SSGI';

		/**
		 * The material that is used to render the effect.
		 *
		 * @private
		 * @type {NodeMaterial}
		 */
		this._material = new NodeMaterial();
		this._material.name = 'SSGI';
		this.denoiseEnabled = false;
		this.denoiseRadius = uniform( 2 );
		this.denoiseStrength = uniform( 1 );
		this._filterTargets = [0,1].map(()=>new RenderTarget(1,1,{depthBuffer:false,type:HalfFloatType}));
		this._filterMaterials = [0,1].map(()=>new NodeMaterial());
		this.filterCPU = 0;
		this.temporalEnabled=false;this._historyValid=uniform(0);this._historyReady=false;this._previousViewProjection=new Matrix4();this._previousView=new Matrix4();this._reproject=uniform(new Matrix4());this._previousFromCurrent=uniform(new Matrix4());this._history=new RenderTarget(1,1,{depthBuffer:false,type:HalfFloatType});this._temporalMaterials=[0,1,2,3,4].map(()=>new NodeMaterial());this._spatialTarget=new RenderTarget(1,1,{depthBuffer:false,type:HalfFloatType});this._historyIndex=0;this._moments=[0,1].map(()=>new RenderTarget(1,1,{depthBuffer:false,type:HalfFloatType}));this._momentMaterials=[0,1].map(()=>new NodeMaterial());this._historySignature='';

		/**
		 * The result of the effect is represented as a separate texture node.
		 *
		 * @private
		 * @type {PassTextureNode}
		 */
		this._textureNode = passTexture( this, this._ssgiRenderTarget.texture );

	}

	/**
	 * Returns the result of the effect as a texture node.
	 *
	 * @return {PassTextureNode} A texture node that represents the result of the effect.
	 */
	getTextureNode() {

		return this._textureNode;

	}

	/**
	 * Sets the size of the effect.
	 *
	 * @param {number} width - The width of the effect.
	 * @param {number} height - The height of the effect.
	 */
	setSize( width, height ) {

		this._resolution.value.set( width, height );
		this._ssgiRenderTarget.setSize( width, height );

		this._halfProjScale.value = height / ( Math.tan( this._camera.fov * MathUtils.DEG2RAD * 0.5 ) * 2 ) * 0.5;

	}

	/**
	 * This method is used to render the effect once per frame.
	 *
	 * @param {NodeFrame} frame - The current node frame.
	 */
	updateBefore( frame ) {

		const { renderer } = frame;

		_rendererState = RendererUtils.resetRendererState( renderer, _rendererState );

		//

		const size = renderer.getDrawingBufferSize( _size );size.set(Math.max(1,Math.round(size.width*this.resolutionScale)),Math.max(1,Math.round(size.height*this.resolutionScale)));
		this.setSize( size.width, size.height );

		// update temporal uniforms

		if ( this.useTemporalFiltering === true || this.temporalEnabled ) {

			const frameId = frame.frameId;

			this._temporalDirection.value = this.temporalEnabled ? (frameId*.61803398875)%1 : _temporalRotations[ frameId % 6 ] / 360;
			this._temporalOffset.value = this.temporalEnabled ? (frameId*.754877666)%1 : _spatialOffsets[ frameId % 4 ];

		} else {

			this._temporalDirection.value = 1;
			this._temporalOffset.value = 1;

		}

		//

		_quadMesh.material = this._material;
		_quadMesh.name = 'SSGI';

		// clear

		renderer.setClearColor( 0x000000, 1 );

		// gi

		const temporal=this.temporalEnabled;
		const filtering = !temporal && this.denoiseEnabled && this.denoiseStrength.value > 0;
		const signature=[size.width,size.height,this.radius.value,this.giIntensity.value,this.sliceCount.value,this.stepCount.value,this.useScreenSpaceSampling.value].join(':');
		if(signature!==this._historySignature||!temporal)this._historyReady=false;
		this._historySignature=signature;
		if(temporal){this._history.setSize(size.width,size.height);this._spatialTarget.setSize(size.width,size.height);for(const t of this._moments)t.setSize(size.width,size.height);this._historyValid.value=this._historyReady?1:0;this._reproject.value.multiplyMatrices(this._previousViewProjection,this._camera.matrixWorld);this._previousFromCurrent.value.multiplyMatrices(this._previousView,this._camera.matrixWorld);}
		renderer.setRenderTarget( (filtering||temporal) ? this._filterTargets[0] : this._ssgiRenderTarget );
		if(filtering||temporal){for(const target of this._filterTargets)target.setSize(size.width,size.height);}
		_quadMesh.render( renderer );
		this.filterCPU=0;
		if(filtering){const start=performance.now();for(let i=0;i<2;i++){_quadMesh.material=this._filterMaterials[i];_quadMesh.name=i?'GI bilateral Y':'GI bilateral X';renderer.setRenderTarget(i?this._ssgiRenderTarget:this._filterTargets[1]);_quadMesh.render(renderer);}this.filterCPU=performance.now()-start;}

		if(temporal){const start=performance.now();const index=this._historyIndex;const write=index?this._history:this._filterTargets[1];const materials=[this._temporalMaterials[index],this._temporalMaterials[2+index],this._temporalMaterials[4]];for(let i=0;i<3;i++){_quadMesh.material=materials[i];_quadMesh.name=['GI temporal resolve','GI atrous 1','GI atrous 2'][i];renderer.setRenderTarget([write,this._spatialTarget,this._ssgiRenderTarget][i]);_quadMesh.render(renderer);if(i===0){_quadMesh.material=this._momentMaterials[index];_quadMesh.name='GI temporal moments';renderer.setRenderTarget(this._moments[index]);_quadMesh.render(renderer);}}this._historyIndex=1-index;this._previousView.copy(this._camera.matrixWorldInverse);this._previousViewProjection.multiplyMatrices(this._camera.projectionMatrix,this._camera.matrixWorldInverse);this._historyReady=true;this.filterCPU=performance.now()-start;}
		// restore

		RendererUtils.restoreRendererState( renderer, _rendererState );

	}

	/**
	 * This method is used to setup the effect's TSL code.
	 *
	 * @param {NodeBuilder} builder - The current node builder.
	 * @return {PassTextureNode}
	 */
	setup( builder ) {

		const uvNode = uv();
		const MAX_RAY = uint( 32 );
		const globalOccludedBitfield = uint( 0 );

		const sampleDepth = ( uv ) => {

			const depth = this.depthNode.sample( uv ).r;

			if ( builder.renderer.logarithmicDepthBuffer === true ) {

				const viewZ = logarithmicDepthToViewZ( depth, this._cameraNear, this._cameraFar );

				return viewZToPerspectiveDepth( viewZ, this._cameraNear, this._cameraFar );

			}

			return depth;

		};

		const sampleNormal = ( uv ) => ( this.normalNode !== null ) ? this.normalNode.sample( uv ).rgb.normalize() : getNormalFromDepth( uv, this.depthNode.value, this._cameraProjectionMatrixInverse );
		const sampleBeauty = ( uv ) => this.beautyNode.sample( uv );

		// From Activision GTAO paper: https://www.activision.com/cdn/research/s2016_pbs_activision_occlusion.pptx

		const spatialOffsets = Fn( ( [ position ] ) => {

			return float( 0.25 ).mul( sub( position.y, position.x ).bitAnd( 3 ) );

		} ).setLayout( {
			name: 'spatialOffsets',
			type: 'float',
			inputs: [
				{ name: 'position', type: 'vec2' }
			]
		} );

		const GTAOFastAcos = Fn( ( [ value ] ) => {

			const outVal = abs( value ).mul( float( - 0.156583 ) ).add( HALF_PI );
			outVal.mulAssign( sqrt( abs( value ).oneMinus() ) );

			const x = value.x.greaterThanEqual( 0 ).select( outVal.x, PI.sub( outVal.x ) );
			const y = value.y.greaterThanEqual( 0 ).select( outVal.y, PI.sub( outVal.y ) );

			return vec2( x, y );

		} ).setLayout( {
			name: 'GTAOFastAcos',
			type: 'vec2',
			inputs: [
				{ name: 'value', type: 'vec2' }
			]
		} );

		const horizonSampling = Fn( ( [ directionIsRight, RADIUS, viewPosition, slideDirTexelSize, initialRayStep, uvNode, viewDir, viewNormal, n ] ) => {

			const STEP_COUNT = this.stepCount.toConst();
			const EXP_FACTOR = this.expFactor.toConst();
			const THICKNESS = this.thickness.toConst();
			const BACKFACE_LIGHTING = this.backfaceLighting.toConst();

			const stepRadius = float( 0 );

			If( this.useScreenSpaceSampling.equal( true ), () => {

				stepRadius.assign( RADIUS.mul( this._resolution.x.div( 2 ) ).div( float( 16 ) ) ); // SSRT3 has a bug where stepRadius is divided by STEP_COUNT twice; fix here

			} ).Else( () => {

				// Project the world-space radius into pixels using the full focal scale.
				stepRadius.assign( max( RADIUS.mul( this._halfProjScale ).mul( 2 ).div( viewPosition.z.negate().max( 0.001 ) ), float( STEP_COUNT ) ) ); // Port note: viewZ is negative so a negate is required

			} );

			stepRadius.divAssign( float( STEP_COUNT ).add( 1 ) );
			const radiusVS = max( 1, float( STEP_COUNT.sub( 1 ) ) ).mul( stepRadius );
			const uvDirection = directionIsRight.equal( true ).select( vec2( 1, - 1 ), vec2( - 1, 1 ) ); // Port note: Because of different uv conventions, uv-y has a different sign
			const samplingDirection = directionIsRight.equal( true ).select( 1, - 1 );

			const color = vec3( 0 );

			const lastSampleViewPosition = vec3( viewPosition ).toVar();

			Loop( { start: uint( 0 ), end: STEP_COUNT, type: 'uint', condition: '<' }, ( { i } ) => {

				const offset = pow( abs( mul( stepRadius, float( i ).add( initialRayStep ) ).div( radiusVS ) ), EXP_FACTOR ).mul( radiusVS ).toConst();
				const uvOffset = slideDirTexelSize.mul( max( offset, float( i ).add( 1 ) ) ).toConst();
				const sampleUV = uvNode.add( uvOffset.mul( uvDirection ) ).toConst();

				If( sampleUV.x.lessThanEqual( 0 ).or( sampleUV.y.lessThanEqual( 0 ) ).or( sampleUV.x.greaterThanEqual( 1 ) ).or( sampleUV.y.greaterThanEqual( 1 ) ), () => {

					Break();

				} );

				const sampleViewPosition = getViewPosition( sampleUV, sampleDepth( sampleUV ), this._cameraProjectionMatrixInverse ).toConst();
				const sampleDelta = sampleViewPosition.sub( viewPosition ).toConst();
				// World mode rejects samples beyond the 3D radius, avoiding distant depth discontinuities.
				If( this.useScreenSpaceSampling.equal( true ).or( dot( sampleDelta, sampleDelta ).lessThanEqual( RADIUS.mul( RADIUS ) ) ), () => {
				const pixelToSample = sampleDelta.normalize().toConst();
				const linearThicknessMultiplier = this.useLinearThickness.equal( true ).select( sampleViewPosition.z.negate().div( this._cameraFar ).clamp().mul( 100 ), float( 1 ) );
				const pixelToSampleBackface = normalize( sampleViewPosition.sub( linearThicknessMultiplier.mul( viewDir ).mul( THICKNESS ) ).sub( viewPosition ) );

				let frontBackHorizon = vec2( dot( pixelToSample, viewDir ), dot( pixelToSampleBackface, viewDir ) );
				frontBackHorizon = GTAOFastAcos( clamp( frontBackHorizon, - 1, 1 ) );
				frontBackHorizon = clamp( div( mul( samplingDirection, frontBackHorizon.negate() ).sub( n.sub( HALF_PI ) ), PI ) ); // Port note: subtract half pi instead of adding it
				frontBackHorizon = directionIsRight.equal( true ).select( frontBackHorizon.yx, frontBackHorizon.xy ); // Front/Back get inverted depending on angle

				// inline ComputeOccludedBitfield() for easier debugging

				const minHorizon = frontBackHorizon.x.toConst();
				const maxHorizon = frontBackHorizon.y.toConst();

				const startHorizonInt = uint( frontBackHorizon.mul( float( MAX_RAY ) ) ).toConst();
				const angleHorizonInt = uint( ceil( maxHorizon.sub( minHorizon ).mul( float( MAX_RAY ) ) ) ).toConst();
				const angleHorizonBitfield = angleHorizonInt.greaterThan( uint( 0 ) ).select( uint( shiftRight( uint( 0xFFFFFFFF ), uint( 32 ).sub( MAX_RAY ).add( MAX_RAY.sub( angleHorizonInt ) ) ) ), uint( 0 ) ).toConst();
				let currentOccludedBitfield = angleHorizonBitfield.shiftLeft( startHorizonInt );
				currentOccludedBitfield = currentOccludedBitfield.bitAnd( globalOccludedBitfield.bitNot() );

				globalOccludedBitfield.assign( globalOccludedBitfield.bitOr( currentOccludedBitfield ) );
				const numOccludedZones = countOneBits( currentOccludedBitfield );

				//

				If( numOccludedZones.greaterThan( 0 ), () => { // If a ray hit the sample, that sample is visible from shading point

					const lightColor = sampleBeauty( sampleUV );

					If( luminance( lightColor ).greaterThan( 0.00001 ), () => { // Continue if there is light at that location (intensity > 0)

						const lightDirectionVS = normalize( pixelToSample );
						const normalDotLightDirection = clamp( dot( viewNormal, lightDirectionVS ) );

						If( normalDotLightDirection.greaterThan( 0.001 ), () => { // Continue if light is facing surface normal

							const lightNormalVS = sampleNormal( sampleUV );

							// Intensity of outgoing light in the direction of the shading point

							let lightNormalDotLightDirection = dot( lightNormalVS, lightDirectionVS.negate() );

							const d = sign( lightNormalDotLightDirection ).lessThan( 0 ).select( abs( lightNormalDotLightDirection ).mul( BACKFACE_LIGHTING ), abs( lightNormalDotLightDirection ) );
							lightNormalDotLightDirection = BACKFACE_LIGHTING.greaterThan( 0 ).and( dot( lightNormalVS, viewDir ).greaterThan( 0 ) ).select( d, clamp( lightNormalDotLightDirection ) );

							color.rgb.addAssign( float( numOccludedZones ).div( float( MAX_RAY ) ).mul( lightColor ).mul( normalDotLightDirection ).mul( lightNormalDotLightDirection ) );

						} );

					} );

				} );

					} ); // end world-distance rejection

				lastSampleViewPosition.assign( sampleViewPosition );

			} );

			return vec3( color );

		} );

		const gi = Fn( () => {

			const depth = sampleDepth( uvNode ).toVar();

			depth.greaterThanEqual( 1.0 ).discard();

			const viewPosition = getViewPosition( uvNode, depth, this._cameraProjectionMatrixInverse ).toVar();
			const viewNormal = sampleNormal( uvNode ).toVar();
			const viewDir = normalize( viewPosition.xyz.negate() ).toVar();

			//

			const noiseOffset = spatialOffsets( screenCoordinate );
			const noiseDirection = interleavedGradientNoise( screenCoordinate );
			// Stable spatial scramble; the low-discrepancy temporal offset advances the sequence.
			const initialRayStep = fract( noiseOffset.add( this._temporalOffset ).add( rand( uvNode.mul( 2 ).sub( 1 ) ) ) );

			const ao = float( 0 );
			const color = vec3( 0 );

			const ROTATION_COUNT = this.sliceCount.toConst();
			const AO_INTENSITY = this.aoIntensity.toConst();
			const GI_INTENSITY = this.giIntensity.toConst();
			const RADIUS = this.radius.toConst();

			Loop( { start: uint( 0 ), end: ROTATION_COUNT, type: 'uint', condition: '<' }, ( { i } ) => {

				const rotationAngle = mul( float( i ).add( noiseDirection ).add( this._temporalDirection ), PI.div( float( ROTATION_COUNT ) ) ).toConst();
				const sliceDir = vec3( vec2( cos( rotationAngle ), sin( rotationAngle ) ), 0 ).toConst();
				const slideDirTexelSize = sliceDir.xy.mul( float( 1 ).div( this._resolution ) ).toConst();

				const planeNormal = normalize( cross( sliceDir, viewDir ) ).toConst();
				const tangent = cross( viewDir, planeNormal ).toConst();
				const projectedNormal = viewNormal.sub( planeNormal.mul( dot( viewNormal, planeNormal ) ) ).toConst();
				const projectedNormalNormalized = normalize( projectedNormal ).toConst();

				const cos_n = clamp( dot( projectedNormalNormalized, viewDir ), - 1, 1 ).toConst();
				const n = sign( dot( projectedNormal, tangent ) ).negate().mul( acos( cos_n ) ).toConst();

				globalOccludedBitfield.assign( 0 );

				color.addAssign( horizonSampling( bool( true ), RADIUS, viewPosition, slideDirTexelSize, initialRayStep, uvNode, viewDir, viewNormal, n ) );
				color.addAssign( horizonSampling( bool( false ), RADIUS, viewPosition, slideDirTexelSize, initialRayStep, uvNode, viewDir, viewNormal, n ) );

				ao.addAssign( float( countOneBits( globalOccludedBitfield ) ).div( float( MAX_RAY ) ) );

			} );

			ao.divAssign( float( ROTATION_COUNT ) );
			ao.assign( pow( ao.clamp().oneMinus(), AO_INTENSITY ).clamp() );

			color.divAssign( float( ROTATION_COUNT ) );
			color.mulAssign( GI_INTENSITY );

			// scale color based on luminance

			const maxLuminance = float( 7 ).toConst(); // 7 represent a HDR luminance value
			const currentLuminance = luminance( color );

			const scale = currentLuminance.greaterThan( maxLuminance ).select( maxLuminance.div( currentLuminance ), float( 1 ) );
			color.mulAssign( scale );

			return vec4( color, ao );

		} );

		this._material.fragmentNode = gi().context( builder.getSharedContext() );
		this._material.needsUpdate = true;
		// Two independent HDR passes; alpha (AO) is copied from the original center.
		for(let axis=0;axis<2;axis++){
		 const input=texture(this._filterTargets[axis].texture), raw=texture(this._filterTargets[0].texture);
		 const filter=Fn(()=>{
		  const p=uv(), center=input.sample(p).toVar(), z=sampleDepth(p).toVar(), n=sampleNormal(p).toVar();
		  const position=getViewPosition(p,z,this._cameraProjectionMatrixInverse).toVar();
		  const sum=center.rgb.mul(6).toVar(), weights=float(6).toVar();
		  If(z.lessThan(1),()=>{
		   for(const k of [-2,-1,1,2]){
		    const q=p.add(vec2(axis?0:k,axis?k:0).mul(this.denoiseRadius.mul(.5)).div(this._resolution)).clamp(0,1).toVar();
		    const d=sampleDepth(q).toVar();
		    If(d.lessThan(1),()=>{
		     const delta=getViewPosition(q,d,this._cameraProjectionMatrixInverse).sub(position);
		     const dw=float(1).sub(abs(dot(delta,n)).div(max(.025,abs(position.z).mul(.006)))).clamp(0,1);
		     const nw=dot(n,sampleNormal(q)).clamp(0,1);
		     const w=dw.mul(dw).mul(nw.mul(nw).mul(nw).mul(nw)).mul(Math.abs(k)===1?4:1).toVar();
		     sum.addAssign(input.sample(q).rgb.mul(w));weights.addAssign(w);
		    });
		   }
		  });
		  const filtered=sum.div(weights);
		  return vec4(axis?mix(raw.sample(p).rgb,filtered,this.denoiseStrength):filtered,center.a);
		 });
		 this._filterMaterials[axis].fragmentNode=filter().context(builder.getSharedContext());
		 this._filterMaterials[axis].needsUpdate=true;
		}

		//

        // History alpha stores linear view depth, never AO. Output restores current AO.
        const current=texture(this._filterTargets[0].texture);
        for(let index=0;index<2;index++){
        const history=texture(index?this._filterTargets[1].texture:this._history.texture),previousMoments=texture(this._moments[1-index].texture);
        const temporalResolve=Fn(()=>{
          const p=uv(),z=sampleDepth(p).toVar(),raw=current.sample(p).toVar(),result=raw.rgb.toVar();
          const pos=getViewPosition(p,z,this._cameraProjectionMatrixInverse).toVar();
          const clip=this._reproject.mul(vec4(pos,1)).toVar();
          const oldDepth=this._previousFromCurrent.mul(vec4(pos,1)).z.negate().toVar();
          If(this._historyValid.greaterThan(0).and(z.lessThan(1)).and(clip.w.greaterThan(.001)),()=>{
            const ndc=clip.xy.div(clip.w),q=vec2(ndc.x.mul(.5).add(.5),float(.5).sub(ndc.y.mul(.5))).toVar();
            If(q.x.greaterThan(0).and(q.x.lessThan(1)).and(q.y.greaterThan(0)).and(q.y.lessThan(1)),()=>{
              const h=history.sample(q).toVar();
              If(abs(h.a.sub(oldDepth)).lessThan(max(.04,oldDepth.mul(.012))),()=>{
                const lo=raw.rgb.toVar(),hi=raw.rgb.toVar(),n=sampleNormal(p).toVar(),mean=raw.rgb.toVar(),count=float(1).toVar();
                for(const offset of [[-1,0],[1,0],[0,-1],[0,1]]){
                  const s=p.add(vec2(...offset).div(this._resolution)).clamp(0,1).toVar();
                  const sd=sampleDepth(s).toVar();
                  If(sd.lessThan(1).and(dot(n,sampleNormal(s)).greaterThan(.8)),()=>{
                    const delta=getViewPosition(s,sd,this._cameraProjectionMatrixInverse).sub(pos);
                    If(abs(dot(delta,n)).lessThan(max(.025,abs(pos.z).mul(.006))),()=>{
                      const rgb=current.sample(s).rgb;lo.assign(lo.min(rgb));hi.assign(hi.max(rgb));mean.addAssign(rgb);count.addAssign(1);
                    });
                  });
                }
                const margin=hi.sub(lo).mul(.15).add(.005);
                const bounded=h.rgb.clamp(lo.sub(margin).max(0),hi.add(margin));
                const change=abs(luminance(h.rgb).sub(luminance(bounded)));
                const average=mean.div(count);const span=luminance(hi.sub(lo)).max(.005);const disagreement=abs(luminance(h.rgb).sub(luminance(average)));const confidence=float(1).sub(disagreement.div(span.mul(1.5).add(.025))).clamp(0,1);const moments=previousMoments.sample(q).toVar();const sigma=sqrt(moments.g.sub(moments.r.mul(moments.r)).max(0));const response=abs(luminance(average).sub(moments.r)).div(sigma.mul(3).add(span.mul(.5)).add(.035));const reactive=float(1).sub(response.sub(1).clamp(0,1)).mul(.85).add(.15);const weight=mix(float(.55),float(.96),confidence).mul(float(1).sub(change.div(luminance(hi).add(.05))).clamp(0,1)).mul(reactive);
                result.assign(mix(raw.rgb,bounded,weight));
              });
            });
          });
          return vec4(result,z.lessThan(1).select(pos.z.negate(),float(0)));
        });
        this._temporalMaterials[index].fragmentNode=temporalResolve().context(builder.getSharedContext());
        const momentResolve=Fn(()=>{
          const p=uv(),z=sampleDepth(p).toVar(),l=luminance(current.sample(p).rgb).toVar(),result=vec2(l,l.mul(l)).toVar();
          const pos=getViewPosition(p,z,this._cameraProjectionMatrixInverse).toVar(),clip=this._reproject.mul(vec4(pos,1)).toVar();
          const oldDepth=this._previousFromCurrent.mul(vec4(pos,1)).z.negate().toVar();
          If(this._historyValid.greaterThan(0).and(z.lessThan(1)).and(clip.w.greaterThan(.001)),()=>{
            const ndc=clip.xy.div(clip.w),q=vec2(ndc.x.mul(.5).add(.5),float(.5).sub(ndc.y.mul(.5))).toVar();
            If(q.x.greaterThan(0).and(q.x.lessThan(1)).and(q.y.greaterThan(0)).and(q.y.lessThan(1)),()=>{
              const h=history.sample(q).toVar(),m=previousMoments.sample(q).toVar();
              If(abs(h.a.sub(oldDepth)).lessThan(max(.04,oldDepth.mul(.012))),()=>{
                const sigma=sqrt(m.g.sub(m.r.mul(m.r)).max(0));const delta=abs(l.sub(m.r));
                const weight=mix(float(.35),float(.9),float(1).sub(delta.div(sigma.mul(4).add(.08))).clamp(0,1));result.assign(mix(result,m.rg,weight));
              });
            });
          });return vec4(result,0,1);
        });
        this._momentMaterials[index].fragmentNode=momentResolve().context(builder.getSharedContext());this._momentMaterials[index].needsUpdate=true;
        }
        // Local luminance variance guides two dilated 3x3 filters. History stays unfiltered.
        const spatialFilter=(input,step,final,moments=null)=>Fn(()=>{
          const p=uv(),center=input.sample(p).toVar(),z=sampleDepth(p).toVar(),n=sampleNormal(p).toVar();
          const pos=getViewPosition(p,z,this._cameraProjectionMatrixInverse).toVar();
          const sum=center.rgb.mul(4).toVar(),weights=float(4).toVar();
          const l=luminance(center.rgb).toVar(),m1=l.mul(4).toVar(),m2=l.mul(l).mul(4).toVar();
          const samples=[];
          If(z.lessThan(1),()=>{
            for(const [x,y] of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]){
              const q=p.add(vec2(x,y).mul(this.denoiseRadius.mul(step*.5)).div(this._resolution)).clamp(0,1).toVar();
              const d=sampleDepth(q).toVar(),rgb=input.sample(q).rgb.toVar();
              const delta=getViewPosition(q,d,this._cameraProjectionMatrixInverse).sub(pos);
              const dw=float(1).sub(abs(dot(delta,n)).div(max(.025,abs(pos.z).mul(.006)))).clamp(0,1);
              const nw=dot(n,sampleNormal(q)).clamp(0,1);
              const w=d.lessThan(1).select(dw.mul(dw).mul(nw.pow(8)).mul(x&&y?1:2),float(0)).toVar();
              const lum=luminance(rgb).toVar();
              m1.addAssign(lum.mul(w));m2.addAssign(lum.mul(lum).mul(w));weights.addAssign(w);
              samples.push({rgb,w,lum});
            }
            const avg=m1.div(weights).toVar();
            const variance=m2.div(weights).sub(avg.mul(avg)).max(0);const temporalMoment=moments?moments.sample(p).rg.toVar():null;const sigma=sqrt(temporalMoment?variance.max(temporalMoment.y.sub(temporalMoment.x.mul(temporalMoment.x)).max(0)):variance).toVar();
            const total=float(4).toVar();
            for(const {rgb,w,lum} of samples){
              const lw=float(1).div(float(1).add(abs(lum.sub(l)).div(sigma.mul(2).add(.035))));
              const weight=w.mul(lw).toVar();sum.addAssign(rgb.mul(weight));total.addAssign(weight);
            }
            weights.assign(total);
          });
          const filtered=sum.div(weights);
          return vec4(final?mix(current.sample(p).rgb,filtered,this.denoiseStrength):filtered,final?current.sample(p).a:center.a);
        })();
        for(let index=0;index<2;index++){
          const input=texture(index?this._history.texture:this._filterTargets[1].texture);
          this._temporalMaterials[2+index].fragmentNode=spatialFilter(input,1,false,texture(this._moments[index].texture)).context(builder.getSharedContext());
        }
        this._temporalMaterials[4].fragmentNode=spatialFilter(texture(this._spatialTarget.texture),2,true).context(builder.getSharedContext());
        for(const m of this._temporalMaterials)m.needsUpdate=true;
		return this._textureNode;

	}

	/**
	 * Frees internal resources. This method should be called
	 * when the effect is no longer required.
	 */
	dispose() {

		this._ssgiRenderTarget.dispose();

		this._material.dispose();
		this._history.dispose();this._spatialTarget.dispose();for(const t of this._moments)t.dispose();for(const m of this._momentMaterials)m.dispose();for(const m of this._temporalMaterials)m.dispose();for(const t of this._filterTargets)t.dispose();for(const m of this._filterMaterials)m.dispose();

	}

}

export default SSGINode;

/**
 * TSL function for creating a SSGI effect.
 *
 * @tsl
 * @function
 * @param {TextureNode} beautyNode - The texture node that represents the input of the effect.
 * @param {TextureNode} depthNode - A texture node that represents the scene's depth.
 * @param {TextureNode} normalNode - A texture node that represents the scene's normals.
 * @param {Camera} camera - The camera the scene is rendered with.
 * @returns {SSGINode}
 */
export const ssgi = ( beautyNode, depthNode, normalNode, camera ) => new SSGINode( convertToTexture( beautyNode ), depthNode, normalNode, camera );
