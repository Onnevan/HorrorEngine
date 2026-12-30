# PBR materials

Edit assets/catalog.json. Each material can use procedural:true for generated maps or procedural:false for external maps. External map keys override procedural maps individually: map (sRGB albedo), normal (OpenGL +Y), roughnessMap, height, ao, metalnessMap (linear data). Set normalStrength, bumpScale, roughness and metalness as needed. Normal takes precedence over height. Use seamless PNG/JPEG maps, preferably 1024 or 2048 pixels. Paths are relative to the project root. Example:

```json
{"procedural":false,"map":"assets/textures/stone/albedo.jpg","normal":"assets/textures/stone/normal.png","roughnessMap":"assets/textures/stone/roughness.jpg","height":"assets/textures/stone/height.png","ao":"assets/textures/stone/ao.jpg","roughness":1,"metalness":0,"normalStrength":0.8,"bumpScale":0.025}
```

## Terrain painting (Studio 0.65.51)

Paint strokes retain their original material IDs and repeat scale in metres. Only coverage is stored in terrain-wide masks. Albedo, normal and roughness are sampled as repeatable PBR textures at their own resolution. Desktop profiles use 2K with AO and height-assisted soft transitions; Mobile uses 1K and omits the optional AO and height samples. Wetness strokes mix with each material's own roughness. The base terrain is retained when paint is erased.

The nine built-in surfaces use CC0 Poly Haven textures (`stony_dirt_path`, `muddy_tracks`, `leafy_grass`, `gravel`, `asphalt_01`, `cobblestone_pavement`, `rocks_ground_05`, `sand_03`, `red_dirt_mud_01`) loaded on demand from the Poly Haven CDN. A simple fallback remains if a map is unavailable. The palette uses only albedo previews.

Custom PBR materials accept albedo (required), normal, roughness, AO and height (optional), up to 2048 pixels per side. OpenGL normals are the default, with a DirectX green-channel switch. Images are stored locally in IndexedDB as content-addressed `hetex:` references; portable JSON and cloud upload include those assets automatically. In the terrain editor, an imported material can be edited without losing the strokes that use it.

## Brush alpha and anti-tiling (Studio 0.65.53)

Surface painting, erasing and wetness share the brush alpha, angle, random angle and spacing controls. Built-in alpha stamps are deterministic; an imported PNG/WebP with transparency uses alpha, while an opaque image uses grayscale luminance (white deposits paint). Imported alpha is resampled to 128×128 and saved once per terrain (up to 16 masks); each dab saves its mask ID and actual angle. Old dabs use the original circular brush.

Optional material rotation (±45°, ±90°, ±180°) uses deterministic triangular blending of three rotated and phase-shifted samples in terrain UV space. The same coordinates are used for each PBR map, and normals are rotated back into the original tangent basis. Rotation is off by default to preserve directional patterns and the mobile performance budget. It is captured with each stroke; repaint or erase a region to change its sampling settings. Different material/repetition/rotation combinations use separate coverage layers.

## Directional strokes and painting preview (Studio 0.65.54)

Choose **Trazo direccional** in the texture painting panel. Draw a centerline and release the pointer to paint a constant-width ribbon (width = twice brush radius). The material's V axis follows the curve in metres and the U axis spans the width. The line uses the radius, hardness, opacity and repetition settings, with round ends; alpha stamps and random material rotation are not used in this mode. The same field drives the PBR maps, including normals. Directional strokes are saved as compact polylines inside paintLayers, not separate meshes. Regular brush strokes and erasing remain compatible.

During surface painting the editor uses direct rendering without shadows or post effects. Texture and erase modes use albedo-only preview by default; enable **Vista PBR durante pintura** to preview lighting, normals and roughness. Full PBR is restored on exit; wetness uses PBR while painting. On mobile, masks are refreshed together at a limited upload rate while painting. Texture sources use complete CPU-owned RGBA buffers; when the decoded image size differs from the placeholder, the old GPU allocation is explicitly disposed before uploading the new size.

## Stable composite painting viewport (Studio 0.65.55)

While painting, erasing or adjusting wetness, only the base terrain mesh is rendered. The editor composes all coverage layers into an opaque CPU-owned color map and a roughness map, at the terrain mask resolution. Only dirty regions are recomputed after strokes; changes to source images rebuild the composite. The 3D grid and expensive effects are hidden during painting. The optional lighting preview uses the composite roughness map; full-resolution PBR textures and normals are restored outside painting and in the game. The **Copiar diagnóstico de pintura** action reports anonymous technical coverage counts and the composite checksum for device troubleshooting.

## Full-resolution paint viewport (Studio 0.65.56)

Replaces the 0.65.55 CPU composite preview: the painting viewport uses the same original PBR materials, shaders and draw path as the ordinary 3D viewport. Only coverage is rasterized; the repeating albedo, normal and roughness maps retain their own resolution. Regular masks share RGBA8 banks (four independent layers per bank), with complete CPU-backed uploads and 256-byte-aligned rows. Directional masks keep their separate orientation and UV data. Mask dimensions scale with terrain size, capped at 1024 mobile / 1536 desktop. The editor offers **Probar editor WebGL 2**, a reversible same-origin alternate backend; it saves the active scene locally before switching. The diagnostic reports CPU coverage and texture versions submitted to the renderer.

## Synchronized alpha rotation (Studio 0.65.57)

New brush strokes with material rotation enabled also turn their alpha stamp by the dominant sample orientation at the stamp center, using a shared deterministic CPU/GPU hash. The brush angle and optional random brush rotation are additive offsets. The actual alpha angle is stored in each dab for deterministic replay; old rotated materials retain their original sampling. Directional strokes remain unchanged.
