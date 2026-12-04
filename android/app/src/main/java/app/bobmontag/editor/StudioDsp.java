package app.bobmontag.editor;

/** Voice clean-up for one channel: high-pass, noise gate, compressor, makeup gain, soft limiter. */
public class StudioDsp {
  private final float hpA, aAtk, aRel, gateThr, gateFloor, cThr, ratio, makeup;
  private float x1, y1, env, gGate = 1f, gComp = 1f;

  /** strength 0..1 */
  public StudioDsp(int rate, float strength) {
    float fc = 90f;
    hpA = (float) Math.exp(-2 * Math.PI * fc / rate);
    aAtk = (float) Math.exp(-1.0 / (0.004 * rate));
    aRel = (float) Math.exp(-1.0 / (0.12 * rate));
    gateThr = 0.004f + 0.012f * strength;      // about -48 dB to -36 dB
    gateFloor = 1f - 0.9f * strength;           // how far quiet parts are pushed down
    cThr = 0.125f;                              // -18 dB
    ratio = 1f + 3f * strength;                 // up to 4:1
    makeup = 1f + 1.2f * strength;
  }

  public float process(float in) {
    float hp = hpA * (y1 + in - x1);           // 1st order high-pass
    x1 = in; y1 = hp;
    float a = Math.abs(hp);
    env = a > env ? aAtk * env + (1 - aAtk) * a : aRel * env + (1 - aRel) * a;
    float gTarget = env < gateThr ? gateFloor : 1f;
    gGate += (gTarget - gGate) * (gTarget < gGate ? 0.002f : 0.02f);
    float y = hp * gGate;
    float lvl = Math.max(env * gGate, 1e-5f);
    float cg = 1f;
    if (lvl > cThr) cg = (float) Math.pow(lvl / cThr, 1f / ratio - 1f);
    gComp += (cg - gComp) * (cg < gComp ? 0.02f : 0.0015f);
    y *= gComp * makeup;
    return (float) Math.tanh(y);               // soft limiter
  }
}
