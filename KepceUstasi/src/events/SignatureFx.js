// SignatureFx — visual-only effects of the costume signature shots (V1.4.x, recovered from the VC18 bundle).
// No gameplay effect: damage, hit timing and targets are decided by the battle logic before these run.
export function signatureImpact(scene, x, y, fx, big = false) {
  if (scene.lowMotion || !fx) return;
  const count = big ? 8 : 5;
  for (let j = 0; j < count; j++) {
    const a = (j * Math.PI * 2) / count;
    const dist = big ? 32 : 24;
    const p = scene.add.rectangle(x, y, j % 2 ? 4 : 6, j % 2 ? 4 : 6, j % 2 ? fx.shade : fx.color).setDepth(56);
    scene.tweens.add({ targets: p, x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist, alpha: 0, scale: 0.25, duration: 220 / scene.speed, onComplete: () => p.destroy() });
  }
}
export function signatureTrail(scene, x, y, fx) {
  if (scene.lowMotion || !fx) return;
  const p = scene.add.rectangle(x, y, 5, 5, fx.color, 0.7).setDepth(49);
  scene.tweens.add({ targets: p, alpha: 0, scale: 0.2, duration: 160 / scene.speed, onComplete: () => p.destroy() });
}
