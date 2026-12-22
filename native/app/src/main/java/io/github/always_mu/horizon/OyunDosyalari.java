package io.github.always_mu.horizon;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.util.AtomicFile;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;

/**
 * Oyunun dosyalarını verir: ilk sürüm APK'nın içindedir, yenileri yayındaki depodan iner.
 * Dosyalar git blob özetiyle saklanır; bir sürüm ancak bütün dosyaları inip özeti tutunca kullanılır.
 * Açılamayan bir sürüm iki denemeden sonra bırakılır ve APK'daki sürüme dönülür.
 */
final class OyunDosyalari {
    private static final String TAG = "HORIZON";
    private static final String DEPO = "always-mu/horizon";
    private static final int EN_BUYUK = 40 * 1024 * 1024;

    private final Context ctx;
    private final SharedPreferences ayar;
    private final File depo;
    private JSONObject gomulu;
    private volatile JSONObject etkin;
    private volatile String etkinSurum;

    OyunDosyalari(Context c) {
        ctx = c.getApplicationContext();
        ayar = ctx.getSharedPreferences("guncelleme", Context.MODE_PRIVATE);
        depo = new File(ctx.getFilesDir(), "oyun");
        try {
            gomulu = new JSONObject(new String(oku(ctx.getAssets().open("oyun.json")), StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("APK içindeki oyun listesi okunamadı", e);
        }
        // Yeni APK kurulduysa içindeki oyun daha günceldir: inen eski sürümü bırak.
        if (ayar.getInt("apk", 0) != BuildConfig.VERSION_CODE) {
            ayar.edit().clear().putInt("apk", BuildConfig.VERSION_CODE).commit();
        }
        etkinlestir();
    }

    /** Hazır bekleyen en yeni sürümü seçer. Sayfa yüklenmeden hemen önce çağrılır. */
    synchronized void etkinlestir() {
        etkin = gomulu;
        etkinSurum = null;
        String s = ayar.getString("surum", null);
        if (s == null) return;
        int deneme = ayar.getInt("deneme", 0);
        if (deneme >= 2) {
            Log.w(TAG, "Sürüm açılamadı, APK sürümüne dönülüyor: " + s);
            ayar.edit().remove("surum").remove("deneme").putString("bozuk", s).commit();
            return;
        }
        try {
            JSONObject l = new JSONObject(new String(oku(new FileInputStream(listeDosyasi(s))), StandardCharsets.UTF_8));
            for (Iterator<String> i = l.keys(); i.hasNext(); ) {
                String p = i.next();
                if (!varMi(p, l.getString(p))) throw new IOException("eksik: " + p);
            }
            etkin = l;
            etkinSurum = s;
            if (!s.equals(ayar.getString("saglam", null))) ayar.edit().putInt("deneme", deneme + 1).commit();
        } catch (Exception e) {
            Log.w(TAG, "İnen sürüm okunamadı", e);
            ayar.edit().remove("surum").remove("deneme").remove("bakilan").commit();
        }
    }

    /** Oyun ekrana geldi: bu sürüm sağlam. */
    synchronized void saglam() {
        if (etkinSurum != null) ayar.edit().putString("saglam", etkinSurum).remove("deneme").apply();
    }

    boolean bekleyenVar() {
        String s = ayar.getString("surum", null);
        return s != null && !s.equals(etkinSurum);
    }

    String surumAdi() {
        return etkinSurum == null ? "apk" : etkinSurum.substring(0, 7);
    }

    /** @return dosya, yoksa null */
    InputStream ac(String yol) {
        String oz = etkin.optString(yol, "");
        if (oz.isEmpty()) return null;
        try {
            File f = new File(depo, oz);
            if (f.isFile()) return new FileInputStream(f);
            if (oz.equals(gomulu.optString(yol))) return ctx.getAssets().open("oyun/" + yol);
        } catch (IOException e) {
            Log.w(TAG, "Açılamadı: " + yol, e);
        }
        return null;
    }

    private boolean varMi(String yol, String oz) {
        return oz.equals(gomulu.optString(yol)) || new File(depo, oz).isFile();
    }

    private File listeDosyasi(String surum) {
        return new File(depo, surum + ".json");
    }

    /** Arka planda çağrılır. @return yeni bir sürüm inip hazır olduysa true */
    boolean guncelle() {
        try {
            String s = new String(indir("https://api.github.com/repos/" + DEPO + "/commits/main",
                    "application/vnd.github.sha"), StandardCharsets.UTF_8).trim();
            if (!s.matches("[0-9a-f]{40}")) return false;
            if (s.equals(ayar.getString("surum", null)) || s.equals(ayar.getString("bakilan", null))
                    || s.equals(ayar.getString("bozuk", null))) return false;

            JSONObject agac = new JSONObject(new String(indir("https://api.github.com/repos/" + DEPO
                    + "/git/trees/" + s + "?recursive=1", "application/vnd.github+json"), StandardCharsets.UTF_8));
            if (agac.optBoolean("truncated")) return false;
            JSONObject yeni = new JSONObject();
            JSONArray dal = agac.getJSONArray("tree");
            for (int i = 0; i < dal.length(); i++) {
                JSONObject o = dal.getJSONObject(i);
                String p = o.getString("path");
                if ("blob".equals(o.getString("type")) && oyunDosyasi(p)) yeni.put(p, o.getString("sha"));
            }
            if (!yeni.has("index.html")) return false;

            if (ayni(yeni, etkin)) {
                ayar.edit().putString("bakilan", s).apply();
                return false;
            }
            if (!depo.isDirectory() && !depo.mkdirs()) return false;
            for (Iterator<String> i = yeni.keys(); i.hasNext(); ) {
                String p = i.next(), oz = yeni.getString(p);
                if (varMi(p, oz)) continue;
                byte[] b = indir("https://raw.githubusercontent.com/" + DEPO + "/" + s + "/" + Uri.encode(p, "/"), "*/*");
                if (!oz.equals(blobOzeti(b))) throw new IOException("özet tutmadı: " + p);
                yaz(new File(depo, oz), b);
            }
            yaz(listeDosyasi(s), yeni.toString().getBytes(StandardCharsets.UTF_8));
            synchronized (this) {
                ayar.edit().putString("surum", s).remove("deneme").remove("bakilan").commit();
            }
            temizle(yeni, s);
            Log.i(TAG, "Yeni sürüm hazır: " + s);
            return true;
        } catch (Exception e) {
            // İnternet yok ya da GitHub sınırı: elindeki sürümle devam, sonraki açılışta yine denenir.
            Log.i(TAG, "Güncelleme bakılamadı: " + e);
            return false;
        }
    }

    private static boolean oyunDosyasi(String p) {
        return !(p.startsWith(".") || p.startsWith("apk/") || p.startsWith("native/") || p.startsWith("dev/")
                || p.endsWith(".apk") || p.endsWith(".md") || p.equals("sw.js"));
    }

    private static boolean ayni(JSONObject a, JSONObject b) {
        if (a.length() != b.length()) return false;
        for (Iterator<String> i = a.keys(); i.hasNext(); ) {
            String k = i.next();
            if (!a.optString(k).equals(b.optString(k))) return false;
        }
        return true;
    }

    /** Ne çalışan ne de hazır bekleyen sürümün kullandığı dosyaları siler. */
    private void temizle(JSONObject yeni, String surum) {
        Set<String> tut = new HashSet<>();
        for (JSONObject l : new JSONObject[]{yeni, etkin})
            for (Iterator<String> i = l.keys(); i.hasNext(); ) tut.add(l.optString(i.next()));
        tut.add(surum + ".json");
        if (etkinSurum != null) tut.add(etkinSurum + ".json");
        File[] fs = depo.listFiles();
        if (fs != null) for (File f : fs) if (!tut.contains(f.getName())) f.delete();
    }

    private static void yaz(File f, byte[] b) throws IOException {
        AtomicFile a = new AtomicFile(f);
        FileOutputStream o = a.startWrite();
        try {
            o.write(b);
            a.finishWrite(o);
        } catch (IOException e) {
            a.failWrite(o);
            throw e;
        }
    }

    private static String blobOzeti(byte[] b) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-1");
        md.update(("blob " + b.length + "\0").getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte x : md.digest(b)) sb.append(String.format("%02x", x & 255));
        return sb.toString();
    }

    private static byte[] indir(String adres, String tur) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(adres).openConnection();
        try {
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("Accept", tur);
            c.setRequestProperty("User-Agent", "oyun-guncelleyici");
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            return oku(c.getInputStream());
        } finally {
            c.disconnect();
        }
    }

    static byte[] oku(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] t = new byte[65536];
            for (int n; (n = i.read(t)) > 0; ) {
                o.write(t, 0, n);
                if (o.size() > EN_BUYUK) throw new IOException("dosya çok büyük");
            }
            return o.toByteArray();
        }
    }
}
