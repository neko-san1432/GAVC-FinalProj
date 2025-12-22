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

window.addEventListener("mousemove", (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

  if (isDragging && editor && toolbar) {
    raycaster.setFromCamera(mouse, camera);
    let pos = null;

    const effectiveTool = e.shiftKey ? "eraser" : toolbar.currentTool;

    if (effectiveTool === "brush") {
      // Get the standard highlight position (where the cursor is pointing)
      const currentHighlight = editor.updateHighlight(raycaster);

      if (
        currentHighlight &&
        (!lastVoxelPos ||
          currentHighlight.x !== lastVoxelPos.x ||
          currentHighlight.y !== lastVoxelPos.y ||
          currentHighlight.z !== lastVoxelPos.z)
      ) {
        let targetPos = { ...currentHighlight };

        // Auto-stacking logic: if pointing at an occupied spot, build on top
        if (editor.isOccupied(targetPos)) {
          targetPos.x += 1;
        }

        // Check bounds and neighbors for the final target
        if (
          editor._isWithinBounds(targetPos) &&
          editor.hasNeighbor(targetPos)
        ) {
          editor.placeBlock(targetPos, toolbar.currentColor);
          lastVoxelPos = { ...targetPos };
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

      // Quick erase if shift is held
      const effectiveTool = e.shiftKey ? "eraser" : toolbar.currentTool;

      if (effectiveTool === "brush") {
        const pos = editor.updateHighlight(raycaster);
        if (pos) {
          editor.placeBlock(pos, toolbar.currentColor);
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

// Prevent context menu to allow right-click removal later
window.addEventListener("contextmenu", (e) => e.preventDefault());

function animate() {
  requestAnimationFrame(animate);

  if (editor) {
    raycaster.setFromCamera(mouse, camera);
    editor.updateHighlight(raycaster);
  }

  renderer.render(scene, camera);
}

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

animate();
