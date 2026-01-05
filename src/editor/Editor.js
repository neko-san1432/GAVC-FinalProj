import * as THREE from "three";

export class Editor {
  constructor(scene, dims) {
    this.scene = scene;
    this.dims = dims; // { x: height, y: width, z: length }
    this.voxels = new Map();
    this.history = [];
    this.redoStack = [];

    this.initGrid();
    this.initHighlighter();
  }

  _isWithinBounds(pos) {
    return (
      pos.x >= 0 &&
      pos.x < this.dims.x &&
      pos.y >= 0 &&
      pos.y < this.dims.y &&
      pos.z >= 0 &&
      pos.z < this.dims.z
    );
  }

  hasNeighbor(pos) {
    // Check if on ground (base plane)
    if (pos.x === 0) return true;

    // Check 6-connectivity
    const neighbors = [
      { x: pos.x - 1, y: pos.y, z: pos.z },
      { x: pos.x + 1, y: pos.y, z: pos.z },
      { x: pos.x, y: pos.y - 1, z: pos.z },
      { x: pos.x, y: pos.y + 1, z: pos.z },
      { x: pos.x, y: pos.y, z: pos.z - 1 },
      { x: pos.x, y: pos.y, z: pos.z + 1 },
    ];

    for (const n of neighbors) {
      if (this.voxels.has(`${n.x},${n.y},${n.z}`)) return true;
    }

    return false;
  }

  isOccupied(pos) {
    return this.voxels.has(`${pos.x},${pos.y},${pos.z}`);
  }

  initGrid() {
    // Plane is Y (Width) x Z (Length)
    // GridHelper(size, divisions, color1, color2)
    // We use the larger dimension for size and adjust
    const sizeY = this.dims.y;
    const sizeZ = this.dims.z;
    const maxDim = Math.max(sizeY, sizeZ);

    this.grid = new THREE.GridHelper(maxDim, maxDim, 0x888888, 0x444444);

    // Scale the grid to match asymmetric dims if necessary,
    // but GridHelper is usually square. Let's use custom lines for precision.
    this.scene.add(this.grid);
    this.grid.position.set(sizeY / 2 - 0.5, -0.5, sizeZ / 2 - 0.5);

    // Re-implementing as a more precise grid if asymmetric
    if (sizeY !== sizeZ) {
      this.scene.remove(this.grid);
      const gridGroup = new THREE.Group();
      const material = new THREE.LineBasicMaterial({ color: 0x555555 });

      // Lines along Z (Length)
      for (let i = 0; i <= sizeY; i++) {
        const points = [
          new THREE.Vector3(i - 0.5, -0.5, -0.5),
          new THREE.Vector3(i - 0.5, -0.5, sizeZ - 0.5),
        ];
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        gridGroup.add(new THREE.Line(geo, material));
      }
      // Lines along Y (Width)
      for (let i = 0; i <= sizeZ; i++) {
        const points = [
          new THREE.Vector3(-0.5, -0.5, i - 0.5),
          new THREE.Vector3(sizeY - 0.5, -0.5, i - 0.5),
        ];
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        gridGroup.add(new THREE.Line(geo, material));
      }
      this.grid = gridGroup;
      this.scene.add(this.grid);
    }

    // Solid base plane for raycasting
    const baseGeo = new THREE.PlaneGeometry(this.dims.y, this.dims.z);
    baseGeo.rotateX(-Math.PI / 2);
    const baseMat = new THREE.MeshBasicMaterial({ visible: false });
    this.basePlane = new THREE.Mesh(baseGeo, baseMat);
    this.basePlane.position.set(
      this.dims.y / 2 - 0.5,
      -0.5,
      this.dims.z / 2 - 0.5
    );
    this.scene.add(this.basePlane);
  }

