package com.pratham.launcher.minimal;

import android.content.Intent;
import android.content.IntentFilter;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.BatteryManager;
import android.provider.Settings;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.app.AppOpsManager;
import java.util.Calendar;
import java.util.Map;
import java.util.HashMap;
import java.util.List;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import com.getcapacitor.JSArray;

@CapacitorPlugin(name = "Launcher")
public class LauncherPlugin extends Plugin {

    @PluginMethod
    public void getApps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        Intent intent = new Intent(Intent.ACTION_MAIN, null);
        intent.addCategory(Intent.CATEGORY_LAUNCHER);

        List<ResolveInfo> activities = pm.queryIntentActivities(intent, 0);
        JSArray apps = new JSArray();

        for (ResolveInfo info : activities) {
            JSObject app = new JSObject();
            app.put("id", info.activityInfo.packageName);
            app.put("name", info.loadLabel(pm).toString());

            boolean isSystem = (info.activityInfo.applicationInfo.flags & ApplicationInfo.FLAG_SYSTEM) != 0;
            app.put("isSystem", isSystem);

            apps.put(app);
        }

        JSObject ret = new JSObject();
        ret.put("apps", apps);
        call.resolve(ret);
    }

    @PluginMethod
    public void launchApp(PluginCall call) {
        String packageName = call.getString("packageName");
        if (packageName == null) {
            call.reject("Must provide a package name");
            return;
        }

        PackageManager pm = getContext().getPackageManager();
        Intent intent = pm.getLaunchIntentForPackage(packageName);

        if (intent != null) {
            getContext().startActivity(intent);
            call.resolve();
        } else {
            call.reject("App not found");
        }
    }

    @PluginMethod
    public void getBatteryLevel(PluginCall call) {
        IntentFilter ifilter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
        Intent batteryStatus = getContext().registerReceiver(null, ifilter);

        int level = batteryStatus != null ? batteryStatus.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) : -1;
        int scale = batteryStatus != null ? batteryStatus.getIntExtra(BatteryManager.EXTRA_SCALE, -1) : -1;
        int status = batteryStatus != null ? batteryStatus.getIntExtra(BatteryManager.EXTRA_STATUS, -1) : -1;

        boolean isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                            status == BatteryManager.BATTERY_STATUS_FULL;

        int batteryPct = (scale > 0) ? (int) (level * 100 / (float) scale) : -1;

        JSObject ret = new JSObject();
        ret.put("level", batteryPct);
        ret.put("isCharging", isCharging);
        call.resolve(ret);
    }

    @PluginMethod
    public void getWifiStatus(PluginCall call) {
        ConnectivityManager cm = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkInfo activeNetwork = cm.getActiveNetworkInfo();
        boolean isConnected = activeNetwork != null && activeNetwork.isConnectedOrConnecting();
        boolean isWiFi = activeNetwork != null && activeNetwork.getType() == ConnectivityManager.TYPE_WIFI;

        JSObject ret = new JSObject();
        if (isConnected && isWiFi) {
            WifiManager wifiManager = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            WifiInfo info = wifiManager.getConnectionInfo();
            String ssid = info.getSSID();
            int level = WifiManager.calculateSignalLevel(info.getRssi(), 4); // 0 to 3

            if (ssid != null && !ssid.equals("<unknown ssid>")) {
                if (ssid.startsWith("\"") && ssid.endsWith("\"")) {
                    ssid = ssid.substring(1, ssid.length() - 1);
                }
                ret.put("status", ssid);
            } else {
                ret.put("status", "Connected");
            }
            ret.put("level", level); // 0: Poor, 1: Fair, 2: Good, 3: Excellent
        } else {
            ret.put("status", "Disconnected");
            ret.put("level", -1);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void setSystemMonochrome(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        if (enabled == null) {
            call.reject("Must provide enabled state");
            return;
        }

        try {
            Context context = getContext();
            if (enabled) {
                // Mode 0 is grayscale
                Settings.Secure.putInt(context.getContentResolver(), "accessibility_display_daltonizer", 0);
                Settings.Secure.putInt(context.getContentResolver(), "accessibility_display_daltonizer_enabled", 1);
            } else {
                Settings.Secure.putInt(context.getContentResolver(), "accessibility_display_daltonizer_enabled", 0);
            }
            call.resolve();
        } catch (SecurityException e) {
            call.reject("Permission denied");
        } catch (Exception e) {
            call.reject("Failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openColorCorrectionSettings(PluginCall call) {
        try {
            Intent intent = new Intent("android.settings.COLOR_CORRECTION_SETTINGS");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent intent = new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception ex) {
                call.reject("Could not open settings: " + ex.getMessage());
            }
        }
    }

    @PluginMethod
    public void openDefaultLauncherSettings(PluginCall call) {
        try {
            Intent intent = new Intent(android.provider.Settings.ACTION_HOME_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            // Fallback for older Android versions or manufacturers that don't support ACTION_HOME_SETTINGS
            try {
                Intent intent = new Intent(android.provider.Settings.ACTION_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception ex) {
                call.reject("Could not open launcher settings: " + ex.getMessage());
            }
        }
    }

    @PluginMethod
    public void isDefaultLauncher(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_MAIN);
        intent.addCategory(Intent.CATEGORY_HOME);

        // This checks which activity is CURRENTLY handling the home intent
        ResolveInfo resolveInfo = getContext().getPackageManager().resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY);

        boolean isDefault = false;
        if (resolveInfo != null && resolveInfo.activityInfo != null) {
            String currentDefaultPackage = resolveInfo.activityInfo.packageName;
            // If it's our package, we are default.
            // If it's "android", it means the user hasn't picked a permanent default (the picker shows up).
            isDefault = getContext().getPackageName().equals(currentDefaultPackage);
        }

        JSObject ret = new JSObject();
        ret.put("isDefault", isDefault);
        call.resolve(ret);
    }

    @PluginMethod
    public void getAppUsageStats(PluginCall call) {
        Context context = getContext();
        UsageStatsManager usm = (UsageStatsManager) context.getSystemService(Context.USAGE_STATS_SERVICE);

        long endTime = System.currentTimeMillis();

        // Return 7 days of data categorized by date string YYYY-MM-DD
        JSObject result = new JSObject();

        for (int i = 0; i < 7; i++) {
            Calendar start = Calendar.getInstance();
            start.add(Calendar.DAY_OF_YEAR, -i);
            start.set(Calendar.HOUR_OF_DAY, 0);
            start.set(Calendar.MINUTE, 0);
            start.set(Calendar.SECOND, 0);
            start.set(Calendar.MILLISECOND, 0);

            Calendar end = Calendar.getInstance();
            end.add(Calendar.DAY_OF_YEAR, -i);
            if (i == 0) {
                end.setTimeInMillis(endTime);
            } else {
                end.set(Calendar.HOUR_OF_DAY, 23);
                end.set(Calendar.MINUTE, 59);
                end.set(Calendar.SECOND, 59);
                end.set(Calendar.MILLISECOND, 999);
            }

            String dateKey = String.format("%d-%02d-%02d",
                start.get(Calendar.YEAR),
                start.get(Calendar.MONTH) + 1,
                start.get(Calendar.DAY_OF_MONTH));

            List<UsageStats> statsList = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, start.getTimeInMillis(), end.getTimeInMillis());

            JSObject dayUsage = new JSObject();
            if (statsList != null) {
                for (UsageStats stats : statsList) {
                    long time = stats.getTotalTimeInForeground();
                    if (time > 0) {
                        String pkg = stats.getPackageName();
                        int existing = dayUsage.getInteger(pkg, 0);
                        dayUsage.put(pkg, existing + (int)(time / 1000));
                    }
                }
            }
            result.put(dateKey, dayUsage);
        }

        JSObject ret = new JSObject();
        ret.put("weeklyUsage", result);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkUsagePermission(PluginCall call) {
        AppOpsManager appOps = (AppOpsManager) getContext().getSystemService(Context.APP_OPS_SERVICE);
        int mode = appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS,
                android.os.Process.myUid(), getContext().getPackageName());
        boolean granted = (mode == AppOpsManager.MODE_ALLOWED);

        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestUsageStatsPermission(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }
}
