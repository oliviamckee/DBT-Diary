package app.stillwater.diary;
import android.app.Activity;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.os.Bundle;
import android.content.Intent;
import android.content.SharedPreferences;
import org.json.JSONObject;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import android.util.AtomicFile;
import android.view.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class Main extends Activity {
    private WebView page;
    private SharedPreferences updates;
    private String installed;
    private long updatedAt;
    private static volatile boolean checking;
    private final SharedPreferences.OnSharedPreferenceChangeListener updateListener = (prefs, key) -> {
        if ("attempt".equals(key)) updateChanged();
    };
    void updateChanged() {
        if (!isDestroyed() && page!=null)
            page.evaluateJavascript("if (typeof updateStatusChanged==='function') updateStatusChanged()",null);
    }
    private void checkUpdates(boolean manual) {
        if (checking || UpdateInstaller.busy()) return;
        if (!manual && (!updates.getBoolean("automatic",false) ||
                !DiaryRelease.due(System.currentTimeMillis(),updates.getLong("attempt",0),
                    !updates.getBoolean("failed",false)))) return;
        checking=true;
        updateChanged();
        new Thread(() -> {
            SharedPreferences.Editor result=updates.edit();
            try {
                result.putString("release",DiaryRelease.fetch())
                    .putLong("checked",System.currentTimeMillis()).putBoolean("failed",false);
            } catch (Exception unavailable) {
                result.putBoolean("failed",true);
            }
            runOnUiThread(() -> {
                checking=false;
                UpdateInstaller.checked();
                result.putLong("attempt",System.currentTimeMillis()).apply();
                updateChanged();
            });
        },"DiaryUpdate").start();
    }
    private DiaryRelease availableUpdate() {
        String raw=updates.getString("release",null);
        if (raw!=null) try {
            DiaryRelease release=DiaryRelease.cached(raw);
            if (release.newerThan(installed)) return release;
        } catch (org.json.JSONException ignored) {}
        return null;
    }

    // Downloading may take time. Only interrupt the user if they still
    // have the update panel open and all their changes are on disk.
    void confirmUpdateReady(ValueCallback<Boolean> callback) {
        if(isDestroyed()||isFinishing()){callback.onReceiveValue(false);return;}
        page.evaluateJavascript("typeof canInstallUpdate==='function' && canInstallUpdate()",
            result -> callback.onReceiveValue("true".equals(result)));
    }
    @Override protected void onResume(){
        super.onResume();
        UpdateInstaller.resume(this);
        checkUpdates(false);
    }
    @Override protected void onPause(){
        UpdateInstaller.pause(this);
        super.onPause();
    }
    private android.widget.FrameLayout frame;
    private void setColors(boolean dark) {
        int background=android.graphics.Color.parseColor(dark?"#142128":"#FFFEFB");
        frame.setBackgroundColor(background);
        page.setBackgroundColor(background);
        if(android.os.Build.VERSION.SDK_INT>=30) {
            int mask=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(dark?0:mask,mask);
        }else{
            getWindow().setNavigationBarColor(background);
            getWindow().setStatusBarColor(background);
            getWindow().getDecorView().setSystemUiVisibility(dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }
    private AtomicFile diary;
    private ValueCallback<Uri[]> chooser;
    private String pending;
    private static final String ROOT="https://stillwater.invalid/";
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        updates=getSharedPreferences("app_updates",MODE_PRIVATE);
        updates.registerOnSharedPreferenceChangeListener(updateListener);
        try {
            android.content.pm.PackageInfo info=getPackageManager().getPackageInfo(getPackageName(),0);
            installed=info.versionName;
            if (info.lastUpdateTime>info.firstInstallTime) updatedAt=info.lastUpdateTime;
        } catch (android.content.pm.PackageManager.NameNotFoundException impossible) {
            throw new IllegalStateException(impossible);
        }
        if(android.os.Build.VERSION.SDK_INT>=33)setRecentsScreenshotEnabled(false);
        if(android.os.Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            getWindow().setStatusBarColor(0);
            getWindow().setNavigationBarColor(0);
            getWindow().setNavigationBarContrastEnforced(false);
        }
        diary=new AtomicFile(new File(getFilesDir(),"diary"));
        page=new WebView(this);
        page.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        frame=new android.widget.FrameLayout(this);
        frame.addView(page,new android.widget.FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        setColors((getResources().getConfiguration().uiMode&48)==32);
        if(android.os.Build.VERSION.SDK_INT>=30)frame.setOnApplyWindowInsetsListener((v,w)->{
            android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
        });
        frame.requestApplyInsets();
        WebSettings prefs=page.getSettings();
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setJavaScriptEnabled(true);
        prefs.setBlockNetworkLoads(true);
        prefs.setCacheMode(WebSettings.LOAD_NO_CACHE);
        page.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){return true;}
            public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                String url=req.getUrl().toString();
                if(url.startsWith(ROOT)){
                    String name=url.substring(ROOT.length());
                    String mime=null;
                    switch(name){
                        case "index.html":mime="text/html";break;
                        case "updates.js":case "app.js":case "skills.js":case "care.js":case "report.js":mime="application/javascript";break;
                        case "style.css":mime="text/css";break;
                        case "lake.svg":mime="image/svg+xml";break;
                        case "jakarta.woff2":mime="font/woff2";break;
                    }
                    if(mime!=null)try{return new WebResourceResponse(mime,null,getAssets().open(name));}catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","utf-8",null);
            }
        });
        page.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=callback;
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),2);
                return true;
            }
        });
        page.addJavascriptInterface(new Bridge(),"Diary");
        page.loadUrl(ROOT+"index.html"+(Reminder.ACTION.equals(getIntent().getAction())?"#prep":""));
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        if(Reminder.ACTION.equals(intent.getAction()))page.evaluateJavascript("go(5)",null);
    }
    private static final String EXERCISE="android.permission.health.READ_EXERCISE";
    private static final String DAYGLOW="app.daytrail.planner";
    private int sleepId,exerciseId;
    private String exerciseDay,exerciseRoll;
    void careResult(int id,String status,String json){
        if(isDestroyed()||isFinishing())return;
        page.evaluateJavascript("careResult("+id+",'"+status+"',"+json+")",null);
    }
    private boolean installed(String name){
        try{getPackageManager().getApplicationInfo(name,0);return true;}
        catch(android.content.pm.PackageManager.NameNotFoundException missing){return false;}
    }
    private void readExercise(){
        if(android.os.Build.VERSION.SDK_INT>=34){
            try{new Workouts(this,exerciseId,exerciseDay,exerciseRoll).read(-1);}
            catch(RuntimeException error){careResult(exerciseId,"error","null");}
        }
    }
    private String pendingDays;
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] result){
        super.onRequestPermissionsResult(code,p,result);
        if(code==32){
            if(result.length>0 && result[0]==0)readExercise();
            else careResult(exerciseId,"denied","null");
            return;
        }
        if(code!=31)return;
        boolean allowed=result.length>0&&result[0]==0&&pendingDays!=null;
        Reminder.configure(this,allowed?pendingDays:"");
        if(!allowed){
            page.evaluateJavascript("if(document.getElementById('notify'))document.getElementById('notify').checked=false",null);
            message("Notifications are off. The in-app prompt is still available.");
        }
        pendingDays=null;
    }
    // A script-free view receives only the selected report, without diary storage or bridge access.
    private WebView reportView;
    private void openPrintPreview(String html){
        if(isFinishing()||isDestroyed())return;
        PrintManager manager=(PrintManager)getSystemService(PRINT_SERVICE);
        if(manager==null){message("Printing unavailable. Save the HTML file instead.");return;}
        if(reportView!=null)reportView.destroy();
        reportView=new WebView(this);
        reportView.getSettings().setBlockNetworkLoads(true);
        reportView.getSettings().setAllowFileAccess(false);
        reportView.getSettings().setAllowContentAccess(false);
        reportView.setWebViewClient(new WebViewClient(){
            @Override public void onPageFinished(WebView view,String url){
                if(view!=reportView||isFinishing()||isDestroyed())return;
                view.setWebViewClient(new WebViewClient());
                String name="DBT Diary report";
                try{
                    manager.print(name,view.createPrintDocumentAdapter(name),
                        new PrintAttributes.Builder()
                            .setMediaSize(PrintAttributes.MediaSize.NA_LETTER)
                            .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                            .setMinMargins(PrintAttributes.Margins.NO_MARGINS).build());
                }catch(RuntimeException error){message("Could not open printing. Save the HTML file instead.");}
            }
        });
        reportView.loadDataWithBaseURL("https://report.invalid/",html,"text/html","UTF-8",null);
    }
    @Override protected void onDestroy(){
        updates.unregisterOnSharedPreferenceChangeListener(updateListener);
        if(reportView!=null){reportView.destroy();reportView=null;}
        super.onDestroy();
    }
    public final class Bridge {
        @JavascriptInterface public String updateStatus() {
            DiaryRelease next=availableUpdate();
            try {
                return new JSONObject().put("installed",installed)
                    .put("justUpdated",updatedAt>0 && System.currentTimeMillis()-updatedAt<86400000L
                        && !installed.equals(updates.getString("acknowledged","")))
                    .put("available",next==null?"":next.version)
                    .put("downloadable",next!=null && next.installable())
                    .put("phase",UpdateInstaller.state(Main.this,next))
                    .put("progress",UpdateInstaller.progress())
                    .put("permission",next!=null && getPackageManager().canRequestPackageInstalls())
                    .put("dismissed",updates.getString("dismissed",""))
                    .put("automatic",updates.getBoolean("automatic",false))
                    .put("checking",checking).put("failed",updates.getBoolean("failed",false))
                    .put("checked",updates.getLong("checked",0)).toString();
            } catch (org.json.JSONException impossible) { return "{}"; }
        }
        @JavascriptInterface public void checkUpdates() {
            runOnUiThread(() -> Main.this.checkUpdates(true));
        }
        @JavascriptInterface public void setAutoUpdates(boolean enabled) {
            updates.edit().putBoolean("automatic",enabled).apply();
            runOnUiThread(() -> Main.this.checkUpdates(false));
        }
        @JavascriptInterface public void acknowledgeUpdate() {
            updates.edit().putString("acknowledged",installed).apply();
        }
        @JavascriptInterface public void dismissUpdate(String version) {
            DiaryRelease next=availableUpdate();
            if (next!=null && next.version.equals(version))
                updates.edit().putString("dismissed",version).apply();
        }
        @JavascriptInterface public void installUpdate(String version) {
            runOnUiThread(() -> {
                DiaryRelease next=availableUpdate();
                if(checking || next==null || !next.version.equals(version)) {
                    updateChanged();
                    return;
                }
                updates.edit().remove("dismissed").apply();
                UpdateInstaller.start(Main.this,next);
            });
        }
        @JavascriptInterface public void openRelease() {
            runOnUiThread(() -> {
                DiaryRelease next=availableUpdate();
                String url=next==null?DiaryRelease.PAGE+"latest":DiaryRelease.PAGE+"tag/v"+next.version;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));
                } catch (android.content.ActivityNotFoundException missing) {
                    android.widget.Toast.makeText(Main.this,"No browser available",android.widget.Toast.LENGTH_LONG).show();
                }
            });
        }
        @JavascriptInterface public boolean dayglowInstalled(){return installed(DAYGLOW);}
        @JavascriptInterface public void requestSleep(int id,String morning){
            runOnUiThread(()->{
                sleepId=id;
                try{
                    startActivityForResult(new Intent().setClassName(DAYGLOW,DAYGLOW+".SleepRequest")
                        .putExtra("morning",morning),33);
                }catch(RuntimeException missing){careResult(id,"unavailable","null");}
            });
        }
        @JavascriptInterface public boolean samsungInstalled(){
            return android.os.Build.VERSION.SDK_INT>=34 && installed("com.sec.android.app.shealth") && Workouts.available(Main.this);
        }
        @JavascriptInterface public boolean canReadExercise(){return checkSelfPermission(EXERCISE)==0;}
        @JavascriptInterface public void requestExercise(int id,String day,String roll){
            runOnUiThread(()->{
                exerciseId=id;exerciseDay=day;exerciseRoll=roll;
                try{
                    if(canReadExercise())readExercise();
                    else requestPermissions(new String[]{EXERCISE},32);
                }catch(RuntimeException error){careResult(id,"error","null");}
            });
        }
        @JavascriptInterface public void healthSettings(boolean samsung){
            runOnUiThread(()->{
                try{
                    startActivity(new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS")
                        .putExtra(Intent.EXTRA_PACKAGE_NAME,samsung?"com.sec.android.app.shealth":getPackageName()));
                }catch(RuntimeException unavailable){
                    try{startActivity(new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"));}
                    catch(RuntimeException missing){message("Search for Health Connect in Android Settings.");}
                }
            });
        }
        @JavascriptInterface public String reportName(){
            return getSharedPreferences("reports",MODE_PRIVATE).getString("name","");
        }
        @JavascriptInterface public boolean saveReportName(String name){
            if(name==null || name.length()>100)return false;
            SharedPreferences.Editor edit=getSharedPreferences("reports",MODE_PRIVATE).edit();
            if(name.isEmpty())edit.remove("name");
            else edit.putString("name",name);
            return edit.commit();
        }
        @JavascriptInterface public void printReport(String html){
            runOnUiThread(()->openPrintPreview(html));
        }
        @JavascriptInterface public boolean remindersEnabled(){
            return !Reminder.days(Main.this).isEmpty()&&getSystemService(android.app.NotificationManager.class).areNotificationsEnabled();
        }
        @JavascriptInterface public void setReminders(String days){
            runOnUiThread(()->{
                if(!days.isEmpty()&&android.os.Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0){
                    pendingDays=days;
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},31);
                }else Reminder.configure(Main.this,days);
            });
        }
        @JavascriptInterface public void colors(boolean dark){runOnUiThread(()->setColors(dark));}
        @JavascriptInterface public String read(){

            try{return new String(diary.readFully(),StandardCharsets.UTF_8);}
            catch(Exception error){return diary.getBaseFile().exists() ? "read error" : "";}
        }
        @JavascriptInterface public boolean write(String text){
            FileOutputStream out=null;
            try{
                out=diary.startWrite();
                out.write(text.getBytes(StandardCharsets.UTF_8));
                out.getFD().sync();
                diary.finishWrite(out);
                return text.equals(read());
            }catch(Exception e){if(out!=null)diary.failWrite(out);return false;}
        }
        @JavascriptInterface public void exportFile(String name,String content){
            runOnUiThread(()->{
                pending=content;
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(name.endsWith(".txt")?"text/plain":name.endsWith(".html")?"text/html":"application/octet-stream").putExtra(Intent.EXTRA_TITLE,name),1);
            });
        }
    }
    private void message(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        UpdateInstaller.settingsResult(request);
        if(request==33){
            int minutes=result==RESULT_OK&&data!=null?data.getIntExtra("minutes",0):0;
            careResult(sleepId,minutes>0&&minutes<=1440?"ok":"cancel",Integer.toString(minutes));
            return;
        }
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        if(request==2&&chooser!=null){chooser.onReceiveValue(uri==null?null:new Uri[]{uri});chooser=null;}
        if(request==1){
            String content=pending;pending=null;
            if(uri==null)return;
            if(content==null){message("Export interrupted. Please try again.");return;}
            try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                out.write(content.getBytes(StandardCharsets.UTF_8));
            }catch(Exception e){message("File could not be saved.");return;}
            message("File saved");
        }
    }
    @Override public void onBackPressed(){
        page.evaluateJavascript("(()=>{if(modal.open)modal.close();else if(tab!==0)go(0);else return true;return false})()",result->{if("true".equals(result))moveTaskToBack(true);});
    }
}
