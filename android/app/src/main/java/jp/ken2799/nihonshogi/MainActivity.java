package jp.ken2799.nihonshogi;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.OutputStream;
import java.util.Collections;

public class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String START = ORIGIN + "/assets/www/index.html";
    private static final int OPEN = 41, SAVE = 42;
    private WebView webView;
    private ValueCallback<Uri[]> picker;
    private JavaScriptReplyProxy reply;
    private String encoded;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !START.equals(request.getUrl().toString());
            }
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (!START.equals(view.getUrl()) || picker != null || reply != null) return false;
                Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                picker = callback;
                try { startActivityForResult(open, OPEN); }
                catch (RuntimeException e) { picker = null; callback.onReceiveValue(null); }
                return true;
            }
        });
        // No filesystem paths or storage permissions. Only the bundled main frame
        // can request a system Save As dialog, and the user selects its destination.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(webView, "ShogiFiles",
                    Collections.singleton(ORIGIN), (view, message, origin, main, channel) -> {
                if (!main || !START.equals(view.getUrl())) return;
                String data = message.getData();
                int split = data == null ? -1 : data.indexOf('\n');
                if (reply != null || picker != null || split < 1 || split > 90
                        || data.length() > 24 * 1024 * 1024) {
                    channel.postMessage("error");
                    return;
                }
                String name = data.substring(0, split);
                if (!name.matches("[a-zA-Z0-9将棋日和_-]+\\.(json(\\.gz)?|kif|png)")) {
                    channel.postMessage("error");
                    return;
                }
                String mime = name.endsWith(".gz") ? "application/gzip"
                        : name.endsWith(".kif") ? "application/octet-stream"
                        : name.endsWith(".png") ? "image/png" : "application/json";
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(mime).putExtra(Intent.EXTRA_TITLE, name);
                reply = channel;
                encoded = data.substring(split + 1);
                try { startActivityForResult(save, SAVE); }
                catch (RuntimeException e) { finishSave("error"); }
            });
        }
        webView.loadUrl(START);
    }

    private void finishSave(String status) {
        JavaScriptReplyProxy recipient = reply;
        encoded = null;
        reply = null;
        if (recipient != null && !isDestroyed()) recipient.postMessage(status);
    }

    @Override
    protected void onActivityResult(int code, int result, Intent intent) {
        super.onActivityResult(code, result, intent);
        Uri uri = result == RESULT_OK && intent != null ? intent.getData() : null;
        boolean valid = uri != null && "content".equals(uri.getScheme()) && uri.getAuthority() != null;
        if (code == OPEN && picker != null) {
            ValueCallback<Uri[]> waiting = picker;
            picker = null;
            waiting.onReceiveValue(valid ? new Uri[]{uri} : null);
        } else if (code == SAVE && reply != null) {
            if (!valid) { finishSave(result == RESULT_CANCELED ? "cancel" : "error"); return; }
            final String payload = encoded;
            new Thread(() -> {
                try (OutputStream output = getContentResolver().openOutputStream(uri, "wt")) {
                    if (output == null) throw new java.io.IOException();
                    output.write(Base64.decode(payload, Base64.NO_WRAP));
                } catch (Exception e) {
                    runOnUiThread(() -> finishSave("error"));
                    return;
                }
                runOnUiThread(() -> finishSave("saved"));
            }, "shogi-export").start();
        }
    }

    @Override
    public void onBackPressed() {
        webView.evaluateJavascript("Boolean(window.shogiBack && window.shogiBack())", handled -> {
            if (!"true".equals(handled) && !isFinishing()) finish();
        });
    }
}
