package app.bobmontag.editor;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(NativeEditorPlugin.class);
    super.onCreate(savedInstanceState);
  }
}
