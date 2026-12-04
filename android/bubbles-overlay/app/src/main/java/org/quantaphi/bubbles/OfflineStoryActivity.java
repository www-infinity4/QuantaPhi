package org.quantaphi.bubbles;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/** Native, opt-in experimental story lab. Never forwards text to online chat,
 * wallet, memory, or tool execution. One fixed Termux command per user tap. */
public final class OfflineStoryActivity extends Activity {
    private static final String ACTION = "org.quantaphi.bubbles.OFFLINE_STORY_RESULT";
    private static String pendingId;
    private static long deadline;
    private static String result = "";
    private static String message = "Enter a story starter.";
    private static boolean passed;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private EditText input;
    private TextView status, output;
    private Button generate, speak;
    private TextToSpeech tts;
    private boolean localVoice;
    private final Runnable refresh = new Runnable() {
        @Override public void run() {
            if (pendingId != null && SystemClock.elapsedRealtime() >= deadline) {
                pendingId = null;
                passed = false;
                message = "No verified Termux result arrived. Check the installed engine and permission.";
            }
            status.setText(message);
            output.setText(result);
            generate.setEnabled(pendingId == null);
            speak.setEnabled(passed && pendingId == null && localVoice);
            ui.postDelayed(this, 400);
        }
    };
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        ScrollView scroll = new ScrollView(this);
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        int pad = (int)(16 * getResources().getDisplayMetrics().density);
        layout.setPadding(pad, pad, pad, pad);
        TextView title = new TextView(this);
        title.setText("Bubbles · Offline story lab");
        title.setTextSize(22);
        layout.addView(title);
        TextView explanation = new TextView(this);
        explanation.setText("Experimental local story generator (not a general assistant). Your starter stays on this phone. No cloud fallback or wallet actions.");
        explanation.setTextSize(16);
        layout.addView(explanation);
        input = new EditText(this);
        input.setHint("Once upon a time...");
        input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(240)});
        layout.addView(input);
        generate = new Button(this);
        generate.setText("Generate locally");
        generate.setOnClickListener(v -> generateStory());
        layout.addView(generate);
        status = new TextView(this);
        status.setTextSize(16);
        layout.addView(status);
        output = new TextView(this);
        output.setTextSize(18);
        output.setTextIsSelectable(true);
        layout.addView(output);
        speak = new Button(this);
        speak.setText("Read aloud (offline voice)");
        speak.setEnabled(false);
        speak.setOnClickListener(v -> {
            if (!passed || !localVoice || tts == null || pendingId != null) return;
            Voice voice = tts.getVoice();
            if (!usable(voice)) { localVoice = false; return; }
            tts.speak(result, TextToSpeech.QUEUE_FLUSH, null, UUID.randomUUID().toString());
        });
        layout.addView(speak);
        Button close = new Button(this);
        close.setText("Return to Bubbles");
        close.setOnClickListener(v -> finish());
        layout.addView(close);
        scroll.addView(layout);
        setContentView(scroll);
        tts = new TextToSpeech(this, code -> ui.post(() -> {
            if (isDestroyed() || tts == null || code != TextToSpeech.SUCCESS) return;
            Set<Voice> voices = tts.getVoices();
            if (voices == null) return;
            for (Voice voice : voices) {
                if (usable(voice) && tts.setVoice(voice) == TextToSpeech.SUCCESS) {
                    localVoice = true;
                    break;
                }
            }
        }));
    }
    private static boolean usable(Voice voice) {
        return voice != null && !voice.isNetworkConnectionRequired()
            && Locale.ENGLISH.getLanguage().equals(voice.getLocale().getLanguage())
            && (voice.getFeatures() == null || !voice.getFeatures().contains("notInstalled"));
    }
    @Override protected void onResume() { super.onResume(); ui.removeCallbacks(refresh); ui.post(refresh); }
    @Override protected void onPause() { ui.removeCallbacks(refresh); super.onPause(); }
    @Override protected void onDestroy() {
        ui.removeCallbacksAndMessages(null);
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        super.onDestroy();
    }
    private void generateStory() {
        if (pendingId != null) return;
        String[] args;
        try { args = OfflineStoryRequest.arguments(input.getText().toString()); }
        catch (IllegalArgumentException invalid) { message = invalid.getMessage(); return; }
        if (!TermuxProbe.installed(this)) { message = "Termux is not visible or installed."; return; }
        if (checkSelfPermission(TermuxProbe.PERMISSION) != PackageManager.PERMISSION_GRANTED) {
            message = "Grant Termux command permission, then tap Generate locally again.";
            try { requestPermissions(new String[]{TermuxProbe.PERMISSION}, 72); }
            catch (RuntimeException denied) { message = "Android blocked Termux permission."; }
            return;
        }
        String id = UUID.randomUUID().toString();
        Intent callback = new Intent(this, ResultReceiver.class).setAction(ACTION)
            .setData(Uri.parse("bubbles-story:" + id)).putExtra("story_id", id);
        PendingIntent pending = PendingIntent.getBroadcast(this, 0, callback,
            PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_MUTABLE);
        Intent request = new Intent("com.termux.RUN_COMMAND");
        request.setClassName("com.termux", "com.termux.app.RunCommandService");
        request.putExtra("com.termux.RUN_COMMAND_PATH", OfflineStoryRequest.COMMAND);
        request.putExtra("com.termux.RUN_COMMAND_ARGUMENTS", args);
        request.putExtra("com.termux.RUN_COMMAND_WORKDIR", OfflineStoryRequest.HOME);
        request.putExtra("com.termux.RUN_COMMAND_BACKGROUND", true);
        request.putExtra("com.termux.RUN_COMMAND_COMMAND_LABEL", "Bubbles local story");
        request.putExtra("com.termux.RUN_COMMAND_PENDING_INTENT", pending);
        pendingId = id;
        deadline = SystemClock.elapsedRealtime() + 90000L;
        passed = false;
        result = "";
        message = "Generating on this phone...";
        try { startService(request); }
        catch (RuntimeException error) {
            pending.cancel(); pendingId = null;
            message = "Termux rejected the command. Check its external-app permission.";
        }
    }
    /** Explicit, non-exported callback. Only the current request can finish. */
    public static final class ResultReceiver extends BroadcastReceiver {
        @Override public void onReceive(Context context, Intent intent) {
            if (intent == null || !ACTION.equals(intent.getAction())) return;
            String id = intent.getStringExtra("story_id");
            if (pendingId == null || !pendingId.equals(id)) return;
            Bundle bundle = intent.getBundleExtra("result");
            passed = bundle != null && OfflineStoryRequest.acceptsResult(pendingId, id,
                bundle.getInt("exitCode", -999), bundle.getInt("err", -999),
                bundle.getString("stdout"));
            pendingId = null;
            result = passed ? bundle.getString("stdout").trim() : "";
            message = passed ? "Local story generated." : "Local generation failed or returned no verified result.";
        }
    }
}
