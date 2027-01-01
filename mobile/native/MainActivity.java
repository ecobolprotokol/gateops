package com.gateops.mobile;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Button;
import android.widget.ImageView;
import android.view.Gravity;
import android.view.View;
import android.view.View.OnSystemUiVisibilityChangeListener;
import android.view.WindowManager;
import android.widget.LinearLayout.LayoutParams;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewFeature;

public class MainActivity extends Activity {
    private WebView web;
    private LinearLayout root;
    private LinearLayout errorPanel;
    private TextView errorMessage;
    private String retryUrl = HOME;

    private PermissionRequest pendingCamera;
    private GeolocationPermissions.Callback pendingLocation;
    private String pendingOrigin;

    private static final int REQ_CAMERA = 41;
    private static final int REQ_LOCATION = 42;
    private static final int REQ_BACKGROUND_LOCATION = 43;
    private static final int REQ_GPS_LOCATION = 45;
    private static final String HOME = "https://yonzipur.vercel.app/";

    private static boolean backgroundGpsStarted = false;
    private boolean isOnline = true;
    private BroadcastReceiver connectivityReceiver;
    private boolean pendingStartGps = false;
    private boolean immersiveMode = false;

    private void showLoadError(String url) {
        retryUrl = allowed(Uri.parse(url == null ? "" : url)) ? url : HOME;
        web.setVisibility(View.GONE);
        errorPanel.setVisibility(View.VISIBLE);
    }

    private void hideLoadError() {
        web.setVisibility(View.VISIBLE);
        errorPanel.setVisibility(View.GONE);
    }

    private void retryLoad() {
        errorPanel.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        web.loadUrl(retryUrl);
    }

    private boolean granted(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean isNetworkAvailable() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return true;
        Network network = cm.getActiveNetwork();
        if (network == null) return false;
        NetworkCapabilities caps = cm.getNetworkCapabilities(network);
        return caps != null && (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
            || caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
            || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
    }

    private void clearPending() {
        if (pendingCamera != null) { pendingCamera.deny(); pendingCamera = null; }
        if (pendingLocation != null) { pendingLocation.invoke(pendingOrigin, false, false); pendingLocation = null; }
    }

    private void updateOnlineStatus(boolean online) {
        if (isOnline == online) return;
        isOnline = online;
        runOnUiThread(() -> {
            if (web != null) {
                web.evaluateJavascript("window.onNetworkStatusChanged && window.onNetworkStatusChanged(" + online + ")", null);
            }
        });
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);

        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setAllowFileAccessFromFileURLs(false);
        web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
        web.getSettings().setSupportMultipleWindows(false);
        web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.getSettings().setGeolocationEnabled(true);

        // Bridge WebAuthn requests from this first-party WebView to Android
        // Credential Manager. The relying-party domain must publish
        // /.well-known/assetlinks.json for this APK signing certificate.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_AUTHENTICATION)) {
            WebSettingsCompat.setWebAuthenticationSupport(
                web.getSettings(),
                WebSettingsCompat.WEB_AUTHENTICATION_SUPPORT_FOR_APP
            );
        }

