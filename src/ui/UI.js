export class UI {
  constructor(worldState) {
    this.worldState = worldState; // Should contain refs to renderer, weather, animals, terrain
    this.init();
  }

  init() {
    const container = document.createElement("div");
    container.id = "control-panel";
    container.style.cssText = `
            position: absolute;
            top: 20px;
            right: 20px;
            background: rgba(0, 0, 0, 0.7);
            color: white;
            padding: 20px;
            border-radius: 10px;
            font-family: 'Inter', sans-serif;
            backdrop-filter: blur(5px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            display: flex;
            flex-direction: column;
            gap: 15px;
            min-width: 200px;
            z-index: 1000;
        `;

    container.innerHTML = `
            <h2 style="margin: 0; font-size: 18px; border-bottom: 1px solid #444; padding-bottom: 10px;">Simulation Controls</h2>
            
            <div class="control-group">
                <label>Time Speed</label>
                <input type="range" id="time-speed" min="0" max="100" value="10" style="width: 100%;">
            </div>

            <div class="control-group">
                <button id="toggle-rain" style="width: 100%; padding: 8px; cursor: pointer; background: #3498db; border: none; color: white; border-radius: 4px;">Toggle Rain</button>
            </div>

            <div class="control-label" style="font-size: 14px; color: #aaa;">Spawn Controls</div>
            <div class="control-group" style="display: flex; gap: 5px;">
                <button id="spawn-animal" style="flex: 1; padding: 8px; cursor: pointer; background: #2ecc71; border: none; color: white; border-radius: 4px;">Add Animal</button>
            </div>

            <div class="control-info" style="font-size: 12px; color: #888; margin-top: 10px;">
                WASD: Move Camera<br>
                Space/Shift: Up/Down<br>
                R: Toggle Rain
            </div>
        `;

    document.body.appendChild(container);

    this.setupEvents();
  }

  setupEvents() {
    document.getElementById("toggle-rain").onclick = () => {
      this.worldState.weather.toggleRain();
    };

    document.getElementById("spawn-animal").onclick = () => {
      this.worldState.animals.spawnOne();
    };

    const speedSlider = document.getElementById("time-speed");
    speedSlider.oninput = (e) => {
      const val = e.target.value / 10;
      this.worldState.renderer.setTimeMultiplier(val);
    };
  }
}