  initHighlighter() {
    const geo = new THREE.BoxGeometry(1.01, 1.01, 1.01);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 0.3,
      depthTest: false,
    });
    this.highlighter = new THREE.Mesh(geo, mat);
    this.highlighter.visible = false;
    this.scene.add(this.highlighter);
  }

  placeBlock(pos, color = 0xffffff) {
    if (!this._isWithinBounds(pos)) return;
    // User X is Height (Vertical), User Y is Width (World X), User Z is Length (World Z)
    const key = `${pos.x},${pos.y},${pos.z}`;
    if (this.voxels.has(key)) return;

    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);

    // World: X=Width(Y), Y=Height(X), Z=Length(Z)
    mesh.position.set(pos.y, pos.x, pos.z);
    this.scene.add(mesh);

    const action = { type: "add", pos: { ...pos }, mesh, color };
    this.voxels.set(key, action);
    this.history.push(action);
    this.redoStack = [];
    return mesh;
  }

  removeBlock(pos) {
    const key = `${pos.x},${pos.y},${pos.z}`;
    const action = this.voxels.get(key);
    if (!action) return;

    this.scene.remove(action.mesh);
    this.voxels.delete(key);

    this.history.push({
      type: "remove",
      pos: { ...pos },
      mesh: action.mesh,
      color: action.color,
    });
    this.redoStack = [];
  }

  undo() {
    const action = this.history.pop();
    if (!action) return;

    const key = `${action.pos.x},${action.pos.y},${action.pos.z}`;
    if (action.type === "add") {
      this.scene.remove(action.mesh);
      this.voxels.delete(key);
    } else {
      this.scene.add(action.mesh);
      this.voxels.set(key, action);
    }
    this.redoStack.push(action);
  }

  redo() {
    const action = this.redoStack.pop();
    if (!action) return;

    const key = `${action.pos.x},${action.pos.y},${action.pos.z}`;
    if (action.type === "add") {
      this.scene.add(action.mesh);
      this.voxels.set(key, action);
    } else {
      this.scene.remove(action.mesh);
      this.voxels.delete(key);
    }
    this.history.push(action);
  }

  reset() {
    this.voxels.forEach((val) => this.scene.remove(val.mesh));
    this.voxels.clear();
    this.history = [];
    this.redoStack = [];
  }

  updateHighlight(raycaster, ignoreList = []) {
    const objectsToIntersect = [this.basePlane];

    // Add all voxels except those in the ignore list
    for (const voxel of this.voxels.values()) {
      if (!ignoreList.includes(voxel.mesh)) {
        objectsToIntersect.push(voxel.mesh);
      }
    }

    const intersects = raycaster.intersectObjects(objectsToIntersect);

    if (intersects.length > 0) {
      const intersect = intersects[0];
      const normal = intersect.face.normal.clone();
      const point = intersect.point
        .clone()
        .add(normal.clone().multiplyScalar(0.5));

      // World coords
      const wx = Math.floor(point.x + 0.5);
      const wy = Math.floor(point.y + 0.5);
      const wz = Math.floor(point.z + 0.5);

      // Map back to User coords: UserX=Height(WY), UserY=Width(WX), UserZ=Length(WZ)
      const userPos = { x: wy, y: wx, z: wz };

      if (this._isWithinBounds(userPos)) {
        this.highlighter.position.set(wx, wy, wz);
        this.highlighter.visible = true;
        return userPos;
      }
    }

    this.highlighter.visible = false;
    return null;
  }

  getBlockAt(raycaster) {
    const intersects = raycaster.intersectObjects(
      Array.from(this.voxels.values()).map((v) => v.mesh)
    );
    if (intersects.length > 0) {
      const mesh = intersects[0].object;
      const pos = mesh.position;
      // Map World back to User: UserX=Y, UserY=X, UserZ=Z
      return { x: pos.y, y: pos.x, z: pos.z };
    }
    return null;
  }

  updateGridTheme(isLight) {
    if (!this.grid) return;

    if (this.grid instanceof THREE.GridHelper) {
      if (isLight) {
        this.grid.material.color.setHex(0xaaaaaa);
        this.grid.material.vertexColors = false;
      } else {
        // Restore original dark mode colors
        this.grid.material.color.setHex(0xffffff); // Vertex colors handle the gray
        this.grid.material.vertexColors = true;
      }
    } else if (this.grid instanceof THREE.Group) {
      const color = isLight ? 0xaaaaaa : 0x555555;
      this.grid.children.forEach((line) => {
        if (line.material) {
          line.material.color.setHex(color);
        }
      });
    }
  }
}
