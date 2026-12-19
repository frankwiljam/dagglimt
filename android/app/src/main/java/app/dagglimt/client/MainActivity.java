package app.dagglimt.client;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.net.URI;

public final class MainActivity extends Activity {
    private EditText address;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout form = new LinearLayout(this);
        form.setOrientation(LinearLayout.VERTICAL);
        form.setGravity(Gravity.CENTER_VERTICAL);
        int pad = Math.round(24 * getResources().getDisplayMetrics().density);
        form.setPadding(pad, pad, pad, pad);
        TextView title = new TextView(this);
        title.setText("Dagglimt");
        title.setTextSize(32);
        form.addView(title);
        TextView info = new TextView(this);
        info.setText("Ange HTTPS-adressen till din egen server. Adressen sparas på telefonen.");
        form.addView(info);
        address = new EditText(this);
        address.setHint("https://dagglimt.example.org");
        address.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        address.setSingleLine(true);
        String saved = getPreferences(MODE_PRIVATE).getString("server", "");
        address.setText(saved);
        form.addView(address);
        Button open = new Button(this);
        open.setText("Spara och öppna");
        open.setOnClickListener(v -> launch());
        form.addView(open);
        Button clear = new Button(this);
        clear.setText("Glöm serveradress");
        clear.setOnClickListener(v -> {
            getPreferences(MODE_PRIVATE).edit().remove("server").apply();
            address.setText("");
        });
        form.addView(clear);
        setContentView(form);
        if (state == null && !saved.isEmpty()) launch();
    }

    private void launch() {
        try {
            URI uri = URI.create(address.getText().toString().trim());
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null
                    || uri.getRawUserInfo() != null || uri.getRawQuery() != null
                    || uri.getRawFragment() != null || uri.getPort() > 65535
                    || uri.getPort() == 0 || !uri.getPath().matches("/?")) {
                throw new IllegalArgumentException();
            }
            String origin = "https://" + uri.getRawAuthority();
            Intent tab = new Intent(Intent.ACTION_VIEW, Uri.parse(origin));
            Bundle extras = new Bundle();
            extras.putBinder("android.support.customtabs.extra.SESSION", null);
            tab.putExtras(extras);
            tab.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", 0xff19594e);
            startActivity(tab);
            getPreferences(MODE_PRIVATE).edit().putString("server", origin).apply();
        } catch (IllegalArgumentException ex) {
            address.setError("Ange endast https:// och värdnamn, eventuellt med port.");
        } catch (ActivityNotFoundException ex) {
            address.setError("Installera en webbläsare för att öppna Dagglimt.");
        }
    }
}
