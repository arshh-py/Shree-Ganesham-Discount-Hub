package in.shreeganesham.billing;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.print.PrintManager;
import android.print.PrintDocumentAdapter;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;

public class MainActivity extends Activity {
  private static final int OPEN_FILE=110, SAVE_FILE=111;
  private static final String ORIGIN="https://billing.local/";
  private WebView web;
  private ValueCallback<Uri[]> pendingPicker;
  private byte[] pendingBytes;

  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    web=new WebView(this); setContentView(web);
    WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setSupportMultipleWindows(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setDefaultTextEncodingName("UTF-8");
    web.addJavascriptInterface(new Bridge(),"AndroidApp");
    web.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){return !isLocal(req.getUrl());}
      @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
        Uri uri=req.getUrl(); if(!isLocal(uri))return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
        String path=uri.getPath();if(path==null||path.equals("/"))path="/index.html";
        if(path.contains("..")||path.indexOf('/',1)>=0)return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
        try{String file=path.substring(1),ext=MimeTypeMap.getFileExtensionFromUrl(file).toLowerCase(Locale.ROOT),type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);if(file.endsWith(".js"))type="application/javascript";if(type==null)type="application/octet-stream";InputStream stream=getAssets().open("web/"+file);return new WebResourceResponse(type,"UTF-8",stream);}catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));}
      }
    });
    web.setWebChromeClient(new WebChromeClient(){
      @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
        if(pendingPicker!=null)pendingPicker.onReceiveValue(null);pendingPicker=callback;
        try{Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType("*/*");intent.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","image/png","image/jpeg","image/webp"});startActivityForResult(intent,OPEN_FILE);return true;}catch(Exception e){pendingPicker=null;callback.onReceiveValue(null);toast("File picker open nahi hua.");return false;}
      }
    });
    web.loadUrl(ORIGIN+"index.html");
  }
  private boolean isLocal(Uri uri){return uri!=null&&"https".equals(uri.getScheme())&&"billing.local".equals(uri.getHost())&&uri.getPort()==-1;}
  private void toast(String message){runOnUiThread(()->Toast.makeText(this,message,Toast.LENGTH_LONG).show());}
  public class Bridge {
    @JavascriptInterface public void printBill(){runOnUiThread(()->{try{PrintManager manager=(PrintManager)getSystemService(PRINT_SERVICE);PrintDocumentAdapter adapter=web.createPrintDocumentAdapter("Shree Ganesham Bill");manager.print("Shree Ganesham Bill",adapter,null);}catch(Exception e){toast("Print service open nahi hui.");}});}
    @JavascriptInterface public void openWhatsApp(String phone,String text){
      if(phone==null||text==null||!phone.matches("\\d{0,15}")||text.length()>20000)return;
      Uri uri=Uri.parse("https://wa.me/"+phone).buildUpon().appendQueryParameter("text",text).build();
      runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(Exception e){toast("WhatsApp nahi khula.");}});
    }
    @JavascriptInterface public void saveFile(String name,String encoded){
      try{if(!(name.endsWith(".json")||name.endsWith(".xlsx")||name.endsWith(".csv"))||encoded.length()>20000000)throw new IllegalArgumentException();byte[] data=Base64.decode(encoded,Base64.DEFAULT);runOnUiThread(()->{try{if(pendingBytes!=null){toast("Pehle current file save karein.");return;}pendingBytes=data;Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType(name.endsWith(".xlsx")?"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":name.endsWith(".csv")?"text/csv":"application/json");intent.putExtra(Intent.EXTRA_TITLE,name);startActivityForResult(intent,SAVE_FILE);}catch(Exception e){pendingBytes=null;toast("File save window nahi khuli.");}});}catch(Exception e){toast("File prepare nahi hui.");}
    }
  }
  @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);
    if(request==OPEN_FILE){if(pendingPicker!=null){pendingPicker.onReceiveValue(result==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null);pendingPicker=null;}}
    if(request==SAVE_FILE){byte[] bytes=pendingBytes;pendingBytes=null;if(result==RESULT_OK&&data!=null&&data.getData()!=null&&bytes!=null){try(OutputStream out=getContentResolver().openOutputStream(data.getData())){if(out==null)throw new Exception();out.write(bytes);toast("File save ho gayi.");}catch(Exception e){toast("File save nahi hui. Dobara try karein.");}}}
  }
  @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
}
