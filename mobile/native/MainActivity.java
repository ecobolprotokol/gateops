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
    private static final String HOME = "https://yonzipur.vercel.app/";
    private boolean allowed(Uri uri) {
        return "https".equals(uri.getScheme()) &&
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
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !allowed(request.getUrl());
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
        web.destroy();
        super.onDestroy();
    }
}
