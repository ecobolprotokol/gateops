package com.gateops.mobile;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.Looper;
import android.webkit.CookieManager;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class GpsForegroundService extends Service {

    private static final int NOTIFICATION_ID = 1001;
    private static final String CHANNEL_ID = "gateops_gps_channel";
    private static final String CHANNEL_NAME = "GateOps GPS Tracking";
    private static final long MIN_TIME_MS = 30000;
    private static final float MIN_DISTANCE_M = 0f;
    private static final String SERVER_URL = "https://yonzipur.vercel.app";

    private LocationManager locationManager;
    private LocationListener locationListener;
    private static LocationCallback callback;
    private HandlerThread workerThread;
    private Handler workerHandler;

    public interface LocationCallback {
        void onLocationReceived(double latitude, double longitude);
    }

    public static void setCallback(LocationCallback cb) {
        callback = cb;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        createNotificationChannel();

        // Dedicated background thread for HTTP uploads so location callback (main
        // looper) is never blocked by network I/O.
        workerThread = new HandlerThread("gateops-gps-uploader");
        workerThread.start();
        workerHandler = new Handler(workerThread.getLooper());

        locationListener = new LocationListener() {
            @Override
            public void onLocationChanged(Location location) {
                double lat = location.getLatitude();
                double lng = location.getLongitude();
                if (callback != null) {
                    callback.onLocationReceived(lat, lng);
                }
                // Report ke server langsung dari native agar akurasi real-time
                // dijalankan di aplikasi, tidak bergantung pada WebView/browser.
                sendLocationToServer(lat, lng);
            }

            @Override
            public void onStatusChanged(String provider, int status, Bundle extras) {}

            @Override
            public void onProviderEnabled(String provider) {}

            @Override
            public void onProviderDisabled(String provider) {}
        };
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // Service is already started via startForegroundService from MainActivity.
        // Do NOT call startForegroundService here; it would re-trigger onStartCommand.
        // On Android 14+ (targetSdk 34+) startForeground must include the foreground
        // service type, otherwise the app crashes with MissingForegroundServiceTypeException.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, buildNotification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        } else {
            startForeground(NOTIFICATION_ID, buildNotification());
        }

        if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.ACCESS_FINE_LOCATION)
                == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(this, android.Manifest.permission.ACCESS_COARSE_LOCATION)
                == PackageManager.PERMISSION_GRANTED) {
            try {
                // Send last known location immediately so the dashboard isn't blank while GPS warms up
                Location last = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
                if (last == null) last = locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
                if (last != null) {
                    if (callback != null) {
                        callback.onLocationReceived(last.getLatitude(), last.getLongitude());
                    }
                    sendLocationToServer(last.getLatitude(), last.getLongitude());
                }
            } catch (SecurityException | IllegalArgumentException ignored) {
                // No last known location available
            }

            try {
                locationManager.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER,
                    MIN_TIME_MS,
                    MIN_DISTANCE_M,
                    locationListener,
                    Looper.getMainLooper()
                );
            } catch (SecurityException e) {
                // Permission not granted
            } catch (IllegalArgumentException e) {
                // GPS_PROVIDER unavailable, try network provider
                try {
                    locationManager.requestLocationUpdates(
                        LocationManager.NETWORK_PROVIDER,
                        MIN_TIME_MS,
                        MIN_DISTANCE_M,
                        locationListener,
                        Looper.getMainLooper()
                    );
                } catch (SecurityException | IllegalArgumentException ex) {
                    // Both providers unavailable
                }
            }

            // Also register the network provider as a fallback for indoor/low-GPS
            // scenarios; duplicate callbacks simply overwrite the same position.
            try {
                locationManager.requestLocationUpdates(
                    LocationManager.NETWORK_PROVIDER,
                    MIN_TIME_MS,
                    MIN_DISTANCE_M,
                    locationListener,
                    Looper.getMainLooper()
                );
            } catch (SecurityException | IllegalArgumentException ignored) {
                // Network provider unavailable; GPS updates still active
            }
        }

        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        try {
            locationManager.removeUpdates(locationListener);
        } catch (SecurityException e) {
            // Ignore
        }
        stopForeground(true);
        if (workerHandler != null) {
            workerHandler.removeCallbacksAndMessages(null);
        }
        if (workerThread != null) {
            workerThread.quitSafely();
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    /**
     * Kirim lokasi langsung ke server dari native (bukan dari WebView), sehingga
     * pelacakan berlanjut di latar belakang meskipun WebView tidak aktif atau
     * aplikasi di-closing. Autentikasi menggunakan cookie sesi yang disimpan
     * WebView (gateops_session) melalui CookieManager.
     */
    @SuppressLint("DefaultLocale")
    private void sendLocationToServer(final double latitude, final double longitude) {
        workerHandler.post(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(SERVER_URL + "/api/gps/report");
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setRequestProperty("Accept", "application/json");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                conn.setDoOutput(true);

                // Sertakan cookie sesi dari WebView agar endpoint terlindungi
                // tetap mengizinkan request native.
                String cookie = CookieManager.getInstance().getCookie(SERVER_URL);
                if (cookie != null && !cookie.isEmpty()) {
                    conn.setRequestProperty("Cookie", cookie);
                }

                String json = String.format(
                    "{\"permissionState\":\"GRANTED\",\"latitude\":%.6f,\"longitude\":%.6f}",
                    latitude, longitude);
                byte[] postData = json.getBytes(StandardCharsets.UTF_8);
                conn.setRequestProperty("Content-Length", String.valueOf(postData.length));
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(postData);
                }

                int responseCode = conn.getResponseCode();
                // Fire-and-forget untuk background upload; gagal akan dicoba
                // kembali pada update lokasi berikutnya.
                conn.disconnect();
            } catch (Exception ignored) {
                // Background upload failure; lokasi akan diulang pada update berikutnya.
            } finally {
                if (conn != null) {
                    try { conn.disconnect(); } catch (Exception ignored) {}
                }
            }
        });
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                CHANNEL_NAME,
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("GateOps melacak lokasi GPS di latar belakang saat status DI LUAR.");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildNotification() {
        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this, 0, intent, PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("GateOps GPS Tracking")
            .setContentText("Lokasi sedang dikirim di latar belakang.")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW);

        return builder.build();
    }
}