        // Enable WebView caching for faster subsequent loads and offline resilience
        web.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);

        // Configure WebView for clean mobile display: disable pinch zoom and
        // overview/zoom controls, use wide viewport so web content scales to
        // device width without horizontal scrolling.
        web.getSettings().setBuiltInZoomControls(false);
        web.getSettings().setDisplayZoomControls(false);
        web.getSettings().setLoadWithOverviewMode(true);
        web.getSettings().setUseWideViewPort(true);

        // Expose JavaScript interface for Android-native GPS background control
        web.addJavascriptInterface(new GateOpsJsInterface(this), "GateOpsAndroid");

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);

        // NOTE: Do NOT call GeolocationPermissions.getInstance().clearAll() here.
        // Clearing grants on every start breaks background tracking continuity.
        // Location grants are managed by the OS and re-confirmed via onGeolocationPermissionsShowPrompt.

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) showLoadError(request.getUrl().toString());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (isNetworkAvailable()) hideLoadError();
                // Notify page of network status after load
                runOnUiThread(() -> {
                    if (web != null) {
                        web.evaluateJavascript("window.onNetworkStatusChanged && window.onNetworkStatusChanged(" + isNetworkAvailable() + ")", null);
                    }
                });
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !allowed(request.getUrl());
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                if (!allowed(request.getOrigin()) || !allowed(Uri.parse(web.getUrl() == null ? "" : web.getUrl())) ||
                    !java.util.Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                    request.deny(); return;
                }
                if (pendingCamera != null || pendingLocation != null) { request.deny(); return; }
                if (granted(android.Manifest.permission.CAMERA)) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    pendingCamera = request;
                    requestPermissions(new String[]{android.Manifest.permission.CAMERA}, REQ_CAMERA);
                }
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingCamera == request) pendingCamera = null;
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (!allowed(Uri.parse(origin)) || !allowed(Uri.parse(web.getUrl() == null ? "" : web.getUrl())) ||
                    pendingCamera != null || pendingLocation != null) {
                    callback.invoke(origin, false, false); return;
                }
                if (granted(android.Manifest.permission.ACCESS_FINE_LOCATION) || granted(android.Manifest.permission.ACCESS_COARSE_LOCATION)) {
                    callback.invoke(origin, true, false);
                } else {
                    pendingOrigin = origin;
                    pendingLocation = callback;
                    requestPermissions(new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOCATION);
                }
            }

            @Override
            public void onGeolocationPermissionsHidePrompt() {
                if (pendingLocation != null) { pendingLocation.invoke(pendingOrigin, false, false); pendingLocation = null; }
            }
        });

        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.addView(web, new LayoutParams(-1, 0, 1));

        // Panel kesalahan yang ramah pengguna: ditampilkan saat halaman gagal dimuat
        // (misalnya tidak ada koneksi internet), dengan ikon dan tombol coba lagi.
        errorPanel = new LinearLayout(this);
        errorPanel.setOrientation(LinearLayout.VERTICAL);
        errorPanel.setGravity(Gravity.CENTER);
        int pad = (int)(24 * getResources().getDisplayMetrics().density);
        errorPanel.setPadding(pad, pad, pad, pad);

        ImageView errorIcon = new ImageView(this);
        errorIcon.setImageResource(android.R.drawable.ic_dialog_info);
        errorIcon.setColorFilter(0xFF9CA3AF);
        LinearLayout.LayoutParams iconParams = new LinearLayout.LayoutParams(
            (int)(48 * getResources().getDisplayMetrics().density),
            (int)(48 * getResources().getDisplayMetrics().density));
        iconParams.bottomMargin = (int)(12 * getResources().getDisplayMetrics().density);
        errorIcon.setLayoutParams(iconParams);
        errorPanel.addView(errorIcon);

        errorMessage = new TextView(this);
        errorMessage.setText("Halaman tidak dapat dimuat. Periksa koneksi internet lalu coba lagi.");
        errorMessage.setTextColor(0xFF1F2937);
        errorMessage.setTextSize(16);
        errorMessage.setGravity(Gravity.CENTER);
        errorMessage.setLineSpacing(0, 1.2f);
        LinearLayout.LayoutParams msgParams = new LinearLayout.LayoutParams(
            LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
        msgParams.gravity = Gravity.CENTER;
        errorMessage.setLayoutParams(msgParams);
        errorPanel.addView(errorMessage);

        Button retry = new Button(this);
        retry.setText("Coba lagi");
        retry.setTextColor(0xFFFFFFFF);
        retry.setBackgroundTintList(android.content.res.ColorStateList.valueOf(0xFF24543D));
        LinearLayout.LayoutParams btnParams = new LinearLayout.LayoutParams(
            LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
        btnParams.topMargin = (int)(16 * getResources().getDisplayMetrics().density);
        btnParams.gravity = Gravity.CENTER;
        retry.setLayoutParams(btnParams);
        retry.setOnClickListener(v -> retryLoad());
        errorPanel.addView(retry);

        errorPanel.setVisibility(View.GONE);
        root.addView(errorPanel, new LayoutParams(-1, 0, 1));
        setContentView(root);

        // Status bar & navigation bar color to match app theme
        getWindow().setStatusBarColor(0xFFF4F6F5);
        getWindow().setNavigationBarColor(0xFFF4F6F5);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        );

        // Keep screen on while app is open (field operations: users scan QR codes)
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        isOnline = isNetworkAvailable();
        if (!isOnline) showLoadError(HOME);

        web.loadUrl(HOME);

        // Register network connectivity receiver
        connectivityReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                boolean online = isNetworkAvailable();
                updateOnlineStatus(online);
                if (online) {
                    runOnUiThread(() -> {
                        web.evaluateJavascript("window.onNetworkStatusChanged && window.onNetworkStatusChanged(true)", null);
                        if (web.getVisibility() == View.GONE) retryLoad();
                    });
                }
            }
        };
        IntentFilter filter = new IntentFilter(ConnectivityManager.CONNECTIVITY_ACTION);
        registerReceiver(connectivityReceiver, filter);

        // Register location callback from foreground service to WebView
        GpsForegroundService.setCallback((lat, lng) -> {
            runOnUiThread(() -> {
                if (web != null) {
                    web.evaluateJavascript("window.onNativeLocationReceived && window.onNativeLocationReceived(" + lat + ", " + lng + ")", null);
                }
            });
        });
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;

        if (code == REQ_CAMERA && pendingCamera != null) {
            if (granted && allowed(Uri.parse(web.getUrl() == null ? "" : web.getUrl()))) {
                pendingCamera.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            } else {
                pendingCamera.deny();
            }
            pendingCamera = null;
        }
        if (code == REQ_LOCATION && pendingLocation != null) {
            boolean locOk = granted ||
                ContextCompat.checkSelfPermission(this, android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
                ContextCompat.checkSelfPermission(this, android.Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            pendingLocation.invoke(pendingOrigin, locOk, false);
            pendingLocation = null;
        }
        if (code == REQ_GPS_LOCATION && pendingStartGps) {
            pendingStartGps = false;
            boolean locOk = granted(android.Manifest.permission.ACCESS_FINE_LOCATION)
                    || granted(android.Manifest.permission.ACCESS_COARSE_LOCATION);
            if (locOk) {
                startGpsService();
                requestBackgroundLocationIfNeeded();
            }
            // If denied, the web layer can retry; do not start without location.
        }
        if (code == REQ_BACKGROUND_LOCATION) {
            // Background location result handled by caller
        }
    }

    @Override
    public void onPause() {
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        // Background location permission is a one-time dialog on Android 10+ and
        // re-prompting here on every resume would spam the user (and Android 11+
        // auto-denies repeated requests). startBackgroundGps already requests it
        // when tracking begins, so there is intentionally no re-prompt here.
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    public void onDestroy() {
        clearPending();
        // Clear service callback to avoid leaking a destroyed WebView reference
        GpsForegroundService.setCallback(null);
        // Stop the foreground GPS service when the activity is truly finishing
        // (logout / exit / swipe-away). Do NOT stop on configuration changes
        // (rotation), which would otherwise kill background tracking mid-session.
        if (isFinishing() && backgroundGpsStarted) {
            backgroundGpsStarted = false;
            Intent svc = new Intent(this, GpsForegroundService.class);
            stopService(svc);
        }
        if (connectivityReceiver != null) {
            try { unregisterReceiver(connectivityReceiver); } catch (IllegalArgumentException e) { /* already unregistered */ }
        }
        root.removeView(web);
        web.destroy();
        super.onDestroy();
    }

    private boolean allowed(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) &&
            "yonzipur.vercel.app".equals(uri.getHost()) &&
            (uri.getPort() == -1 || uri.getPort() == 443) &&
            uri.getUserInfo() == null;
    }

    private void requestBackgroundLocationIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                && !granted(android.Manifest.permission.ACCESS_BACKGROUND_LOCATION)) {
            ActivityCompat.requestPermissions(this,
                new String[]{android.Manifest.permission.ACCESS_BACKGROUND_LOCATION},
                REQ_BACKGROUND_LOCATION);
        }
    }

    private void startGpsService() {
        backgroundGpsStarted = true;
        Intent svc = new Intent(this, GpsForegroundService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(svc);
        } else {
            startService(svc);
        }
    }

    /**
     * Enter immersive (fullscreen) mode: hide system bars so QR scanning uses
     * the entire screen. Called from JavaScript via GateOpsAndroid.
     */
    private void enterImmersiveMode() {
        if (immersiveMode) return;
        immersiveMode = true;
        int flags = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN;
        web.setSystemUiVisibility(flags);
        web.setOnSystemUiVisibilityChangeListener(new OnSystemUiVisibilityChangeListener() {
            @Override
            public void onSystemUiVisibilityChange(int visibility) {
                if ((visibility & View.SYSTEM_UI_FLAG_FULLSCREEN) == 0) {
                    // System bars reappeared; re-hide them after a short delay
                    web.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (immersiveMode) {
                                web.setSystemUiVisibility(
                                        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                                                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                                                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                                                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                                                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                                                | View.SYSTEM_UI_FLAG_FULLSCREEN);
                            }
                        }
                    }, 2000);
                }
            }
        });
    }

    /**
     * Exit immersive mode and restore system bars.
     */
    private void exitImmersiveMode() {
        immersiveMode = false;
        web.setOnSystemUiVisibilityChangeListener(null);
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
    }

    /**
     * JavaScript interface exposed to the WebView as window.GateOpsAndroid.
     * Allows the web page to control Android-native background GPS tracking.
     */
    private class GateOpsJsInterface {
        private final Activity activity;

        GateOpsJsInterface(Activity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public boolean isAndroid() {
            return true;
        }

        @JavascriptInterface
        public boolean isOnline() {
            return isNetworkAvailable();
        }

        @JavascriptInterface
        public void startBackgroundGps() {
            if (backgroundGpsStarted) return;

            // The foreground service needs foreground location permission
            // (fine/coarse) to receive fixes. The WebView does not request
            // geolocation on Android, so ensure it here before/while starting.
            boolean hasForegroundLocation = granted(android.Manifest.permission.ACCESS_FINE_LOCATION)
                    || granted(android.Manifest.permission.ACCESS_COARSE_LOCATION);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                    && !granted(android.Manifest.permission.ACCESS_BACKGROUND_LOCATION)) {
                // On Android 10+ background location is a separate, dialog-based
                // permission that must be granted while the app is foreground.
                if (hasForegroundLocation) {
                    // Foreground location already available: start the service now
                    // and request background location asynchronously (best-effort).
                    startGpsService();
                    requestBackgroundLocationIfNeeded();
                } else {
                    pendingStartGps = true;
                    ActivityCompat.requestPermissions(activity,
                        new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION,
                                android.Manifest.permission.ACCESS_COARSE_LOCATION},
                        REQ_GPS_LOCATION);
                }
            } else if (hasForegroundLocation) {
                startGpsService();
            } else {
                pendingStartGps = true;
                ActivityCompat.requestPermissions(activity,
                    new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION,
                            android.Manifest.permission.ACCESS_COARSE_LOCATION},
                    REQ_GPS_LOCATION);
            }
        }

        @JavascriptInterface
        public void stopBackgroundGps() {
            if (!backgroundGpsStarted) return;
            backgroundGpsStarted = false;
            Intent svc = new Intent(activity, GpsForegroundService.class);
            activity.stopService(svc);
        }

        @JavascriptInterface
        public void enterFullscreen() {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    enterImmersiveMode();
                }
            });
        }

        @JavascriptInterface
        public void exitFullscreen() {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    exitImmersiveMode();
                }
            });
        }

        @JavascriptInterface
        public boolean isFullscreen() {
            return immersiveMode;
        }
    }
}
