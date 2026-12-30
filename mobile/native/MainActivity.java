package com.gateops.mobile;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.CookieManager;
import android.net.Uri;

public class MainActivity extends Activity {
    private WebView web;
    private android.webkit.PermissionRequest pendingCamera;
    private android.webkit.GeolocationPermissions.Callback pendingLocation;
    private String pendingOrigin;
    private boolean granted(String permission) {
        return checkSelfPermission(permission) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }
    private void clearPending() {
        if (pendingCamera != null) { pendingCamera.deny(); pendingCamera = null; }
        if (pendingLocation != null) { pendingLocation.invoke(pendingOrigin, false, false); pendingLocation = null; }
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == 41 && pendingCamera != null) {
            if (granted(android.Manifest.permission.CAMERA) && allowed(Uri.parse(web.getUrl() == null ? "" : web.getUrl())))
                pendingCamera.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else pendingCamera.deny();
            pendingCamera = null;
        }
        if (code == 42 && pendingLocation != null) {
            pendingLocation.invoke(pendingOrigin, allowed(Uri.parse(web.getUrl() == null ? "" : web.getUrl())) &&
                (granted(android.Manifest.permission.ACCESS_FINE_LOCATION) || granted(android.Manifest.permission.ACCESS_COARSE_LOCATION)), false);
            pendingLocation = null;
        }
    }
    private static final String HOME = "https://yonzipur.vercel.app/";
    private boolean allowed(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) &&
            "yonzipur.vercel.app".equals(uri.getHost()) &&
            (uri.getPort() == -1 || uri.getPort() == 443) &&
            uri.getUserInfo() == null;
    }
    @Override public void onCreate(Bundle state) {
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
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !allowed(request.getUrl());
            }
        });
        web.getSettings().setGeolocationEnabled(true);
        // Do not retain website location grants across app sessions.
        android.webkit.GeolocationPermissions.getInstance().clearAll();
        web.setWebChromeClient(new android.webkit.WebChromeClient() {
            @Override public void onPermissionRequest(android.webkit.PermissionRequest request) {
                if (!allowed(request.getOrigin()) || !allowed(Uri.parse(web.getUrl() == null ? "" : web.getUrl())) ||
                    !java.util.Arrays.asList(request.getResources()).contains(android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                    request.deny(); return;
                }
                if (pendingCamera != null || pendingLocation != null) { request.deny(); return; }
                if (granted(android.Manifest.permission.CAMERA)) {
                    request.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    pendingCamera = request;
                    requestPermissions(new String[]{android.Manifest.permission.CAMERA}, 41);
                }
            }
            @Override public void onPermissionRequestCanceled(android.webkit.PermissionRequest request) {
                if (pendingCamera == request) pendingCamera = null;
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, android.webkit.GeolocationPermissions.Callback callback) {
                if (!allowed(Uri.parse(origin)) || !allowed(Uri.parse(web.getUrl() == null ? "" : web.getUrl())) ||
                    pendingCamera != null || pendingLocation != null) { callback.invoke(origin, false, false); return; }
                if (granted(android.Manifest.permission.ACCESS_FINE_LOCATION) || granted(android.Manifest.permission.ACCESS_COARSE_LOCATION)) {
                    callback.invoke(origin, true, false);
                } else {
                    pendingOrigin = origin;
                    pendingLocation = callback;
                    requestPermissions(new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION}, 42);
                }
            }
            @Override public void onGeolocationPermissionsHidePrompt() {
                if (pendingLocation != null) { pendingLocation.invoke(pendingOrigin, false, false); pendingLocation = null; }
            }
        });
        setContentView(web);
        web.loadUrl(HOME);
    }
    @Override public void onPause() {
        CookieManager.getInstance().flush();
        super.onPause();
    }
    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override public void onDestroy() {
        clearPending();
        web.destroy();
        super.onDestroy();
    }
}
