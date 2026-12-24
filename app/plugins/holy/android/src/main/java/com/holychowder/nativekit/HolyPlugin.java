package com.holychowder.nativekit;

import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import androidx.annotation.NonNull;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentDebugSettings;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import com.google.firebase.FirebaseApp;
import com.google.firebase.analytics.FirebaseAnalytics;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

/** Optional rewarded ads, consent and play measurement. Everything here runs on the main thread. */
@CapacitorPlugin(name = "Holy")
public class HolyPlugin extends Plugin {

    private static final String TAG = "HolyNative";
    private static final long AD_LIFE = 55 * 60 * 1000L; // Google drops a loaded ad after an hour

    private final Handler main = new Handler(Looper.getMainLooper());
    private ConsentInformation consent;
    private boolean asked = false, wanted = false, started = false, loading = false, showing = false, tried = false, settled = false;
    private RewardedAd ad;
    private long adAt = 0, retry = 15000;

    private boolean statsOn = true;
    private Boolean statsAllowed = null; // null until we know whether consent rules apply here
    private final List<Object[]> waiting = new ArrayList<>();

    // ---- consent

    /** Silent. Finds out whether consent rules apply where the player is. */
    @PluginMethod
    public void begin(PluginCall call) {
        statsOn = Boolean.TRUE.equals(call.getBoolean("stats", true));
        final boolean europe = BuildConfig.DEBUG && Boolean.TRUE.equals(call.getBoolean("europe", false)); // test builds only
        main.post(() -> {
            consent = UserMessagingPlatform.getConsentInformation(getContext());
            ConsentRequestParameters.Builder params = new ConsentRequestParameters.Builder();
            if (europe) {
                consent.reset();
                params.setConsentDebugSettings(
                    new ConsentDebugSettings.Builder(getContext()).setDebugGeography(ConsentDebugSettings.DebugGeography.DEBUG_GEOGRAPHY_EEA).build()
                );
            }
            consent.requestConsentInfoUpdate(
                getActivity(),
                params.build(),
                () -> consentKnown(null),
                (e) -> consentKnown(e.getMessage())
            );
        });
        call.resolve();
    }

    private void consentKnown(String error) {
        asked = true;
        int s = consent.getConsentStatus();
        Log.i(TAG, "consent status " + s + (error == null ? "" : ", " + error));
        statsAllowed = s == ConsentInformation.ConsentStatus.NOT_REQUIRED;
        applyStats();
        if (wanted) askThenLoad();
        tell();
    }

    /** Called once ads may be offered (after the third run). Shows the consent form only where the law asks for one. */
    @PluginMethod
    public void startAds(PluginCall call) {
        main.post(() -> {
            if (!wanted) {
                wanted = true;
                if (asked) askThenLoad();
            }
        });
        call.resolve();
    }

    private void askThenLoad() {
        UserMessagingPlatform.loadAndShowConsentFormIfRequired(getActivity(), (e) -> {
            if (e != null) Log.i(TAG, "consent form: " + e.getMessage());
            startIfAllowed();
        });
    }

    @PluginMethod
    public void adChoices(PluginCall call) {
        main.post(() ->
            UserMessagingPlatform.showPrivacyOptionsForm(getActivity(), (e) -> {
                if (e != null) call.reject(e.getMessage());
                else {
                    ad = null; // loaded under the old choice
                    startIfAllowed();
                    call.resolve();
                }
            })
        );
    }

    // ---- ads

