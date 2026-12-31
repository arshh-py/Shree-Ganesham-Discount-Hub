using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

internal static class BillingSetup {
  static readonly string[] Files = { "Shree Ganesham Billing.exe", "index.html", "database.js", "products.js", "payment-qr.js", "receipt-image.js", "history.js", "jszip.min.js", "JSZIP-LICENSE.txt", "daily-template.js", "daily-report.js", "daily-ui.js", "bill-tools.js", "khata.js", "reports.js", "ganesha-background.png", "READ ME - Billing.txt" };
  static string EdgePath() {
    string[] roots = { Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) };
    foreach (string root in roots) { string p=Path.Combine(root,"Microsoft","Edge","Application","msedge.exe"); if(File.Exists(p)) return p; }
    return null;
  }
  static void CopyFiles(string folder) {
    Directory.CreateDirectory(folder);
    foreach (string name in Files) {
      using (Stream input=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) {
        if(input==null) throw new Exception("Setup file missing: " + name);
        string destination=Path.Combine(folder,name), temporary=destination+".installing";
        using (FileStream output=new FileStream(temporary,FileMode.Create,FileAccess.Write)) input.CopyTo(output);
        if(File.Exists(destination)) File.Replace(temporary,destination,null); else File.Move(temporary,destination);
      }
    }
  }
  static void Shortcut(string path,string target,string folder) {
    Type type=Type.GetTypeFromProgID("WScript.Shell");
    if(type==null) throw new Exception("Windows shortcut service unavailable.");
    dynamic shell=Activator.CreateInstance(type), link=shell.CreateShortcut(path);
    link.TargetPath=target;link.WorkingDirectory=folder;link.Description="Shree Ganesham Billing";link.Save();
  }
  static bool InstallEdge() {
    if(EdgePath()!=null)return true;
    MessageBox.Show("Microsoft Edge nahi mila. Setup Windows Package Manager se Edge install karega. Internet aur Windows permission ki zarurat ho sakti hai.","Shree Ganesham Setup");
    try {
      var start=new ProcessStartInfo("winget.exe","install --id Microsoft.Edge --exact --accept-package-agreements --accept-source-agreements --disable-interactivity") { UseShellExecute=false, CreateNoWindow=true };
      using(var process=Process.Start(start)){process.WaitForExit();}
    } catch { }
    return EdgePath()!=null;
  }
  [STAThread] static int Main(string[] args) {
    try {
      if(args.Length==2 && args[0]=="--test-extract") {CopyFiles(args[1]);return 0;}
      if(MessageBox.Show("Shree Ganesham Billing install karein?\n\nAgar app pehle se khuli hai to setup se pehle uski sab windows band karein. App current Windows user ke liye install hogi aur desktop shortcut banega.","Shree Ganesham Setup",MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK)return 1;
      if(!InstallEdge()){MessageBox.Show("Microsoft Edge automatically install nahi hua. Internet connection check karein, Microsoft Edge install karein aur setup dobara chalayein.","Setup incomplete",MessageBoxButtons.OK,MessageBoxIcon.Error);return 1;}
      string folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Shree Ganesham Billing");
      CopyFiles(folder);
      string exe=Path.Combine(folder,"Shree Ganesham Billing.exe");
      Shortcut(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"Shree Ganesham Billing.lnk"),exe,folder);
      string programs=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"Shree Ganesham Billing");Directory.CreateDirectory(programs);
      Shortcut(Path.Combine(programs,"Shree Ganesham Billing.lnk"),exe,folder);
      MessageBox.Show("Installation complete. Desktop par Shree Ganesham Billing shortcut se app kholiye.\n\nPurane computer ka backup app mein import kar sakte hain.","Setup complete",MessageBoxButtons.OK,MessageBoxIcon.Information);
      return 0;
    } catch(Exception ex){MessageBox.Show("Setup complete nahi hua: "+ex.Message,"Setup error",MessageBoxButtons.OK,MessageBoxIcon.Error);return 1;}
  }
}
