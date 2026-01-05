export class Toolbar {
  constructor(uiLayer, editor) {
    this.uiLayer = uiLayer;
    this.editor = editor;
    this.currentColor = "#ffffff";
    this.currentTool = "brush"; // "brush" or "eraser"
    this.init();
    // Set initial cursor
    const canvas = document.querySelector("#app-canvas");
    if (canvas) canvas.classList.add("cursor-brush");
  }

  init() {
    const toolbar = document.createElement("div");
    toolbar.id = "editor-toolbar";
    toolbar.style.cssText = `
            position: absolute;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: var(--ui-bg);
            padding: 15px;
            border-radius: 12px;
            display: flex;
            gap: 20px;
            align-items: center;
            border: 1px solid var(--ui-border);
            backdrop-filter: blur(5px);
            color: var(--text-color);
        `;

    toolbar.innerHTML = `
            <div class="control-section">
                <label style="color: #888; font-size: 10px; display: block; margin-bottom: 5px;">PALETTE</label>
                <div style="display: flex; gap: 8px;">
                    <div class="color-swatch active" style="background: #ffffff; width: 24px; height: 24px; border-radius: 4px; cursor: pointer; border: 2px solid #3498db;"></div>
                    <div class="color-swatch" style="background: #e74c3c; width: 24px; height: 24px; border-radius: 4px; cursor: pointer; border: 2px solid transparent;"></div>
                    <div class="color-swatch" style="background: #2ecc71; width: 24px; height: 24px; border-radius: 4px; cursor: pointer; border: 2px solid transparent;"></div>
                    <div class="color-swatch" style="background: #f1c40f; width: 24px; height: 24px; border-radius: 4px; cursor: pointer; border: 2px solid transparent;"></div>
                    <div class="color-swatch" style="background: #9b59b6; width: 24px; height: 24px; border-radius: 4px; cursor: pointer; border: 2px solid transparent;"></div>
                    <input type="color" id="custom-color" value="#ffffff" style="width: 24px; height: 24px; padding: 0; border: none; background: none; cursor: pointer;">
                </div>
            </div>

            <div style="width: 1px; height: 40px; background: #333;"></div>

            <div class="control-section">
                <label style="color: #888; font-size: 10px; display: block; margin-bottom: 5px;">TOOLS</label>
                <div style="display: flex; gap: 8px;">
                    <button id="tool-brush" class="tool-btn active" title="Brush (B) - Smart Mode" style="background: #3498db; border: none; color: white; padding: 5px 10px; border-radius: 4px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        Brush
                    </button>
                    <button id="tool-hand" class="tool-btn" title="View/Rotate (H)" style="background: #222; border: 1px solid #444; color: white; padding: 5px 10px; border-radius: 4px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        ✋ View
                    </button>
                    <button id="tool-eraser" class="tool-btn" title="Eraser (E)" style="background: #222; border: 1px solid #444; color: white; padding: 5px 10px; border-radius: 4px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        Eraser
                    </button>
                </div>
            </div>

            <div style="width: 1px; height: 40px; background: #333;"></div>

            <div class="control-section">
                <label style="color: #888; font-size: 10px; display: block; margin-bottom: 5px;">HISTORY</label>
                <div style="display: flex; gap: 8px;">
                    <button id="undo-btn" title="Undo (Ctrl+Z)" style="background: #222; border: 1px solid #444; color: white; padding: 5px 10px; border-radius: 4px; cursor: pointer;">Undo</button>
                    <button id="redo-btn" title="Redo (Ctrl+Y)" style="background: #222; border: 1px solid #444; color: white; padding: 5px 10px; border-radius: 4px; cursor: pointer;">Redo</button>
                    <button id="reset-btn" style="background: #c0392b; border: none; color: white; padding: 5px 10px; border-radius: 4px; cursor: pointer;">Reset</button>
                </div>
            </div>

            <div style="width: 1px; height: 40px; background: #333;"></div>

            <div class="control-section">
                <label style="color: #888; font-size: 10px; display: block; margin-bottom: 5px;">THEME</label>
                <button id="theme-btn" style="background: #222; border: 1px solid #444; color: white; padding: 5px 10px; border-radius: 4px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                    <span class="theme-icon">🌙</span> Dark
                </button>
            </div>

            <div style="width: 1px; height: 40px; background: #333;"></div>

            <div class="control-section">
                <label style="color: #888; font-size: 10px; display: block; margin-bottom: 5px;">AXES</label>
                <div style="color: white; font-size: 12px; display: flex; gap: 10px;">
                    <span><b style="color: #e74c3c;">X</b> Height</span>
                    <span><b style="color: #2ecc71;">Y</b> Width</span>
                    <span><b style="color: #3498db;">Z</b> Length</span>
                </div>
            </div>

            <div style="width: 1px; height: 40px; background: #333;"></div>

            <div class="control-section">
                <label style="color: #888; font-size: 10px; display: block; margin-bottom: 5px;">FILE</label>
                <div style="display: flex; gap: 8px;">
                    <button id="export-btn" title="Export PNG" style="background: #27ae60; border: none; color: white; padding: 5px 10px; border-radius: 4px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <span>📷</span> Export
                    </button>
                </div>
            </div>
        `;

    this.uiLayer.appendChild(toolbar);
    this.setupEvents();
  }

  setupEvents() {
    // Color swatches
    const swatches = this.uiLayer.querySelectorAll(".color-swatch");
    swatches.forEach((swatch) => {
      swatch.onclick = () => {
        swatches.forEach((s) => (s.style.borderColor = "transparent"));
        swatch.style.borderColor = "#3498db";
        this.currentColor = swatch.style.backgroundColor;
        document.getElementById("custom-color").value = this.rgbToHex(
          this.currentColor
        );
      };
    });

    document.getElementById("custom-color").oninput = (e) => {
      this.currentColor = e.target.value;
      swatches.forEach((s) => (s.style.borderColor = "transparent"));
    };

    // Theme toggle
    const themeBtn = document.getElementById("theme-btn");
    themeBtn.onclick = () => {
      document.body.classList.toggle("light-theme");
      const isLight = document.body.classList.contains("light-theme");
      themeBtn.innerHTML = isLight
        ? '<span class="theme-icon">☀️</span> Light'
        : '<span class="theme-icon">🌙</span> Dark';

      // Event to notify main script to update 3D scene
      window.dispatchEvent(
        new CustomEvent("themechanged", { detail: { isLight } })
      );
    };

    // Tool toggle
    const brushBtn = document.getElementById("tool-brush");
    const handBtn = document.getElementById("tool-hand");
    const eraserBtn = document.getElementById("tool-eraser");

    const setTool = (tool) => {
      this.currentTool = tool;
      brushBtn.classList.toggle("active", tool === "brush");
      handBtn.classList.toggle("active", tool === "hand");
      eraserBtn.classList.toggle("active", tool === "eraser");

      const canvas = document.querySelector("#app-canvas");
      if (canvas) {
        canvas.classList.toggle("cursor-brush", tool === "brush");
        canvas.classList.toggle("cursor-grab", tool === "hand");
        canvas.classList.toggle("cursor-eraser", tool === "eraser");
      }

      brushBtn.style.background = tool === "brush" ? "#3498db" : "#222";
      brushBtn.style.border = tool === "brush" ? "none" : "1px solid #444";

      handBtn.style.background = tool === "hand" ? "#3498db" : "#222";
      handBtn.style.border = tool === "hand" ? "none" : "1px solid #444";

      eraserBtn.style.background = tool === "eraser" ? "#3498db" : "#222";
      eraserBtn.style.border = tool === "eraser" ? "none" : "1px solid #444";

      // Dispatch event for main.js to handle OrbitControl changes
      window.dispatchEvent(
        new CustomEvent("toolchanged", { detail: { tool } })
      );
    };

    brushBtn.onclick = () => setTool("brush");
    handBtn.onclick = () => setTool("hand");
    eraserBtn.onclick = () => setTool("eraser");

    // History buttons
    document.getElementById("undo-btn").onclick = () => this.editor.undo();
    document.getElementById("redo-btn").onclick = () => this.editor.redo();
    document.getElementById("reset-btn").onclick = () => {
      if (confirm("Are you sure you want to reset the entire canvas?")) {
        this.editor.reset();
      }
    };

    // Keyboard shortcuts
    window.onkeydown = (e) => {
      if (e.ctrlKey && e.key === "z") this.editor.undo();
      if (e.ctrlKey && e.key === "y") this.editor.redo();
      if (e.key.toLowerCase() === "b") setTool("brush");
      if (e.key.toLowerCase() === "h") setTool("hand");
      if (e.key.toLowerCase() === "e") setTool("eraser");
    };

    // Export button
    const exportBtn = document.getElementById("export-btn");
    exportBtn.onclick = () => {
      window.dispatchEvent(new CustomEvent("export-image"));
    };
  }

  rgbToHex(rgb) {
    if (rgb.startsWith("#")) return rgb;
    const match = rgb.match(/\d+/g);
    if (!match) return "#ffffff";
    return (
      "#" +
      match
        .map((x) => {
          const hex = parseInt(x).toString(16);
          return hex.length === 1 ? "0" + hex : hex;
        })
        .join("")
    );
  }
}
