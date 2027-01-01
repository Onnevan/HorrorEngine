// Adapted from Three.js r183 SSGINode.js (MIT), Copyright Three.js Authors.
// https://github.com/mrdoob/three.js/blob/r183/LICENSE
import { DataTexture, RGBAFormat, UnsignedByteType, NearestFilter, Matrix4, HalfFloatType, RenderTarget, Vector2, TempNode, QuadMesh, NodeMaterial, RendererUtils, MathUtils } from 'three/webgpu';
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
		this.updateHz=0;this._lastGIUpdate=-Infinity;this._lastGIPose=new Matrix4();this._lastGIKey='';this.reusedFrames=0;this.computedFrames=0;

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
		// Independently generated toroidal void-and-cluster STBN masks, 16x16x16, two scalar channels.
        const packed='b4965ad0d23a13f3a6bd25756f895dba4df73e66c1d07d015da038329d0c87b4e0737317ee8237ab852b49d8cb39f651771909dee1473178f6fa74c80c9b554b19ed2766a2df6750e70db25b17eb8bc6b731997160c0a017173cd655a823cbbd6c048d2fc1b5069a43fbd58757a82c09ec96cfae1fefe993bf808ee83dd3f441ad8b35d5fc5f531b9bcda82579490d6865d4485e84253f5859a76e0e086b4a7bdab00f4576e9d88f1e42367ff8e4db1c97f9b57a0400cae32bc59d31e5987bfb5b18a5312ca0b106c8ba666d8c93bac039435e8ff7b7713dec6dae1e21d7c74f1bcef06e50c5e7f8875c04d92b356e08cbad2154a6ca8e8915f550ae6b60878d9eb74111933916793e21c09aeaf44980132adde93270450fb977de463705d0ee007670e8d6aa638c7a41d31292b67745fdcf815c5b21d3d485be0ee1a79bf92b5553c532aadafd6526d09fe50d896268bd0ea89e01fd6a80f5344818775a28a6e182450b8098094957b0ec592e2842ef889320b9e43fc74e95b11d92c1cf91fe9fbc1c278df16da4c972ae01d5c2993df0d64c1e3ae3a17130246febed073e64cd8ef1cb3343de1d178536ff7431657c0f6ecc087ac763a40883af5f81ae103e7613a7e5bc5e47c37bda9248e9a930e7a3b58c5bfb4951f3d439e51b25d2646c2d7e022d909f5308fb63c4980111bc23dd9a2282aa291bbb928cc4df4759fdf6e40cd28c05fa6b7bfe09d4f24c36b7688a01c4b8903c30cdd54dc3bbf7d01a738d2e4bbf2b3b7d21babb838635a312e3f99a72280986effb68132063b71d3df5b15ba1d1f06639a04f6f94d36314da4a29c15eebae5e56a19cdf83842aad764a0ee5cb881805e0edc2430653a4fbc87f84723f0cd0401a3037c2e903cf79599d4314617286a970cd201c5bc3ee9178331f55b6b6f4d87394a96606f19533febc9f27d8fbb64e302dfa78adb3480331e1e885071a93f65324db76c15267de3260ecc300847d5d46e48a9dc53f14d06e2ca6c2d7ae7c5d3fa615d54ab67f0a20ae8b4351d3e41922a6d212628be55b8ef8456d69382508f94fa41be43bd19cb7743754a890c2f17435a36907ea397ebb0f9d890e9cb5ed8cc758e5288b73f713246de3fb0c106442c7eead99992721fcd5505fcebfec72342a0180b357f4124cbbd6aa547f2b3c92dd6c01da465d31c3a419f266208446c6b463659adec1979038a1c782f4c71eb6b71b793dfb79bbad67333fdf0211db3ea0e60d7dcb2d2f0b6c474cdc9b0861f650a628876f028df4e492a9708aa26953efd087184869fded1437d96f067bcf32955bece10eb5d22516d14d43c8bf342759fb225aa8ae76bbb81383f13122af8b69cb8048b36759753e397beef70dada90a98e935d6db5c961f5ce89da3c246a5dc3a2d0d4ce9c4a0921cdd5b1fdd7477954d6b0332819f6a42116c81389756f512317ea02fe7c53b11d68179441c63dba282e60795674de5ea70dbcc8365cad9f91795c2436bdfab5c31ebc99888c755033b76ae2f5acebc134523ed972c3eaa208bb43f00f17400a35f4bf71610b1a950e18d26f5fe5d1ba89c7c01bd57e26e630e8abae8222d74d7b0238efc456dbbe1722a4db67d3fb16be3ff8a32c00bfc477cc1d46a47b0c78fe1c27f402157edce020bc488d7d930116acd49531eaaae7750f8921566589f8038065db5d37c96a265443fef182591960b5feaecd0bea08f3c3a1acadc4428f4fa99143641ecb6188252f57fceb3a539b7a36022286579050d9ff32884ddc35e771fafdbe8630bc835ac6e6f22d4450c7076fadf4249cad3bdef596c9b1104ac60bf9373512dc9898b04acf5e44e87c1d51a159681b4e15a38316cbbe6793b93b63b1b0fa2fa669dff3d542702e2a782333abbfc9173070eaca323628acf4dedf6552bd6dfa9444c15cdcf695ebb4a5c1d07f28750cd673eebf4b81cce860f03d5b57b7db218715e31edba15ee8f7bacd8e77256a32e2fc2579119d9a13a625d362799e5059aeb2c8cb0a37a263f9ad263240fb6ce7c83e4ff288e694898e0fc74ccbf515e71cdc852dee00a0af9864abfa93a67e419b34405a7c809297aaeacf934238a8f0d16a8346a76594c9df98aab0159f221bf49887ad15eee95560db86521a5d644f6f33abe1d97c2cf2a2db85ffeb8d5d9ad3fe65a53706e0223cff026b819d9fe9e906c2922a26511a39a192e98042ca96b178591132cc0f8637e82ac024056b73981b3cfd461bedc59838cecb9443f7acbf1f7d248bcb18ae2682cd9ab5089c51a05ef352af53e49eabb0dcb246e619777300763c5501fe89d324e10f9ee697cc76a75a18fb34e0ba025d14f48d9a50ee8a195c67e093da95f43be820f29de999e200bded7531e788395f41574b1bdff2e4acf811926f3d6d56c35b997ab495c31f95c38ff6fabc87fef058fda385066101d66e686a44755aaff71002094cfd2731392babf895729405d954c1ce19ba9fac35773e38cc2380b20b6c2f1408551e97c00ea4b01e4a32fd0edbaac06426eb53e8d0c77f233c9a07155eb416815e2bb2c38caaf631f42c4f5622e6c86c6db269501badd242148fcb1740fdc9fa3197b905f4bdea88476921c08b1d66549f0ef57a9364eaccbd85e86065cbfdb50442eadfded1412a5d53c98f7797c33341690d2796b647fa3033ffa91a62625ee7294c4cc7d6b35545bc2fb21a20d47bcc0e38f1128d2e6284feb2ec66a83ce59f51d03ae470ae3d8b9730a9ce6f2ca6f073cf95b9c815eb2cb46929c151585a736e09c398a6122ee702d408a8d24769e4dc322dd821f13fbb409ef7478e74d30bec4da51689ac8b1ab421aca3850f3626702b036e28fc5a23bcf57419f5ee08d62110efe3e87f00252e2d3798fae1675708cb14795e80dcab5a4468d5e36f20d73ff221cbeb06326d1e23f5efb2bbbfc471a6234d8b2f458a01826b9875296e03173dc931155f14134bf0b6c594478c7d198036630f1547b162ee7f5406ab2c84eabb92f5cd8979c7e0ba4eb2bb0ae10f051c0d48c05a9916d4ad1a7755a0038fb8a3904d4f4217ae3ce6759917c17e36d8a21be3f26fbe037cb980aab805f1fc4d289696d49b1b30319c690e82b86394872df45a0aeba380985dce81ec0ecff2c950eb99c23f570514f36f76107b6a60beacd1571ff4f96866378176571494f840fe2e33f3925eca6a1cfc8fedb7b5752802fcaee5d1778c2aaf62a33a3b832949ccb7474cebf0c5983106322309cbce324b33f5c0a97d7244da5d00cede5c31d485faf1389d96d904147ab8494ca673aef07a0808cd7f5643c8e04c58e52607c1bfbf5b7532fe1ea1db0fc540016af6b16a060fabf491b2d97f0813c2c81a4add2370788b86a2d02d5d17df2bf7adbe63627e6be451970aede6ac800f0d37257570f37e29e9790a3662b555c73aa8e407fcfa7932471b1dd54980ee84a2aba93e5b36a60f8331347cbbb200f4a992c64f7010d54c3343e12fa445fb1a94f16f7271b88c4b57750f9a7d7f14bb9c6cd846af850bad8eb7e9e9b802d2082c6d93e756bcee704063426da7f3ee89a3004dde0219f3d1f78646504d0ebe0c409429ba0aa5b86ec537db58f9d16d44058252f140c76ec2dce8e60588470edea4b792a15c9d35445c08a961664a07e689d97f3a8a8dd68621ffa519dc71a17babb327bfd1328ae9c02f28532e8d016e2cc05464d55b67f10b438dec12e48a2dc4369e24e8ac2f25a3b08c6b428846f5c3cfe09c7998dfe5a11d43c7e9506f5ac74951d0ea7af5d6b77df9a72fe1ba9aebe2de23c641dd3eb79a2be2b65cc05f5c8823a34d2ec2787444fdcca324256c11b7387dd939827814a68a3473077dc2258529cd66816ebb9111e82f4b79dd88f7817f14a5ace0002e8f6ce1417b686e6fe6e0d987f43afa0cb2e646406013a7a29f89eafc96c452fb35054c19692b53336c6c2054efa18739fcef9e78d47e5ca67330f8482e5fea41e8966daef7a7319214daaa5ed62703738b01f93ab28bde14809a953dac231127c42d2640bfd496be1e95ad12c2592c1dd0b5f6052a1f6b793771c63c0f25e258c9caac92d3b9eafb80e017dcf8d4153b9ed8386001b373fce8e80d6554905b6e1e24e01c4575f928f32fae19cba1914efd4284cb4fc13ddec277e0d2a95f88197361d78f1b811f3781e67665643c3784eb4d63475a598b13dc8a77168f9d119b6d06b51bd893d48d7cb20a5e5f80a298992a16f5c01e547245adb334a9f16697c4425ef54d9cc0f8d9aab3a38067dadafeafe20468108f5b6d38587c0e790bf3707e6b29c2802a9715ff78260b8dd532fda1c6172be6485e79ecd4e8ec903978504c2b7f8299c5e81f6a87e4047fad84bea376ddaca12e06f091cfdfc6235db761e12ce4ae4e68703aec7075d718822b491c8a6531ea5743d8e9bbcc42db1865ba7a0518c73233ad72e6cde1e8ba0b271fc074cf335c1e9e24963174e5a16eeef37d0c062ff3312b1c953a5f153303de00a255d90cd3410739c24c5d980806f44071f94bc68f64a89e9776e132acdc685df428679b7b755ecf2c83300e2b425e5ca6fdd95184b7d07b2e802a4f26177bb95ff4254261ad62bb147758e9f9fae30411486aca6dd275c9dc1d83559491896a700f89d6c8936ae01f55c5819bf8c4af5fc2f66e43c57cf8d24669b40d8b72d816c0fe7bf4e83d1927dfc0c506ed4d40c8b660e45a6b67efc88220bd0f7ed7b4ec82e12d1413e99e05fbe3e39ea7720a89dcb5699ed121f37e497a872591b3da4a5e5e05e2375ff25b99e1a1d91e4c84b432c75f1cc6f3ae0c00372c1d37d2a64b60763aac5d6030ba469dfb4b1945904f58703b2ad4e61c81244508491db0727f1f38e8e7e4767ee2fc681444dfa24607bdc34788417fe9528afe9fa793d9f5253b93c37d397567beb2cc78d0e769414e4caa226daef8f37b964440ccba3dfd11a18ac6e0bd3b7101fe675c1f33340b0b84019a172c30e526be39a92235b608075b1f6f8943b83aa3922596cac55d6f32a825e6b4f0fd39c31cde51c0ababc36a4002958131885e255a6a7006e6b34f6490f0cbf2620cda7f74176971184e20aabf95847d09b4469bc4921c3e227c1b4f565953b66cc524d1960c3c94be8806c1f388eb0e90e9df40c33809339dda14d1ca3c7e1e97d7df3b28add172d26ef59bb7773d43e275e8ad5bafa1473708e8456063158ad9a410c936708d78abe3ca666ed0695c9cd2c63ab7c4cec153fb8bcdaff05366fb6222bfae5619ea932d5069f4df83b16fb9601689ec61f40d35b91f6194ba8a0d0d861374bc9871a5547dd27ba7a71ad34ec5a84c50273e34fb06895e2cd471877b4ee592196c4e6f86f6bc015df9942e45aa93325a9f226b57d080f86332774c18402f1900fb34e38892304b064859a0d23d4b74aff849c3053c7efa063f6e559416e26dfbc13a85cfcd054f1cd56f0711094d117786a46e7c6531e1ab53e8dd1ca9da22f66ab2e81c3461f9c7e2b913d6dba36f5dbae088e6ad7de7aa4aa02117a8855fd0b5483ea99b43879dbdf4f83b9ce5c46890b4126925b32bd5031fcda2245b1baf308cc3b628b74241500c9a10a78a059f8e1b06ee8fabb056f4bce9b405fda1e397b18dde4c8ac67f4fe2f33e3103bbe223972cc1aa1828411eb976a53e272c1a5a9594d291386994ad7765090f06897b71c5090d12b59aff0173091be2f076fec5bb8f0d43e0377a221c6852561d4cff24200e68b7eae4fdbd6a07760fd880332d59a2b66b841a4fdc69bc6283fafed4390c0b59d9eeeeaad4b7fa9602532b0d7eeaa1f08abcb05188f5315f4ad9576690f867f075d700a1a77bd32fcd0988e8a67e84a3a397ce3df5b65fb042cd86530e4fb424dccd728668942e826440d1548c66ade20bda3a24178899db3d4808b21c4ca1b3bfbb4a28fbb5358e09bcdfc8281c3099662fd21bd50193aee034f54a031bcb30b638347f2d89f06b0b1193df45a57b30a915fe72c82a7a673910ff25e71dc9b71131b7ed53a2a687ae06d7a3127b9f07a34ca10e3c43a5a58cccc20e83e35e97ed1572d3cf6bd950219a6c3ea9851541fd88a794bf9f668be4696da1f899e0aef93b0c59284fcae475060ecd10b976adfc0a2480017d4e5830d3ead6bb9046e81512741c50313dede237d6241ad0c872a1ebba96d9c14c2ac384d7afffcb62245e2e4a8726732a1997a20cec335f9f75bd57e2b328ae3f42864d01b7a9fdb3d165d88cd4f1664fad04c895ab1a44e01cc53ed43946db30870510cd1339193c3c9efaa35eb76082bf6926b1210db2e75a5e843af57c782dfc82af08167321e13548740acbdd726c0b4eb3b8778b4e626688204162192615d8cf155aab4bca34afa700d09749d5a1cdd6d9e308648adfebc60d7befa3dc172099be8033a698ffd63dcd955a6668e4343ddefa216c9460f27d2902c32a647d9d423785715cbe01e23304bc72c93d2f70101c17f754f5892f37470f2a748e38bb561171ce9cb3c02c6691d37457ee3d6179490e54f2042b5ba6a10a59f24877236f374a3bc5100e97996b0f9ceb634817c17ecc803367a9093dcdc594de80a94d15761d6db2988abf8204bd10a0b8c5fbba857f2a979f94a5f193bb9c330ffc42416453cab782dc56f639a45d530f3e172521c29d7043399bdf81f7f6a07a16b93b5eefa169f5409e4e712705f9a237a518cb2b99ad9106775c7e738afea5a4031d28530d78d8c4ebaad48c3a8f5c71a363ae5e76b768930cdb3425c0597e286c20c0c5ea0ec5d18252cfd8468057ad08dad05554014b9a8f70a4fd77f1e98b73ac6629b766cccde04b8805cdc46156ef2eeab285b9b29fb134cd690b1ef1a4ffe76da202f43efceb47892fd2e96551f9ba1ca8ae94673c5a779346456268c354cfba8b21404998b6b29424bc2c875363ddc665e1ee49e37851cf2acbbe00f7ccfd487563e6853f0e6ac0e13d465f8a70a07e0b44c15d88504f463cb2c0779a15a87f322b3cbcb3b5e9321ea9fd38b88aaf92f6eb55877bc424cbf8eea463d1a9eb532e5027a75a48909ed56471d607b8046c4cef62d98a81a0ddfdcab68d6f51d3fb9106a58dfbb3dd9c173af34149e3b2307e152902b768deb5c2a09bd5299fc744b4bd2fd1225a35e23e67ec4fff3d9ad9d02673ae7c1735fc7ad7d566d0691dd2ab79b7f5f8ff1b28f4359116c4ab8682858d287affb1e10f43c2fd22e525cb8f1937669c7f52a2e6a7bd3f05435f5e4cf28b467ed5485f55661fcd4d7e79b2f121539d8ac4dfd1a18a1880179d31f8b4310a2b70bdccd21449da70283404ec6b2858daf207642e8976be1c2c2426162dea57e3d3496977e724704b1276bcb5ae1fc57267a91cf3610b250832e2907ffb87c5bc4f7f1240cb7beeaee5ed16c991d06f048a5d3650de9c6a81d8ad7f05448147049a52bd95d148c4930f775942ac4810cbb2df04a5abe4471983ee69b88189dc5e939b554708be2bf1678f438adb0db5c669a7bdcab05cdff742311d246e66680d2080f9aa9e14230a005099e59d637f9113693ab29423a67f8b5315da52fbda83dfc796c8923d7864f698559e3139f8dfe4e4c18d8ca0588b5977b0ce0440972f7c92a52eaa61df0c3c9b8ea6f242bbac46db2ec657cec2d88f557dc23bdae8a513571da931760493583163c457994e113ae7f581ed4a512c9ac68659a1f41eac700d56103c1a5b0f809d9d9b160f1463c00e5336f95446e0b43e75117d1f176a2a224f4b92c409c8af7712152a70091adfc58c09e1fcfef83a42e0bb18d3628694a79baee7d5c6c2e3f90c6bb3162d0da64337f224ef9c964ddd67193fe4ec3dae20c35970ee09310acfe691f87e91b7ee28a0ec098122f993f3c820819ff97835c3fcaa6644be5c9be6c08a0da3d4c0aa1cd5a5cebb0b75605ba9f7769aa3bca2218afc3197c772575fec21c96b812154f587086d3a88062348c673b1ba039c07af72d2df8d3684403375271feda7f90c5be39eba74115cad900a4f3bd785850b30714a3a4183d81e0bfaaa520293360e308859ff422526e289aeebd982a01e1c56de7ccceea8751bc0060e7764ccdf69a3804c55e50b2db727c89196cd53244855d617b462f1b96f2840a22a09d51d12474ba8b69161dfed0340eb6df824baafdf4241379c194623fd8d86d35b98f47f62bdee38c983a64f948bccf920c1c2dd58da538b89c56fe2511af52708fc50d12c8427fa9024abca1582df051a1c6536bdb38670cb3e3418aa2f9e949ab2ef97642586bc9ec089e86887b1ded7306c98e04f5f07d1bc87d9ccd02297f60d531b6bbf11a21aae627d4c75d38b2e72f98495dbf315cad1e4b3d706d00ead7918c0d5580d39f706e4f41f913619210de8081ba15d1a7e3df92ccbbb0844fee24b3380daae65241b9972b19fdd8c3a4676aae3beb8a2a1d4c54fc3414189e4fdd646895f82cce7b05b89a477fc2558e3c2b01f37508986269feac995ede45a6c33c88fa19cf73133ce9d65fe9031a72badbf64d89a137b01bcf94267a6bf2c906053470adc0df8829a28b31acfc6aa8281f4ec8d56dc138e278100a3ae5b5886d2b99afef374c766453beba0c7e774acce4a2860a1045ed824b27c2e75a597cd9f22645b3dd090f96effb2443d4e2148d67ec57629999b3d28cfd3e04ff3f3696d67f9dfdf18dd25510bef9976862547f911d29aeb0851e256d6985c9b75d5fe023230a6d424591e35818aad02308c2eded5580d85133f4c2c99c301d12f2eca6754dc9b5630dbca1316adf7b404375b70c90ba66640c00df9f58da937a358e09a5c7dc844aeaeb2a05b9cafa9b265dd3da1833f7967de64c592b1cd6babc4b716adb263db49b80c66e378f893751ffb01546889ecbb625e7aca45411f76109ebe77b91251111f8f1225ab0001be26a92a2734c2ff302726e43fc9483c54d311bceaa3b655252a77f42dacdc08664e314b3f33fbebeca078bdd46613215cd5b8ca0f985d3df9466af2c46f1207d8602b25f38d2541f617a25b2df399eb9beea027474034ab1bd590ac02d17fd526e9ed22f9bed1c91e86694fbb21d1e965b814135e5fc29215f8ce9e98b72b9d1418706c4ee11b6554d2909c869524fdaf60eb54f89a3113ec5cc390e6994a13377f831415cb28ad6716dd4ab7c63a6f40b9c77cfd864a5e44eb9964af4a5165ec80aa776dc831299fdf02e0420beeb2ec6462db53c146470de8fb32628f25fbde5d98f2023e44437c324ad7bcee8461966889b75f4f71554880258e1726a042e3f57b49e7c655f4c948e38d08168e35118c1c0de6f1d4cabcac7ec39827ca5cef8ac50050bfef0bdde100fa5a2947406b0ac2f57d67d072ea96d1fa23a8bd9182ee2cb3a9bcc3b75bd454de096a27e5e698bf03ccc1c36511a6dc5967b20088d85d5ff339e834c702491dbd7cac60323bca91df07599a4c4d6296dd2b5473bb5d2612a06c4c489eaf150171334fcf77c8a4f47dcb44409085aa222f3f40e487dabfe5da804393f1a78af5b6aa744500e9bcfde822b5dffb18f8bdd679a5614d9e8177572d799a2d3e45ac09f81ab416711b9bf2a62f97b3a3ae14b325fbdc1888b4023c995234e7b30ec0a28d4cb663ce9e6560219aca67ac51204cfb0206ea738e0fb6910f7c84fee04b0b790542920b575838ef26391cae34cd0f62a94845eda30640da88f5b3540da1c80fffe749c05dccc3532ef751c11a8566bf704ba4e1de952b5d3a688659d9e6b12516cd7894516a2c51ca19b5545df6985a1b279c8082498752f3df1bd06e9c13031d2b8bd7b49f7735510be94ef322022c4434c8ceaf3b76169df461bdb86a54518ede52a0f5c60f7b2dbd5be396e88fbd8d160563708919ccd4914718ccc5803c3a4807faa0b339023386c870109e77d161aafb023d9fdc05114b2fa2497f468633792b16fd8eb61c7b79343a9eb5c5a74a19e817c2a038b7135e25da3c13c201b57d0f2071e5baa4027fd9846cac22f3ddcf26fc0f74565c7a887e157d1778afdbc9e96e06e8e5514fa8611a1650ebb2700da56311d93bcea0b344c0a7aad0e4a2f2be53c01adcc53b4dd8262e3ed3b90f056a6b34b16e6619bd4256ff6b9401d34fc90b66044b32be2bfa5ac2026de0f5fd9e6f32e36eecfc9f84ec4f44179a41c85d7070e937df34c176f79cc4b119cc0846f5104adab1a3e461557bd7eab63483cff58baca278096d6f6a13ffa92407cccd8018de15d78d5bb88e461b4e32180ee9ade394a5b6aaf3302066761e81e29a64369b83e1c90fd322a09a29500d05388c7771210eeb889efd5c5358da7e9152df3bd73fe9f1556a8b6f2406ed6132fbfac9e6a247695185bbf4261af9771c2d9554e355fd0cb09738f4bec2c7f46f8ff8c3edcd64c6de5e02427ff0d487e0518d79c948e7d29c3de71874db21e6206aac07e2805b2ad3d49a0cd6ffa8d69b381eae745b81b543e01dec6c9ea630fe42e4fe47c560ff26030d2a41a9732575b3578c8bb14fdf3a7780e9d373b97ddac9630b6cd18f9c68279c01ceebfa703c4d81287535a263f6d8fb71cf16c77c112766f5da6a390443b6b56910be989433f27e0a598e3d52a89d148f89f835825d80642fbecd7038bd50c29ac7e53b270f6fb2c95640802b2e66233a31a48bce792556034237dc32765f5e7374dd5cbb66f1b4956a174bdc98050c61270c7f86ab49d84ccdfb85194af6519c8a31561980848d2a91aefff3d3ce1282c5c8f06394910144f2e1e9aeb7501fb3e328895edef2db6bf7e0d526eb1a0dcb3a4eee6d2cc8ca6ddf16b40a30757c5e1526c84b926784561999474260e8496052271656ce6350850bfb25c65817540dae7a735cda482093994ae72220f8aff4165b11717b7e77d83faca4937d9f81f126790b42b85f35498d968467aa1f9909f3dd875c38b943a1e1d9aae02c65693bf7840137cf00339dc211ce8cc6209c156da3a29f4a448d56470aa32e90677f6cf28ab9d5ecc4e74b28292c544186079b30328ed06c3cf0d3bf0d78e4c562a7215b9e4e09a66fe0027b38130edf9d35b6faca64d5a67917e21418bcbb5e2f337839552581e3b63f3c2a43545988d10bc873ede21af9a68dcff1458aa082136bfbb0c8d7bced3a8170656dcce730a29e1f7864ff2c4770d36be859854489bdb4672fd11ab2c48e69b5a7f42ebb871ab513b131ac6ea1b7ffd29bee6af80e8a4165d6efac5c5df9d227c41f592172552d4cba78260a33b43706201b32c14cf245fb04d49836c0034f40ec08ba3c033de83654b2edb919f11ccce884d40f6744093d3db062c82b4eb6cce532c1299fd71bc0a07faec5821d9b6365786f6c40c8eb2e4f0993cb862598c47aa76db1e5be66c447dbc431960afe1f079012567d72b866d1b36961d0fdcebbd44f83655c9b41a84ae68998f0b293a9d8e4ac4bd4ea6a90d5bfbd0afb7877814988f05a3ee01b8d134eef6c2d35da97befe0163e34eb787efec7275d4b6f1f51d4d57f2e62628b7c2431839945fb6a0a52d1a21be09403509a22c94365e8f50bbcbf2debde4d4edfc5109f';
        const bytes=new Uint8Array(16*16*16*4);
        for(let i=0;i<4096;i++){bytes[i*4]=parseInt(packed.slice(i*4,i*4+2),16);bytes[i*4+1]=parseInt(packed.slice(i*4+2,i*4+4),16);bytes[i*4+3]=255;}
        this._stbnTexture=new DataTexture(bytes,16,256,RGBAFormat,UnsignedByteType);this._stbnTexture.minFilter=this._stbnTexture.magFilter=NearestFilter;this._stbnTexture.needsUpdate=true;
        this.stbnEnabled=uniform(1);this._stbnFrame=uniform(0);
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

		const now=performance.now();
		const buffer=renderer.getDrawingBufferSize(_size);
		const key=[buffer.width,buffer.height,this.resolutionScale,this.updateHz,this.temporalEnabled,this.denoiseEnabled,this.denoiseRadius.value,this.denoiseStrength.value,this.radius.value,this.giIntensity.value,this.aoIntensity.value,this.sliceCount.value,this.stepCount.value,this.useScreenSpaceSampling.value,...this._camera.projectionMatrix.elements].join(':');
		const pose=this._camera.matrixWorld.elements,previous=this._lastGIPose.elements;
		const stationary=pose.every((v,i)=>Math.abs(v-previous[i])<0.0001);
		if(this.updateHz>0&&stationary&&key===this._lastGIKey&&(!this.temporalEnabled||this._historyReady)&&now-this._lastGIUpdate<1000/this.updateHz){this.reusedFrames++;this.filterCPU=0;return;}
		_rendererState = RendererUtils.resetRendererState( renderer, _rendererState );

		//

		const size = renderer.getDrawingBufferSize( _size );size.set(Math.max(1,Math.round(size.width*this.resolutionScale)),Math.max(1,Math.round(size.height*this.resolutionScale)));
		this.setSize( size.width, size.height );

		// update temporal uniforms

		if ( this.useTemporalFiltering === true || this.temporalEnabled ) {

			const frameId = frame.frameId;this._stbnFrame.value=frameId%16;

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
		if(filtering||temporal){for(const target of this._filterTargets)target.setSize(size.width,size.height);}
		// Allocate and clear both history sides before any shader samples them.
		if(temporal&&!this._historyReady){
			this._historyIndex=0;
			for(const target of [this._history,this._filterTargets[1],...this._moments]){
				renderer.setRenderTarget(target);renderer.clear(true,false,false);
			}
		}
		renderer.setRenderTarget( (filtering||temporal) ? this._filterTargets[0] : this._ssgiRenderTarget );
		_quadMesh.render( renderer );
		this.filterCPU=0;
		if(filtering){const start=performance.now();for(let i=0;i<2;i++){_quadMesh.material=this._filterMaterials[i];_quadMesh.name=i?'GI bilateral Y':'GI bilateral X';renderer.setRenderTarget(i?this._ssgiRenderTarget:this._filterTargets[1]);_quadMesh.render(renderer);}this.filterCPU=performance.now()-start;}

		if(temporal){const start=performance.now();const index=this._historyIndex;const write=index?this._history:this._filterTargets[1];const materials=[this._temporalMaterials[index],this._temporalMaterials[2+index],this._temporalMaterials[4]];for(let i=0;i<3;i++){_quadMesh.material=materials[i];_quadMesh.name=['GI temporal resolve','GI atrous 1','GI atrous 2'][i];renderer.setRenderTarget([write,this._spatialTarget,this._ssgiRenderTarget][i]);_quadMesh.render(renderer);if(i===0){_quadMesh.material=this._momentMaterials[index];_quadMesh.name='GI temporal moments';renderer.setRenderTarget(this._moments[index]);_quadMesh.render(renderer);}}this._historyIndex=1-index;this._previousView.copy(this._camera.matrixWorldInverse);this._previousViewProjection.multiplyMatrices(this._camera.projectionMatrix,this._camera.matrixWorldInverse);this._historyReady=true;this.filterCPU=performance.now()-start;}
		// restore

		RendererUtils.restoreRendererState( renderer, _rendererState );
		this._lastGIUpdate=now;this._lastGIPose.copy(this._camera.matrixWorld);this._lastGIKey=key;this.computedFrames++;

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
			const pixel=uvNode.mul(this._resolution).floor().mod(16);const maskUV=vec2(pixel.x.add(.5).div(16),pixel.y.add(this._stbnFrame.mul(16)).add(.5).div(256));const stbn=texture(this._stbnTexture).sample(maskUV).rg;const useSTBN=this.stbnEnabled.greaterThan(0);const noiseDirection=useSTBN.select(stbn.r.sub(this._temporalDirection),interleavedGradientNoise(screenCoordinate));
			// Stable spatial scramble; the low-discrepancy temporal offset advances the sequence.
			const initialRayStep=useSTBN.select(stbn.g,fract(noiseOffset.add(this._temporalOffset).add(rand(uvNode.mul(2).sub(1)))));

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
		this._history.dispose();this._stbnTexture.dispose();this._spatialTarget.dispose();for(const t of this._moments)t.dispose();for(const m of this._momentMaterials)m.dispose();for(const m of this._temporalMaterials)m.dispose();for(const t of this._filterTargets)t.dispose();for(const m of this._filterMaterials)m.dispose();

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