    private void startIfAllowed() {
        settled = true;
        if (!consent.canRequestAds()) {
            tell();
            return;
        }
        if (started) {
            loadAd();
            return;
        }
        started = true;
        MobileAds.setRequestConfiguration(
            new RequestConfiguration.Builder().setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_PG).build()
        );
        new Thread(() -> MobileAds.initialize(getContext(), (status) -> main.post(this::loadAd))).start();
        tell();
    }

    private String unit() {
        try {
            return getContext()
                .getPackageManager()
                .getApplicationInfo(getContext().getPackageName(), PackageManager.GET_META_DATA)
                .metaData.getString("com.holychowder.REWARDED_ID");
        } catch (Exception e) {
            return "";
        }
    }

    private boolean ready() {
        return ad != null && SystemClock.elapsedRealtime() - adAt < AD_LIFE;
    }

    private void loadAd() {
        if (loading || showing || ready()) return;
        loading = true;
        ad = null;
        tell();
        RewardedAd.load(
            getContext(),
            unit(),
            new AdRequest.Builder().build(),
            new RewardedAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull RewardedAd a) {
                    ad = a;
                    adAt = SystemClock.elapsedRealtime();
                    loading = false;
                    tried = true;
                    retry = 15000;
                    Log.i(TAG, "ad ready");
                    tell();
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError e) {
                    loading = false;
                    tried = true;
                    Log.i(TAG, "ad not available: " + e.getMessage());
                    tell();
                    main.postDelayed(HolyPlugin.this::loadAd, retry);
                    retry = Math.min(retry * 2, 300000);
                }
            }
        );
    }

    @PluginMethod
    public void showAd(PluginCall call) {
        main.post(() -> {
            if (showing || !ready()) {
                call.resolve(new JSObject().put("earned", false).put("shown", false));
                if (started) loadAd();
                return;
            }
            final boolean[] earned = { false };
            final RewardedAd a = ad;
            ad = null;
            showing = true;
            a.setFullScreenContentCallback(
                new FullScreenContentCallback() {
                    private void end(boolean shown) {
                        showing = false;
                        call.resolve(new JSObject().put("earned", earned[0]).put("shown", shown));
                        loadAd();
                    }

                    @Override
                    public void onAdDismissedFullScreenContent() {
                        end(true);
                    }

                    @Override
                    public void onAdFailedToShowFullScreenContent(@NonNull AdError e) {
                        Log.i(TAG, "ad did not show: " + e.getMessage());
                        end(false);
                    }
                }
            );
            a.show(getActivity(), (reward) -> earned[0] = true);
        });
    }

    private JSObject state() {
        boolean choices =
            consent != null &&
            consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
        return new JSObject()
            .put("ad", ready() ? "ready" : loading || (started && !tried) || (wanted && !settled) ? "loading" : "none")
            .put("choices", choices)
            .put("stats", Boolean.TRUE.equals(statsAllowed));
    }

    private void tell() {
        notifyListeners("state", state());
    }

    @PluginMethod
    public void getState(PluginCall call) {
        main.post(() -> call.resolve(state()));
    }

    // ---- play measurement

    private FirebaseAnalytics stats() {
        return FirebaseApp.getApps(getContext()).isEmpty() ? null : FirebaseAnalytics.getInstance(getContext());
    }

    private void applyStats() {
        FirebaseAnalytics f = stats();
        boolean on = statsOn && Boolean.TRUE.equals(statsAllowed);
        if (f != null) f.setAnalyticsCollectionEnabled(on);
        Log.i(TAG, "measurement " + (on ? "on" : "off") + (f == null ? ", no Firebase project yet" : ""));
        if (on) for (Object[] w : waiting) send((String) w[0], (Bundle) w[1]);
        waiting.clear();
    }

    @PluginMethod
    public void setStats(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", true));
        main.post(() -> {
            statsOn = on;
            waiting.clear();
            if (statsAllowed != null) applyStats();
        });
        call.resolve();
    }

    @PluginMethod
    public void log(PluginCall call) {
        final String name = call.getString("name", "");
        final Bundle b = new Bundle();
        JSObject p = call.getObject("params", new JSObject());
        for (Iterator<String> it = p.keys(); it.hasNext();) {
            String k = it.next();
            Object v = p.opt(k);
            if (v instanceof Number) b.putLong(k, Math.round(((Number) v).doubleValue()));
            else if (v != null) b.putString(k, String.valueOf(v));
        }
        main.post(() -> {
            if (!statsOn || name == null || name.isEmpty()) return;
            if (statsAllowed == null) {
                if (waiting.size() < 50) waiting.add(new Object[] { name, b });
            } else if (statsAllowed) send(name, b);
        });
        call.resolve();
    }

    private void send(String name, Bundle b) {
        if (BuildConfig.DEBUG) Log.i(TAG, "event " + name + " " + b);
        FirebaseAnalytics f = stats();
        if (f != null) f.logEvent(name, b);
    }
}
