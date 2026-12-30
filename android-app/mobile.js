// Android-only download and history window adapters.
(() => {
 const objects=new Map(),create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL),click=HTMLAnchorElement.prototype.click;
 URL.createObjectURL=blob=>{const url=create(blob);objects.set(url,blob);return url;};
 URL.revokeObjectURL=url=>{objects.delete(url);revoke(url);};
 HTMLAnchorElement.prototype.click=function(){const blob=objects.get(this.href);if(!blob||!this.download)return click.call(this);const name=this.download,reader=new FileReader();reader.onload=()=>AndroidApp.saveFile(name,String(reader.result).split(',')[1]);reader.onerror=()=>alert('File save ke liye prepare nahi hui.');reader.readAsDataURL(blob);};
 const originalOpen=window.open;
 window.open=function(url,name,options){if(name!=='ganesham-estimates')return originalOpen.call(window,url,name,options);
   const backdrop=document.createElement('div');backdrop.style.cssText='position:fixed;inset:0;background:#0009;z-index:9999;display:flex;align-items:center;justify-content:center';
   const frame=document.createElement('iframe');frame.title='All estimates';frame.style.cssText='width:90%;height:80%;background:white;border:0;border-radius:12px';
   const close=document.createElement('button');close.textContent='Close';close.style.cssText='position:absolute;right:6%;top:5%;z-index:1';close.onclick=()=>backdrop.remove();backdrop.append(frame,close);document.body.append(backdrop);frame.contentWindow.close=()=>backdrop.remove();return frame.contentWindow;
 };
})();
