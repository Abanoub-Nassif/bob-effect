package app.bobmontag.editor;

import androidx.media3.common.C;
import androidx.media3.common.audio.AudioProcessor;
import androidx.media3.common.audio.BaseAudioProcessor;
import java.nio.ByteBuffer;

/** Media3 wrapper around StudioDsp for 16-bit PCM. */
public class StudioSoundProcessor extends BaseAudioProcessor {
  private final float strength;
  private StudioDsp[] dsp;
  public StudioSoundProcessor(float strength) { this.strength = strength; }

  @Override protected AudioProcessor.AudioFormat onConfigure(AudioProcessor.AudioFormat in) throws UnhandledAudioFormatException {
    if (in.encoding != C.ENCODING_PCM_16BIT) throw new UnhandledAudioFormatException(in);
    dsp = new StudioDsp[in.channelCount];
    for (int i = 0; i < dsp.length; i++) dsp[i] = new StudioDsp(in.sampleRate, strength);
    return in;
  }

  @Override public void queueInput(ByteBuffer input) {
    int n = input.remaining();
    ByteBuffer out = replaceOutputBuffer(n);
    int ch = dsp.length, c = 0;
    while (input.remaining() >= 2) {
      float s = input.getShort() / 32768f;
      float y = dsp[c].process(s);
      out.putShort((short) Math.max(-32768, Math.min(32767, Math.round(y * 32767f))));
      if (++c == ch) c = 0;
    }
    out.flip();
  }
}
