// Card gesture state machine (pure, DOM-free, unit-tested). One pointer at a time; one commit per
// drag. The HUD supplies hitTest(x,y) -> target and validate(uid, target) -> {ok, reason}.
export const GS = Object.freeze({
  IDLE: 'Idle', PRESSED: 'CardPressed', DRAGGING: 'CardDragging', TARGETING: 'Targeting',
  VALID: 'ValidTarget', INVALID: 'InvalidTarget', COMMIT: 'CommitPending', CANCELLED: 'Cancelled',
});

export class CardGesture {
  constructor({ threshold = 14, hitTest, validate, onCommit, onChange = () => {}, onTap = () => {} }) {
    Object.assign(this, { threshold, hitTest, validate, onCommit, onChange, onTap });
    this.reset();
  }
  reset() {
    this.state = GS.IDLE;
    this.pointerId = null;
    this.uid = null;
    this.start = null;
    this.pos = null;
    this.target = null;
    this.result = null;
    this.committed = false;
  }
  #set(state) { this.state = state; this.onChange(this); }

  down(pointerId, uid, x, y) {
    if (this.state !== GS.IDLE) return false; // multi-touch protection: second finger ignored
    this.pointerId = pointerId; this.uid = uid; this.start = { x, y }; this.pos = { x, y };
    this.#set(GS.PRESSED);
    return true;
  }

  move(pointerId, x, y) {
    if (pointerId !== this.pointerId) return;
    this.pos = { x, y };
    if (this.state === GS.PRESSED) {
      if (Math.hypot(x - this.start.x, y - this.start.y) < this.threshold) return;
      this.#set(GS.DRAGGING);
    }
    if ([GS.DRAGGING, GS.TARGETING, GS.VALID, GS.INVALID].includes(this.state)) {
      this.target = this.hitTest(x, y);
      if (!this.target || this.target.kind === 'none') { this.result = null; this.#set(GS.TARGETING); return; }
      this.result = this.validate(this.uid, this.target);
      this.#set(this.result.ok ? GS.VALID : GS.INVALID);
    }
  }

  /** Returns 'commit' | 'tap' | 'cancel' | null. Exactly one commit per gesture. */
  up(pointerId, x, y) {
    if (pointerId !== this.pointerId) return null;
    if (this.state === GS.PRESSED) { const uid = this.uid; this.reset(); this.onChange(this); this.onTap(uid); return 'tap'; }
    // Release where the finger already was: commit exactly the target the preview showed (no
    // re-hit-test that could land on an overlay opened while dwelling). Moved since: re-resolve.
    if (x !== undefined && (!this.pos || Math.hypot(x - this.pos.x, y - this.pos.y) > 2)) this.move(pointerId, x, y);
    if (this.state === GS.VALID && !this.committed) {
      this.committed = true;
      this.#set(GS.COMMIT);
      const { uid, target } = this;
      this.reset();
      this.onChange(this);
      this.onCommit(uid, target);
      return 'commit';
    }
    return this.cancel('invalid_release');
  }

  cancel(reason = 'cancel') {
    if (this.state === GS.IDLE) return null;
    this.lastCancel = reason;
    this.#set(GS.CANCELLED);
    this.reset();
    this.onChange(this);
    return 'cancel';
  }
}
