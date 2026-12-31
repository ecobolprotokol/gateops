package com.gateops.mobile;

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
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

public class GpsForegroundService extends Service {

    private static final int NOTIFICATION_ID = 1001;
    private static final String CHANNEL_ID = "gateops_gps_channel";
    private static final String CHANNEL_NAME = "GateOps GPS Tracking";
    private static final long MIN_TIME_MS = 30000;
    private static final float MIN_DISTANCE_M = 0f;

    private LocationManager locationManager;
    private LocationListener locationListener;
    private static LocationCallback callback;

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

        locationListener = new LocationListener() {
            @Override
            public void onLocationChanged(Location location) {
                if (callback != null) {
                    callback.onLocationReceived(location.getLatitude(), location.getLongitude());
                }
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
                if (last != null && callback != null) {
                    callback.onLocationReceived(last.getLatitude(), last.getLongitude());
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
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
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
