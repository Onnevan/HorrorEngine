# PBR materials

Edit assets/catalog.json. Each material can use procedural:true for generated maps or procedural:false for external maps. External map keys override procedural maps individually: map (sRGB albedo), normal (OpenGL +Y), roughnessMap, height, ao, metalnessMap (linear data). Set normalStrength, bumpScale, roughness and metalness as needed. Normal takes precedence over height. Use seamless PNG/JPEG maps, preferably 1024 or 2048 pixels. Paths are relative to the project root. Example:

```json
{"procedural":false,"map":"assets/textures/stone/albedo.jpg","normal":"assets/textures/stone/normal.png","roughnessMap":"assets/textures/stone/roughness.jpg","height":"assets/textures/stone/height.png","ao":"assets/textures/stone/ao.jpg","roughness":1,"metalness":0,"normalStrength":0.8,"bumpScale":0.025}
```
