package io.github.always_mu.horizon;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.util.Base64;
import android.util.Log;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.SequenceInputStream;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.GZIPInputStream;

/** HORIZON'u APK'nın içinden, yayındaki adresiyle (aynı köken) çalıştıran kabuk. */
public class MainActivity extends Activity {
    private static final String TAG = "HORIZON";
    private static final String KOKEN = "https://always-mu.github.io";
    private static final String OYUN = "/horizon/";
    private static final String AKTAR = KOKEN + "/aktar/";
    private static final int IST_DOSYA = 1, IST_MIKROFON = 2;

    private final ExecutorService is = Executors.newSingleThreadExecutor();
    private OyunDosyalari dosyalar;
    private SharedPreferences ayar;
    private FrameLayout kok;
    private WebView web;
    private JavaScriptReplyProxy sayfa;
    private ValueCallback<Uri[]> dosyaBekleyen;
    private PermissionRequest mikrofonBekleyen;
    private String aktarilan;
    private boolean bakildi;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        ayar = getSharedPreferences("kabuk", MODE_PRIVATE);
        dosyalar = new OyunDosyalari(this);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        kok = new FrameLayout(this);
        kok.setBackgroundColor(Color.BLACK);
        // Çentik ve klavye oyunun üstünü örtmesin
        ViewCompat.setOnApplyWindowInsetsListener(kok, (v, w) -> {
            Insets c = w.getInsets(WindowInsetsCompat.Type.displayCutout());
            Insets k = w.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(c.left, c.top, c.right, Math.max(c.bottom, k.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
        setContentView(kok);
        tamEkran();

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::geri);
        }
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        webKur();
        aktarimAl(getIntent());
        web.loadUrl(baslangic(getIntent()));
    }

    private static String baslangic(Intent i) {
        Uri u = i == null ? null : i.getData();
        String oda = u != null && "https".equals(u.getScheme()) ? u.getQueryParameter("oda") : null;
        return KOKEN + OYUN + (oda != null && oda.matches("[A-Za-z0-9]{5}") ? "?oda=" + oda : "");
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (aktarimAl(i)) {
            aktarimVer();
            return;
        }
        String u = baslangic(i);
        if (u.contains("?oda=")) web.loadUrl(u);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void webKur() {
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new Istemci());
        web.setWebChromeClient(new Krom());
        // Köprüyü yalnızca oyunun kendi kökeni görür.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "hzNative", Collections.singleton(KOKEN),
                    (v, m, koken, anaCerceve, yanit) -> {
                        if (!anaCerceve || m.getData() == null) return;
                        sayfa = yanit;
                        try {
                            komut(new JSONObject(m.getData()), yanit);
                        } catch (JSONException e) {
                            Log.w(TAG, "Anlaşılmayan komut", e);
                        }
                    });
        }
        kok.removeAllViews();
        kok.addView(web, new FrameLayout.LayoutParams(-1, -1));
    }

    // ---------- Oyundan gelen komutlar ----------
    private void komut(JSONObject o, JavaScriptReplyProxy yanit) throws JSONException {
        int id = o.optInt("id");
        switch (o.optString("k")) {
            case "hazir":
                dosyalar.saglam();
                yolla(yanit, id, true, new JSONObject().put("surum", dosyalar.surumAdi())
                        .put("apk", BuildConfig.VERSION_NAME));
                aktarimVer();
                guncellemeyeBak();
                break;
            case "cik":
                finishAndRemoveTask();
                break;
            case "giris":
                giris(id, yanit);
                break;
            case "cikis":
                hesaptanCik();
                break;
            case "kopyala":
                ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE))
                        .setPrimaryClip(ClipData.newPlainText("HORIZON", o.optString("m")));
                yolla(yanit, id, true, null);
                break;
            case "ac":
                yolla(yanit, id, disariAc(Uri.parse(o.optString("u"))), null);
                break;
            case "yenile":
                dosyalar.etkinlestir();
                web.loadUrl(KOKEN + OYUN);
                break;
            case "aktar":
                aktarimBaslat();
                break;
            case "aktarildi":
                aktarilan = null;
                break;
        }
    }

    private void yolla(JavaScriptReplyProxy y, int id, boolean tamam, Object v) {
        try {
            y.postMessage(new JSONObject().put("id", id).put("ok", tamam).put("v", v == null ? JSONObject.NULL : v).toString());
        } catch (Exception e) {
            Log.w(TAG, "Yanıt gitmedi", e);
        }
    }

    private void olay(String ad, Object v) {
        if (sayfa == null) return;
        try {
            sayfa.postMessage(new JSONObject().put("olay", ad).put("v", v == null ? JSONObject.NULL : v).toString());
        } catch (Exception e) {
            Log.w(TAG, "Olay gitmedi", e);
        }
    }

    private void guncellemeyeBak() {
        if (bakildi) return;
        bakildi = true;
        is.execute(() -> {
            dosyalar.guncelle();
            if (dosyalar.bekleyenVar()) runOnUiThread(() -> olay("guncelleme", null));
        });
    }

    // ---------- Google girişi ----------
    private void giris(int id, JavaScriptReplyProxy yanit) {
        GetCredentialRequest r = new GetCredentialRequest.Builder()
                .addCredentialOption(new GetSignInWithGoogleOption.Builder(BuildConfig.WEB_CLIENT_ID).build()).build();
        CredentialManager.create(this).getCredentialAsync(this, r, new CancellationSignal(), anaIs(),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse c) {
                        try {
                            Credential k = c.getCredential();
                            if (!(k instanceof CustomCredential)
                                    || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(k.getType()))
                                throw new IllegalStateException("beklenmeyen kimlik türü");
                            yolla(yanit, id, true, GoogleIdTokenCredential.createFrom(k.getData()).getIdToken());
                        } catch (Exception e) {
                            Log.w(TAG, "Giriş yanıtı okunamadı", e);
                            yolla(yanit, id, false, "okunamadi");
                        }
                    }

                    @Override
                    public void onError(GetCredentialException e) {
                        Log.w(TAG, "Google girişi olmadı: " + e.getType() + " " + e.getMessage());
                        String m = String.valueOf(e.getMessage());
                        boolean ayarEksik = m.contains("28444") || m.contains("[10]") || m.contains("Developer console");
                        yolla(yanit, id, false, ayarEksik ? "ayar"
                                : e instanceof GetCredentialCancellationException ? "vazgecti" : m);
                    }
                });
    }

    private void hesaptanCik() {
        CredentialManager.create(this).clearCredentialStateAsync(new ClearCredentialStateRequest(),
                new CancellationSignal(), anaIs(),
                new CredentialManagerCallback<Void, ClearCredentialException>() {
                    @Override
                    public void onResult(Void v) {
                    }

                    @Override
                    public void onError(ClearCredentialException e) {
                        Log.w(TAG, "Hesap seçimi temizlenemedi", e);
                    }
                });
    }

    private java.util.concurrent.Executor anaIs() {
        return this::runOnUiThread;
    }

    // ---------- Eski oyundan (Chrome) kayıt aktarma ----------
    private void aktarimBaslat() {
        byte[] r = new byte[16];
        new SecureRandom().nextBytes(r);
        String n = Base64.encodeToString(r, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
        // Chrome öndeyken Android uygulamayı kapatabilir, o yüzden kalıcı yazılır.
        ayar.edit().putString("aktarNo", n).commit();
        Uri u = Uri.parse(AKTAR + "#n=" + n + "&p=" + getPackageName());
        CustomTabsIntent t = new CustomTabsIntent.Builder().setShowTitle(true).build();
        // Eski oyunun kayıtları Chrome'da durur; Chrome yoksa varsayılan tarayıcı.
        String p = CustomTabsClient.getPackageName(this, Collections.singletonList("com.android.chrome"), true);
        if (p == null) p = CustomTabsClient.getPackageName(this, null);
        if (p != null) t.intent.setPackage(p);
        try {
            t.launchUrl(this, u);
        } catch (ActivityNotFoundException e) {
            olay("hata", "Tarayıcı bulunamadı");
        }
    }

    /** Yalnızca bizim başlattığımız ve numarası tutan aktarım kabul edilir. */
    private boolean aktarimAl(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u == null || !"horizonoyun".equals(u.getScheme())) return false;
        String n = ayar.getString("aktarNo", null), d = i.getStringExtra("d");
        if (n == null || d == null || !n.equals(i.getStringExtra("n"))) return true;
        ayar.edit().remove("aktarNo").apply();
        i.removeExtra("d");
        try {
            byte[] z = Base64.decode(d, Base64.URL_SAFE);
            String j = new String(OyunDosyalari.oku(new GZIPInputStream(new ByteArrayInputStream(z))), StandardCharsets.UTF_8);
            new JSONObject(j);
            aktarilan = j;
        } catch (Exception e) {
            Log.w(TAG, "Aktarım okunamadı", e);
            olay("hata", "Kayıtlar okunamadı, tekrar dene");
        }
        return true;
    }

    private void aktarimVer() {
        if (aktarilan != null) olay("aktarim", aktarilan);
    }

    // ---------- Dışarı açılan bağlantılar ----------
    private boolean disariAc(Uri u) {
        String s = u.getScheme();
        if (!"https".equals(s) && !"http".equals(s) && !"whatsapp".equals(s) && !"mailto".equals(s)) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
            return true;
        } catch (ActivityNotFoundException e) {
            return false;
        }
    }

    // ---------- Geri tuşu, tam ekran, yaşam döngüsü ----------
    private void geri() {
        if (sayfa != null) olay("geri", null);
        else finishAndRemoveTask();
    }

    @SuppressLint("GestureBackNavigation")
    @Override
    public void onBackPressed() {
        geri();
    }

    private void tamEkran() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), kok);
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) tamEkran();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        is.shutdown();
        kok.removeAllViews();
        web.destroy();
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int ist, int sonuc, Intent d) {
        super.onActivityResult(ist, sonuc, d);
        if (ist == IST_DOSYA && dosyaBekleyen != null) {
            dosyaBekleyen.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(sonuc, d));
            dosyaBekleyen = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int ist, String[] izin, int[] sonuc) {
        super.onRequestPermissionsResult(ist, izin, sonuc);
        if (ist == IST_MIKROFON && mikrofonBekleyen != null) {
            if (sonuc.length > 0 && sonuc[0] == PackageManager.PERMISSION_GRANTED)
                mikrofonBekleyen.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else mikrofonBekleyen.deny();
            mikrofonBekleyen = null;
        }
    }

    private final class Krom extends WebChromeClient {
        @Override
        public void onPermissionRequest(PermissionRequest r) {
            boolean ses = false;
            for (String k : r.getResources()) ses |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(k);
            if (!ses || !KOKEN.equals(r.getOrigin().toString().replaceAll("/$", ""))) {
                r.deny();
            } else if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            } else {
                if (mikrofonBekleyen != null) mikrofonBekleyen.deny();
                mikrofonBekleyen = r;
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, IST_MIKROFON);
            }
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest r) {
            if (r == mikrofonBekleyen) mikrofonBekleyen = null;
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (dosyaBekleyen != null) dosyaBekleyen.onReceiveValue(null);
            dosyaBekleyen = cb;
            try {
                startActivityForResult(p.createIntent(), IST_DOSYA);
                return true;
            } catch (ActivityNotFoundException e) {
                dosyaBekleyen = null;
                return false;
            }
        }

        @Override
        public void onCloseWindow(WebView w) {
            finishAndRemoveTask();
        }
    }

    private final class Istemci extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!r.isForMainFrame()) return false;
            if (oyunAdresi(u)) return false;
            disariAc(u);
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            try {
                if (oyunAdresi(u)) return oyundan(u);
                return yedekten(u);
            } catch (IOException e) {
                Log.w(TAG, "Dosya verilemedi: " + u.getPath(), e);
                return null;
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // Bellek yetmeyip sayfa kapandıysa uygulama çökmesin, kaldığı kayıttan yeniden açılsın.
            Log.w(TAG, "Sayfa süreci kapandı");
            sayfa = null;
            kok.removeAllViews();
            v.destroy();
            webKur();
            web.loadUrl(KOKEN + OYUN);
            return true;
        }
    }

    private static boolean oyunAdresi(Uri u) {
        return u.getPath() != null && (KOKEN + u.getPath()).equals(u.getScheme() + "://" + u.getAuthority() + u.getPath())
                && u.getPath().startsWith(OYUN);
    }

    private WebResourceResponse oyundan(Uri u) throws IOException {
        String p = u.getPath().substring(OYUN.length());
        if (p.isEmpty()) p = "index.html";
        if (p.equals("sw.js")) return yanit(404, "text/plain", new ByteArrayInputStream(new byte[0]));
        if (p.equals("__kabuk.js")) return yanit(200, "text/javascript", getAssets().open("kabuk.js"));
        InputStream i = dosyalar.ac(p);
        // Listede olmayan dosya için internetteki kopyaya bakılır.
        if (i == null) return null;
        if (p.equals("index.html")) {
            i = new SequenceInputStream(i, new ByteArrayInputStream(
                    "\n<script src=\"/horizon/__kabuk.js\"></script>".getBytes(StandardCharsets.UTF_8)));
        }
        return yanit(200, tur(p), i);
    }

    /** Firebase giriş kodu ve yazı tipleri: internetsiz de çalışsın diye APK'dan. */
    private WebResourceResponse yedekten(Uri u) throws IOException {
        String h = u.getHost(), p = u.getPath();
        if (h == null || p == null) return null;
        String son = p.substring(p.lastIndexOf('/') + 1);
        if (h.equals("www.gstatic.com") && p.startsWith("/firebasejs/")) {
            String v = new String(OyunDosyalari.oku(getAssets().open("vendor/firebase/surum.txt")), StandardCharsets.UTF_8);
            if (p.equals("/firebasejs/" + v + "/firebase-app.js") || p.equals("/firebasejs/" + v + "/firebase-auth.js"))
                return yanit(200, "text/javascript", getAssets().open("vendor/firebase/" + son));
        } else if (h.equals("fonts.googleapis.com") && p.equals("/css2")) {
            return yanit(200, "text/css", getAssets().open("vendor/font/font.css"));
        } else if (h.equals("fonts.gstatic.com") && son.matches("[\\w-]+\\.woff2")) {
            try {
                return yanit(200, "font/woff2", getAssets().open("vendor/font/" + son));
            } catch (IOException e) {
                return null;
            }
        }
        return null;
    }

    private static WebResourceResponse yanit(int kod, String tur, InputStream i) {
        Map<String, String> b = new HashMap<>();
        b.put("Access-Control-Allow-Origin", "*");
        b.put("Cache-Control", "no-cache");
        String harf = tur.startsWith("text/") || tur.endsWith("json") ? "utf-8" : null;
        return new WebResourceResponse(tur, harf, kod, kod == 200 ? "OK" : "Not Found", b, i);
    }

    private static String tur(String p) {
        switch (p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "svg": return "image/svg+xml";
            case "mp4": return "video/mp4";
            case "mp3": return "audio/mpeg";
            case "ogg": return "audio/ogg";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }
}
