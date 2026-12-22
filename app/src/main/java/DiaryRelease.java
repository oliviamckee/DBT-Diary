// Adapted from Dayglow by Olivia McKee. See NOTICE and LICENSE.
package app.stillwater.diary;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.regex.*;
import org.json.*;

/** Only the official repository can supply a stable Diary release. */
final class DiaryRelease {
    static final String REPO="oliviamckee/DBT-Diary";
    static final String PAGE="https://github.com/"+REPO+"/releases/";
    static final String API="https://api.github.com/repos/"+REPO+"/releases/latest";
    private static final String NUMBER="(0|[1-9][0-9]{0,7})";
    private static final Pattern VERSION=Pattern.compile(NUMBER+"\\."+NUMBER+"\\."+NUMBER);
    final String version;
    final String download;
    final String sha256;

    private DiaryRelease(String version,String download,String hash) {
        this.version=version;
        this.download=download;
        this.sha256=hash;
    }
    boolean installable() { return download!=null && sha256!=null; }
    boolean newerThan(String installed) {
        Matcher a=VERSION.matcher(version), b=VERSION.matcher(installed);
        if(!a.matches() || !b.matches()) return false;
        for(int i=1;i<=3;i++) {
            int latest=Integer.parseInt(a.group(i)), current=Integer.parseInt(b.group(i));
            if(latest!=current) return latest>current;
        }
        return false;
    }
    static boolean due(long now,long lastAttempt,boolean success) {
        return lastAttempt<=0 || now<lastAttempt || now-lastAttempt>=(success?86400000L:3600000L);
    }
    static DiaryRelease parse(String json) throws JSONException {
        JSONObject release=new JSONObject(json);
        String tag=release.getString("tag_name");
        if(release.getBoolean("draft") || release.getBoolean("prerelease") ||
           !tag.startsWith("v") || !VERSION.matcher(tag.substring(1)).matches() ||
           !(PAGE+"tag/"+tag).equals(release.getString("html_url")))
            throw new JSONException("Invalid stable release");
        String version=tag.substring(1);
        String asset=PAGE+"download/"+tag+"/DBT-Diary.apk";
        JSONArray files=release.getJSONArray("assets");
        for(int i=0;i<files.length();i++) {
            JSONObject f=files.getJSONObject(i);
            if("DBT-Diary.apk".equals(f.optString("name")) && "uploaded".equals(f.optString("state")) &&
               asset.equals(f.optString("browser_download_url"))) {
                String value=f.optString("digest");
                if(value.matches("sha256:[A-Fa-f0-9]{64}"))
                    return new DiaryRelease(version,asset,value.substring(7));
            }
        }
        return new DiaryRelease(version,null,null);
    }
    static DiaryRelease cached(String json) throws JSONException {
        JSONObject data=new JSONObject(json);
        String v=data.getString("version");
        String hash=data.optString("hash");
        if(!VERSION.matcher(v).matches()) throw new JSONException("Bad version");
        if(!hash.matches("[A-Fa-f0-9]{64}")) return new DiaryRelease(v,null,null);
        return new DiaryRelease(v,PAGE+"download/v"+v+"/DBT-Diary.apk",hash);
    }
    static String fetch() throws IOException,JSONException {
        HttpURLConnection request=(HttpURLConnection)new URL(API).openConnection();
        request.setConnectTimeout(8000);
        request.setReadTimeout(10000);
        request.setUseCaches(false);
        request.setInstanceFollowRedirects(false);
        request.setRequestProperty("Accept","application/vnd.github+json");
        request.setRequestProperty("User-Agent","DBT-Diary-Android");
        try {
            if(request.getResponseCode()!=200) throw new IOException("Release unavailable");
            try(InputStream in=request.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()) {
                byte[] buffer=new byte[4096];
                for(int n;(n=in.read(buffer))!=-1;) {
                    if(out.size()+n>262144) throw new IOException("Release too large");
                    out.write(buffer,0,n);
                }
                DiaryRelease checked=parse(new String(out.toByteArray(),StandardCharsets.UTF_8));
                // Persist only the validated version and digest. Never execute release text.
                JSONObject cache=new JSONObject().put("version",checked.version);
                if(checked.installable()) cache.put("hash",checked.sha256);
                return cache.toString();
            }
        } finally { request.disconnect(); }
    }
}
