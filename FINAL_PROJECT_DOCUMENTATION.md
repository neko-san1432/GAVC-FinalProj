# Graphics and Visual Computing — Final Project Documentation

## Student Information
- **Student Name(s):** Repository author: `neko-san1432` (fill in official names if different)
- **Student Number(s):** _To be provided for submission_
- **Program / Year Level:** _To be provided for submission_
- **Course Title:** Graphics and Visual Computing
- **Instructor:** _To be provided for submission_
- **Academic Term / School Year:** _To be provided for submission_
- **Project Title:** Voxel Eco-Sim (Web-Based 3D Voxel Editor)

## Project Overview
Voxel Eco-Sim is a browser-based 3D voxel editor built with Three.js. Users define a custom work area and sculpt block-based scenes with smart painting tools, an eraser, undo/redo history, and quick export to PNG. The experience targets students and hobbyists who want a lightweight voxel environment for prototyping terrain, structures, or simple visualizations without installing native tools. It is a single-page 3D editing application.

## Learning Objectives and Scope
- Apply core graphics concepts from the course: camera projection, scene composition, lighting, and raycasting for 3D interaction.
- Demonstrate user-driven voxel manipulation (add/remove blocks, drag to paint pillars or surfaces) with visual feedback via a face-snapping highlighter.
- Scope focuses on grid-based creation, theme toggling, history (undo/redo/reset), and image export. Advanced physics, texture streaming, or mesh optimization are intentionally out of scope for this submission.

## Related Concepts and Technologies
- **Graphics principles:** perspective projection, world/view transformations, directional and ambient lighting, material color shading.
- **Visual computing techniques:** raycasting for block selection, Bresenham-style interpolation for smooth brush strokes, basic collision/occupancy checks for voxel placement, orbit camera controls.
- **Engine / Framework:** Three.js rendered via Vite.
- **Programming language:** JavaScript (ES modules) with HTML/CSS UI overlays.
- **Libraries / Tools:** Three.js, Vite bundler/dev server, optional browser color input for palette selection.

## System Architecture and Design
### Overall System Architecture
- **Application flow:** User sets grid dimensions in a startup modal → the scene initializes with a grid and base plane → toolbar drives interaction mode (brush/hand/eraser) → raycasting maps cursor to voxel coordinates → Editor manages voxel meshes, history, and highlighting → renderer and orbit controls animate and display the scene.
- **Main modules/components:**
  - `src/main.js`: Scene setup, camera/orbit controls, event routing (mouse, export, theme, resize).
  - `src/editor/Editor.js`: Grid generation, highlighter, voxel placement/removal, history stacks, and boundary/neighbor checks.
  - `src/ui/Toolbar.js`: Palette, tool selection, theme toggle, undo/redo/reset, and export trigger.
  - `src/style.css`: UI theming, cursor styles, and modal/layout rules.

### Asset Design
- **Graphics assets:** Procedurally generated Three.js boxes for voxels; grid helper and translucent placement highlighter. No external texture atlases are used.
- **Animation assets:** Subtle hover/highlight feedback; camera orbit is user-driven via controls.
- **Audio assets:** None in the current scope.

## Implementation Details
- **Core functionality:** Customizable grid dimensions, smart brush with drag modes (pillar vs. paint), eraser, and occupancy-aware placement to keep structures connected to the base plane or neighbors.
- **Interaction design:** Raycasting from the camera to either the base plane or existing voxels determines target cells. The cursor highlighter previews placement; toolbar switches tools and theme; keyboard shortcuts mirror UI buttons.
- **Rendering and animation:** Perspective camera with orbit controls, ambient + directional lighting, continuous render loop, and theme-aware background/grid colors.
- **UI/UX considerations:** Bottom toolbar for quick access, color swatches plus custom picker, confirmation prompt on reset, cursor changes per tool, startup modal to avoid unintended default sizes, and export that hides helpers before capture.

## Validation and Testing
- **Functional checks:** Manual runs of add/remove voxel flows, brush drag interpolation, undo/redo stacks, theme toggle, and PNG export using `npm run dev` and `npm run build`.
- **Input validation:** Dimension inputs constrained via HTML number fields; Editor enforces bounds and neighbor checks to prevent floating blocks.
- **Performance:** Suitable for small-to-medium grids typical for coursework; chunking or instancing optimizations are not required for current scope.
- **Known limitations:** Very large dimensions increase memory use; no persistence beyond PNG export; no multiplayer or physics.

## Results and Output
- Implemented features: customizable work area, brush/eraser with smart drag modes, color palette and picker, undo/redo/reset history, theme toggle, grid/highlighter guidance, and PNG export of the current scene.
- Outputs: Rendered 3D voxel scenes directly in the browser; exported PNG snapshots without helper overlays.
- Alignment with plan: Core editing and visualization objectives were achieved; advanced save/load and texture packs remain future work.

## Challenges and Solutions
- **Accurate block targeting:** Resolved with Three.js raycasting and face-normal aware highlighting to map cursor hits to grid cells.
- **Maintaining structure integrity:** Added neighbor and ground checks so blocks stay attached to the base plane or adjacent voxels.
- **Drag ergonomics:** Implemented Bresenham-based interpolation and pillar/paint modes to avoid gaps during fast drags.

## Enhancements and Future Improvements
- Save/load project files (JSON) and import/export voxel schematics.
- Performance optimizations for large worlds (instancing, chunk-based culling).
- Additional tools: fill/box selection, multi-material palettes, texture support, and lighting presets.
- Optional gameplay/physics layer (gravity, collision triggers) to extend beyond editing.

## Conclusion
The project meets its objective of delivering an interactive, web-based voxel editor that applies key graphics concepts from the course. It reinforces camera/lighting fundamentals, raycast-driven interaction, and user-centered UI flows. Future iterations can expand persistence, performance, and creative tooling.

## References
- Three.js documentation — https://threejs.org/docs/
- Vite documentation — https://vitejs.dev/guide/
- MDN Web Docs (WebGL, Canvas, Pointer events) — https://developer.mozilla.org/

## Appendices (Optional)
- Key shortcuts: **B** brush, **H** hand/view, **E** eraser, **Ctrl+Z / Ctrl+Y** undo/redo.
- Export workflow: Toolbar → Export to hide helpers and save PNG.
