package app.bobmontag.editor;

import android.content.Context;
import android.opengl.GLES20;
import androidx.media3.common.GlObjectsProvider;
import androidx.media3.common.GlTextureInfo;
import androidx.media3.common.VideoFrameProcessingException;
import androidx.media3.common.util.GlProgram;
import androidx.media3.common.util.GlUtil;
import androidx.media3.common.util.Size;
import androidx.media3.effect.BaseGlShaderProgram;
import androidx.media3.effect.GlEffect;
import androidx.media3.effect.GlShaderProgram;

/**
 * One full-frame fragment-shader pass. The GLSL source comes from the web layer, the same
 * string the preview uses, so preview and export match. Uniforms: uTexSampler, uTime (seconds
 * of output time), uA/uB (active window), uP (strength 0..1), uRes (frame size in pixels).
 */
public class ShaderEffect implements GlEffect {
  private static final String VS =
      "attribute vec4 aFramePosition;\nvarying vec2 vTexSamplingCoord;\n"
      + "void main(){gl_Position=aFramePosition;vTexSamplingCoord=aFramePosition.xy*0.5+0.5;}\n";
  private final String fs; private final float a, b, p;

  public ShaderEffect(String fs, float a, float b, float p) { this.fs = fs; this.a = a; this.b = b; this.p = p; }

  @Override
  public GlShaderProgram toGlShaderProgram(Context context, boolean useHdr) throws VideoFrameProcessingException {
    return new Program(useHdr, fs, a, b, p);
  }

  private static final class Program extends BaseGlShaderProgram {
    private final GlProgram gl; private final float a, b, p; private int w = 1, h = 1;

    Program(boolean useHdr, String fs, float a, float b, float p) throws VideoFrameProcessingException {
      super(useHdr, 1);
      this.a = a; this.b = b; this.p = p;
      try {
        gl = new GlProgram(VS, fs);
        gl.setBufferAttribute("aFramePosition", GlUtil.getNormalizedCoordinateBounds(), 4);
      } catch (GlUtil.GlException e) { throw new VideoFrameProcessingException(e); }
    }

    @Override public Size configure(int inputWidth, int inputHeight) { w = inputWidth; h = inputHeight; return new Size(w, h); }

    @Override
    public void drawFrame(int inputTexId, long presentationTimeUs) throws VideoFrameProcessingException {
      try {
        gl.use();
        gl.setSamplerTexIdUniform("uTexSampler", inputTexId, 0);
        // GLSL drops uniforms the shader never reads; Media3 throws if we set a missing one.
        gl.setFloatsUniformIfPresent("uTime", new float[]{presentationTimeUs / 1_000_000f});
        gl.setFloatsUniformIfPresent("uA", new float[]{a});
        gl.setFloatsUniformIfPresent("uB", new float[]{b});
        gl.setFloatsUniformIfPresent("uP", new float[]{p});
        gl.setFloatsUniformIfPresent("uRes", new float[]{w, h});
        gl.bindAttributesAndUniforms();
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        GlUtil.checkGlError();
      } catch (GlUtil.GlException e) { throw new VideoFrameProcessingException(e, presentationTimeUs); }
    }

    @Override public void release() throws VideoFrameProcessingException {
      super.release();
      try { gl.delete(); } catch (GlUtil.GlException e) { throw new VideoFrameProcessingException(e); }
    }
  }
}
