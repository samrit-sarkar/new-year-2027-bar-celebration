export type Parallax = { x: number; y: number };

export class GyroscopeController {
  private parallax: Parallax = { x: 0, y: 0 };
  private listening = false;

  getValue() {
    return this.parallax;
  }

  setPointer(x: number, y: number) {
    this.parallax = { x, y };
  }

  async enable() {
    if (typeof DeviceOrientationEvent === "undefined") return false;
    const DeviceEvent = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof DeviceEvent.requestPermission === "function") {
      const permission = await DeviceEvent.requestPermission();
      if (permission !== "granted") return false;
    }
    if (!this.listening) {
      window.addEventListener("deviceorientation", this.onOrientation);
      this.listening = true;
    }
    return true;
  }

  disable() {
    window.removeEventListener("deviceorientation", this.onOrientation);
    this.listening = false;
  }

  private onOrientation = (event: DeviceOrientationEvent) => {
    const gamma = Math.max(-35, Math.min(35, event.gamma ?? 0));
    const beta = Math.max(-35, Math.min(35, event.beta ?? 0));
    this.parallax = { x: gamma / 35, y: beta / 35 };
  };
}
