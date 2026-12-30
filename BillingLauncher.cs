using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

internal static class BillingLauncher {
  [STAThread] private static void Main() {
    string root = AppDomain.CurrentDomain.BaseDirectory;
    string page = Path.Combine(root, "index.html");
    string edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe");
    if (!File.Exists(edge)) edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe");
    if (!File.Exists(edge)) edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft", "Edge", "Application", "msedge.exe");
    if (!File.Exists(page)) { MessageBox.Show("Billing files missing hain. Software ko poore folder se start karein.", "Shree Ganesham Billing"); return; }
    if (!File.Exists(edge)) { MessageBox.Show("Microsoft Edge nahi mila. Microsoft Edge install karein.", "Shree Ganesham Billing"); return; }
    try { Process.Start(new ProcessStartInfo(edge, "--app=\"" + new Uri(page).AbsoluteUri + "\"") { UseShellExecute = false }); }
    catch (Exception ex) { MessageBox.Show("Software open nahi hua: " + ex.Message, "Shree Ganesham Billing"); }
  }
}
