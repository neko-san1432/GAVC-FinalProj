import "./style.css";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Editor } from "./editor/Editor.js";
import { Toolbar } from "./ui/Toolbar.js";

// Scene Setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111111);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(20, 20, 20);

const canvas = document.querySelector("#app-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

const controls = new OrbitControls(camera, canvas);
controls.target.set(8, 0, 8);
// Move rotation to Right Mouse Button (2), Pan/Zoom to Middle/Left
controls.mouseButtons = {
  LEFT: null,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.ROTATE,
};
controls.update();

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(10, 20, 10);
scene.add(dirLight);

// Interaction
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

let editor = null;
let toolbar = null;

// Modal Logic
const modal = document.getElementById("startup-modal");
const startBtn = document.getElementById("start-editor");

startBtn.onclick = () => {
  const x = parseInt(document.getElementById("dim-x").value);
  const y = parseInt(document.getElementById("dim-y").value);
  const z = parseInt(document.getElementById("dim-z").value);

  initEditor({ x, y, z });
  modal.style.display = "none";
};

function initEditor(dims) {
  editor = new Editor(scene, dims);
  toolbar = new Toolbar(document.getElementById("ui-layer"), editor);

  controls.target.set(dims.y / 2, dims.x / 4, dims.z / 2);
  camera.position.set(dims.y, dims.x, dims.z);
  controls.update();
}

let isDragging = false;
let lastVoxelPos = null;
let currentDragBlocks = [];
let dragMode = null; // "PILLAR" or "PAINT"
let startBlockPos = null;
let clickFaceNormal = null;

window.addEventListener("mousemove", (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

  if (isDragging && editor && toolbar) {
    raycaster.setFromCamera(mouse, camera);
    let pos = null;

    const effectiveTool = e.shiftKey ? "eraser" : toolbar.currentTool;

    if (effectiveTool === "brush") {
      // Determine drag mode if not set
      if (!dragMode && startBlockPos && clickFaceNormal) {
        // BRUSH (Smart) Mode logic:
        const currentHighlight = editor.updateHighlight(
          raycaster,
          currentDragBlocks
        );
        if (currentHighlight) {
          const dx = Math.abs(currentHighlight.x - startBlockPos.x);
          const dy = Math.abs(currentHighlight.y - startBlockPos.y);
          const dz = Math.abs(currentHighlight.z - startBlockPos.z);
          const dist = dx + dy + dz;

          // Map normal to USER coordinates logic
          // User X is UP/DOWN (Height). User Y/Z are lateral.
          let normalAxis = "x";
          if (Math.abs(clickFaceNormal.y) > 0.5) normalAxis = "x";
          if (Math.abs(clickFaceNormal.x) > 0.5) normalAxis = "y";
          if (Math.abs(clickFaceNormal.z) > 0.5) normalAxis = "z";

          let moveAxis = "none";
          if (dx >= dy && dx >= dz && dx > 0) moveAxis = "x";
          if (dy >= dx && dy >= dz && dy > 0) moveAxis = "y";
          if (dz >= dx && dz >= dy && dz > 0) moveAxis = "z";

          // Only determine mode if we moved to an immediate neighbor.
          // This prevents "falling off" a block (hitting floor far away) from triggering Pillar mode.
          if (dist === 1 && moveAxis !== "none") {
            if (moveAxis === normalAxis) dragMode = "PILLAR";
            else dragMode = "PAINT";
          }
        }
      }

      if (dragMode === "PILLAR") {
        // PILLAR MODE: Pass empty ignore list to allow stacking
        const currentHighlight = editor.updateHighlight(raycaster, []);

        if (currentHighlight) {
          let targetPos = { ...currentHighlight };
          // PILLAR LOGIC: Lock to start position depending on Normal Axis
          let normalAxis = "x";
          if (Math.abs(clickFaceNormal.y) > 0.5) normalAxis = "x";
          if (Math.abs(clickFaceNormal.x) > 0.5) normalAxis = "y";
          if (Math.abs(clickFaceNormal.z) > 0.5) normalAxis = "z";

          if (normalAxis === "x") {
            targetPos.y = startBlockPos.y;
            targetPos.z = startBlockPos.z;
          }
          if (normalAxis === "y") {
            targetPos.x = startBlockPos.x;
            targetPos.z = startBlockPos.z;
          }
          if (normalAxis === "z") {
            targetPos.x = startBlockPos.x;
            targetPos.y = startBlockPos.y;
          }

          if (
            !lastVoxelPos ||
            targetPos.x !== lastVoxelPos.x ||
            targetPos.y !== lastVoxelPos.y ||
            targetPos.z !== lastVoxelPos.z
          ) {
            if (
              editor._isWithinBounds(targetPos) &&
              editor.hasNeighbor(targetPos) &&
              !editor.isOccupied(targetPos)
            ) {
              editor.placeBlock(targetPos, toolbar.currentColor);
              lastVoxelPos = { ...targetPos };
            }
          }
        }
      } else {
        // PAINT MODE (Default) - Use Ignore List
        // NEW: Apply Axis Locking if established
        const currentHighlight = editor.updateHighlight(
          raycaster,
          currentDragBlocks
        );

        if (currentHighlight) {
          if (!lastVoxelPos) {
            // First click or new sequence
            if (
              editor._isWithinBounds(currentHighlight) &&
              editor.hasNeighbor(currentHighlight)
            ) {
              const newMesh = editor.placeBlock(
                currentHighlight,
                toolbar.currentColor
              );
              if (newMesh) currentDragBlocks.push(newMesh);
              lastVoxelPos = { ...currentHighlight };
            }
          } else {
            // Interpolate from last position to current to fill gaps
            const points = bresenham3D(lastVoxelPos, currentHighlight);
            for (const p of points) {
              if (
                editor._isWithinBounds(p) &&
                editor.hasNeighbor(p) &&
                !editor.isOccupied(p)
              ) {
                const newMesh = editor.placeBlock(p, toolbar.currentColor);
                // Also check if we already placed here in this drag?
                // isOccupied check handles existing blocks.
                // But currentDragBlocks handles new blocks.
                // isOccupied checks editor.voxels.
                // Since placeBlock adds to editor.voxels, isOccupied will start returning true for just placed blocks.
                // We should ensure we don't try to place twice.
                if (newMesh) currentDragBlocks.push(newMesh);
                lastVoxelPos = { ...p };
              }
            }
          }
        }
      }
    } else if (effectiveTool === "eraser") {
      pos = editor.getBlockAt(raycaster);
      if (
        pos &&
        (!lastVoxelPos ||
          pos.x !== lastVoxelPos.x ||
          pos.y !== lastVoxelPos.y ||
          pos.z !== lastVoxelPos.z)
      ) {
        editor.removeBlock(pos);
        lastVoxelPos = { ...pos };
      }
    }
  }
});

window.addEventListener("mousedown", (e) => {
  if (!editor || !toolbar) return;
  if (e.target.closest("#app-canvas")) {
    if (e.button === 0) {
      // Left click
      isDragging = true;
      lastVoxelPos = null;
      currentDragBlocks = [];
      dragMode = null;
      startBlockPos = null;
      clickFaceNormal = null;

      // Quick erase if shift is held
      const effectiveTool = e.shiftKey ? "eraser" : toolbar.currentTool;

      if (effectiveTool === "brush") {
        // Capture initial normal
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects([
          editor.basePlane,
          ...Array.from(editor.voxels.values()).map((v) => v.mesh),
        ]);
        if (intersects.length > 0) {
          clickFaceNormal = intersects[0].face.normal.clone();
        }

        const pos = editor.updateHighlight(raycaster);
        if (pos) {
          startBlockPos = { ...pos };
          const newMesh = editor.placeBlock(pos, toolbar.currentColor);
          if (newMesh) currentDragBlocks.push(newMesh);
          lastVoxelPos = { ...pos };
        }
      } else if (effectiveTool === "eraser") {
        const pos = editor.getBlockAt(raycaster);
        if (pos) {
          editor.removeBlock(pos);
          lastVoxelPos = { ...pos };
        }
      }
    } else if (e.button === 2) {
      // Right click: Let OrbitControls handle rotation
    }
  }
});

window.addEventListener("mouseup", () => {
  isDragging = false;
  lastVoxelPos = null;
});

// 3D Bresenham Algorithm for integer lines
function bresenham3D(p1, p2) {
  const points = [];
  let x1 = p1.x,
    y1 = p1.y,
    z1 = p1.z;
  let x2 = p2.x,
    y2 = p2.y,
    z2 = p2.z;

  const dx = Math.abs(x2 - x1),
    sx = x1 < x2 ? 1 : -1;
  const dy = Math.abs(y2 - y1),
    sy = y1 < y2 ? 1 : -1;
  const dz = Math.abs(z2 - z1),
    sz = z1 < z2 ? 1 : -1;

  let dm = Math.max(dx, Math.max(dy, dz));
  let i = dm;

  x2 = y2 = z2 = dm / 2;

  while (i-- >= 0) {
    // Include end point
    points.push({ x: x1, y: y1, z: z1 });
    x2 -= dx;
    if (x2 < 0) {
      x2 += dm;
      x1 += sx;
    }
    y2 -= dy;
    if (y2 < 0) {
      y2 += dm;
      y1 += sy;
    }
    z2 -= dz;
    if (z2 < 0) {
      z2 += dm;
      z1 += sz;
    }
  }

  return points;
}

function animate() {
  requestAnimationFrame(animate);

  if (editor) {
    raycaster.setFromCamera(mouse, camera);
    editor.updateHighlight(raycaster);
  }

  renderer.render(scene, camera);
}

window.addEventListener("export-image", () => {
  if (!editor || !renderer || !scene || !camera) return;

  // 1. Save visibility state
  const gridVisible = editor.grid.visible;
  const highlighterVisible = editor.highlighter.visible;

  // 2. Hide for capture
  editor.grid.visible = false;
  editor.highlighter.visible = false;

  // 3. Force render
  renderer.render(scene, camera);

  // 4. Capture data URL
  const dataURL = renderer.domElement.toDataURL("image/png");

  // 5. Restore visibility
  editor.grid.visible = gridVisible;
  editor.highlighter.visible = highlighterVisible;

  // 6. Download
  const link = document.createElement("a");
  link.href = dataURL;
  link.download = `voxel-scene-${Date.now()}.png`;
  link.click();
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener("themechanged", (e) => {
  const isLight = e.detail.isLight;
  scene.background = new THREE.Color(isLight ? 0xf0f0f0 : 0x111111);
  if (editor) {
    editor.updateGridTheme(isLight);
  }
});

window.addEventListener("toolchanged", (e) => {
  const tool = e.detail.tool;
  if (!controls) return;

  if (tool === "hand") {
    // Enable Left Click Rotate
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    // Disable interaction logic (prevent painting while rotating)
    // We handle this by checking tool in mousedown/mousemove
  } else {
    // Disable Left Click Rotate (Reserved for Painting)
    controls.mouseButtons.LEFT = null;
  }
  controls.update();
});

animate();
