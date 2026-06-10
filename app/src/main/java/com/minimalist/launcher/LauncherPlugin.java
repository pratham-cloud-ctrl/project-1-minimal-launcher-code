package com.minimalist.launcher;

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
            // accessibility_display_daltonizer_enabled = 1 to enable
            // accessibility_display_daltonizer = 0 for grayscale
            Settings.Secure.putInt(getContext().getContentResolver(), "accessibility_display_daltonizer_enabled", enabled ? 1 : 0);
            Settings.Secure.putInt(getContext().getContentResolver(), "accessibility_display_daltonizer", enabled ? 0 : -1);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to set system monochrome: " + e.getMessage());
        }
    }
}
