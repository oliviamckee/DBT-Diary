// Adapted from Dayglow by Olivia McKee. See NOTICE and LICENSE.
package app.stillwater.diary;

import org.json.*;
import java.io.*;
import java.net.URL;

public class ReleaseTest {
    static void expect(boolean value) {
        if(!value) throw new AssertionError();
    }
    static void invalid(JSONObject fixture) throws Exception {
        try { DiaryRelease.parse(fixture.toString()); throw new AssertionError(); }
        catch(JSONException expected) {}
    }
    static void reject(byte[] data,int expected,String hash) throws Exception {
        try {
            UpdateDownload.copy(new ByteArrayInputStream(data),null,expected,hash,p->{});
            throw new AssertionError("Bad download accepted");
        } catch (IOException | SecurityException expectedFailure) {}
    }
    public static void main(String[] args) throws Exception {
        if(args.length>0 && "--live".equals(args[0])) {
            DiaryRelease live=DiaryRelease.cached(DiaryRelease.fetch());
            System.out.println(live.version+" "+live.download);
            expect(live.installable());
            File output=File.createTempFile("tested-release-",".apk",new File("build"));
            try {
                UpdateDownload.download(live,output,p->{});
                System.out.println(output.length()+" bytes verified with release SHA-256 "+live.sha256);
            } finally {output.delete();}
            return;
        }
        String tag="v0.10.0", name="DBT-Diary.apk";
        String asset=DiaryRelease.PAGE+"download/"+tag+"/"+name;
        String hash="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
        JSONObject file=new JSONObject().put("state","uploaded").put("name",name).put("browser_download_url",asset);
        JSONObject fixture=new JSONObject().put("tag_name",tag).put("html_url",DiaryRelease.PAGE+"tag/"+tag)
            .put("draft",false).put("prerelease",false).put("assets",new JSONArray().put(file))
            .put("body","SHA-256 "+hash);
        DiaryRelease release=DiaryRelease.parse(fixture.toString());
        expect(!release.installable());
        byte[] abc={97,98,99};
        ByteArrayOutputStream copied=new ByteArrayOutputStream();
        UpdateDownload.copy(new ByteArrayInputStream(abc),copied,3,hash,p->expect(p==100));
        expect(java.util.Arrays.equals(copied.toByteArray(),abc));
        reject(abc,4,hash);
        reject(abc,UpdateDownload.LIMIT+1,hash);
        reject(new byte[0],-1,hash);
        reject(new byte[]{97,98,100},3,hash);
        expect(UpdateDownload.assetHost(new URL("https://release-assets.githubusercontent.com/file")));
        for(String bad:new String[]{"http://objects.githubusercontent.com/file","https://objects.githubusercontent.com.example/",
            "https://other@objects.githubusercontent.com/file","https://objects.githubusercontent.com:8443/file"})
            expect(!UpdateDownload.assetHost(new URL(bad)));
        expect(release.newerThan("0.9.99") && !release.newerThan("0.10.0") && !release.newerThan("1.0.0"));
        file.put("digest","sha256:123");
        expect(!DiaryRelease.parse(fixture.toString()).installable());
        file.put("digest","sha256:"+hash);
        expect(hash.equals(DiaryRelease.parse(fixture.toString()).sha256));
        expect(asset.equals(DiaryRelease.parse(fixture.toString()).download));
        expect(asset.equals(DiaryRelease.cached(new JSONObject().put("version","0.10.0").put("hash",hash).toString()).download));
        file.put("name","different.apk");
        expect(!DiaryRelease.parse(fixture.toString()).installable());
        file.put("name",name).put("browser_download_url",asset.replace("github.com","example.com"));
        expect(DiaryRelease.parse(fixture.toString()).download==null);
        invalid(fixture.put("draft",true));
        invalid(fixture.put("draft",false).put("prerelease",true));
        invalid(fixture.put("prerelease",false).put("tag_name","v0.9.0"));
        invalid(fixture.put("tag_name","v1.0.0-rc").put("html_url",DiaryRelease.PAGE+"tag/v1.0.0-rc"));
        expect(DiaryRelease.due(1,0,true) && DiaryRelease.due(1,2,true));
        expect(!DiaryRelease.due(86400000,1,true) && DiaryRelease.due(86400001,1,true));
        expect(!DiaryRelease.due(3600000,1,false) && DiaryRelease.due(3600001,1,false));
        System.out.println("Release versions, downloads and retry schedule passed");
    }
}
