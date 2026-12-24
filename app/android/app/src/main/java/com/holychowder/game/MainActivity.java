package com.holychowder.game;

import android.os.Bundle;
import android.webkit.JavascriptInterface;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private volatile boolean covered = false;

    // Lets the game hold still while another window, such as Android's full screen notice, is on top of it.
    public class HolyWindow {

        @JavascriptInterface
        public boolean isCovered() {
            return covered;
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        hideBars();
        if (getBridge() != null) getBridge().getWebView().addJavascriptInterface(new HolyWindow(), "HolyWindow");
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        covered = !hasFocus;
        if (hasFocus) hideBars();
    }

    // Full screen, so a steering thumb near the edge does not trigger the system back swipe.
    private void hideBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
