package app.gitstore.catalog;
import android.app.Activity;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.content.Intent;
import android.net.Uri;
import java.util.Arrays;
public class Main extends Activity {
 WebView web;
 public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);
  web.setBackgroundColor(0xff010409);
  if(android.os.Build.VERSION.SDK_INT>=35)web.setOnApplyWindowInsetsListener((v,i)->{
   android.graphics.Insets b=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
   v.setPadding(b.left,b.top,b.right,b.bottom);return i;
  });
  setContentView(web);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
    Uri u=r.getUrl();
    if("https".equals(u.getScheme())&&Arrays.asList("github.com","apps.apple.com","formulae.brew.sh","f-droid.org").contains(u.getHost())){
     try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(android.content.ActivityNotFoundException ignored){}
    }
    return true;
   }
  });
  web.loadUrl("file:///android_asset/index.html");
 }
 public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
}
