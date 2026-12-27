using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Linq;
using System.Collections.Generic;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

[assembly: System.Reflection.AssemblyVersion("1.0.0.0")][assembly: System.Reflection.AssemblyInformationalVersion("1.00.00")]
partial class GitStore:Form {
 readonly WebView2 view=new WebView2();
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 readonly HashSet<string> allowed;
 Dictionary<string,string[]> state=new Dictionary<string,string[]>();
 bool busy,ready;
 string path;
 readonly string winget=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),@"Microsoft\WindowsApps\winget.exe");
 [STAThread] static void Main(){if(OpenCurrent())return;Application.EnableVisualStyles(); Application.Run(new GitStore());}
 GitStore(){
 using(var reader=new StreamReader(typeof(GitStore).Assembly.GetManifestResourceStream("packages.json")))
 allowed=new HashSet<string>(json.Deserialize<Dictionary<string,string>>(reader.ReadToEnd()).Values);
 Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath); Text="GitStore 1.00.00";Width=1240;Height=850;StartPosition=FormStartPosition.CenterScreen;
 BackColor=System.Drawing.Color.FromArgb(13,17,23);
 view.Dock=DockStyle.Fill;Controls.Add(view);
 FormClosing+=(s,e)=>{if(busy&&e.CloseReason==CloseReason.UserClosing&&changing){e.Cancel=true;MessageBox.Show(this,"Wait for the current package operation to finish.","GitStore");}};
 Shown+=async delegate{
 try{
 var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GitStore","WebView2"));
 await view.EnsureCoreWebView2Async(env);
 var core=view.CoreWebView2;
 core.Settings.AreHostObjectsAllowed=false;
 core.NewWindowRequested+=(s,e)=>{
 e.Handled=true;Uri u;
 if(Uri.TryCreate(e.Uri,UriKind.Absolute,out u)&&u.Scheme=="https"&&u.IsDefaultPort&&string.IsNullOrEmpty(u.UserInfo)&&(u.Host=="github.com"||u.Host=="apps.apple.com"||u.Host=="f-droid.org"||u.Host=="formulae.brew.sh"))
 try{Process.Start(new ProcessStartInfo(u.AbsoluteUri){UseShellExecute=true});}catch(Exception ex){MessageBox.Show(this,ex.Message);}
 };
 path=new Uri(Path.Combine(Application.StartupPath,"GitStore.html")).AbsoluteUri;
 core.NavigationStarting+=(s,e)=>{if(e.Uri!=path)e.Cancel=true;};
 core.WebMessageReceived+=ReceiveCommand;
 core.Navigate(path);
 }catch(Exception ex){MessageBox.Show(ex.Message,"GitStore startup");Close();}
 };
 }
 bool changing;
 string operation="";
 async Task<string> ReadProgress(StreamReader output){
 var text=new StringBuilder();var buffer=new char[2048];int count;
 string last="";
 while((count=await output.ReadAsync(buffer,0,buffer.Length))>0){
 text.Append(buffer,0,count);
 string tail=text.ToString(Math.Max(0,text.Length-1024),Math.Min(1024,text.Length));
 var lines=Regex.Split(Regex.Replace(tail,@"\x1B\[[0-9;?]*[a-zA-Z]",""),@"[\r\n]+");
 foreach(var line in lines.Reverse().Take(3)){
 var bytes=Regex.Match(line,@"([\d.,]+)\s*([KMGT]?i?B)\s*/\s*([\d.,]+)\s*([KMGT]?i?B)",RegexOptions.IgnoreCase);
 string stage=""; int? percent=null;
 if(Regex.IsMatch(line,"Successfully installed|Successfully upgraded",RegexOptions.IgnoreCase))stage="Finishing…";
 else if(Regex.IsMatch(line,"Starting package install|Starting package upgrade|installer hash|request administrator",RegexOptions.IgnoreCase))stage="Running installer…";
 else if(bytes.Success){
 stage="Downloading · "+bytes.Value;
 double a,b;
 if(double.TryParse(bytes.Groups[1].Value.Replace(',','.'),System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture,out a)&&double.TryParse(bytes.Groups[3].Value.Replace(',','.'),System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture,out b)&&b>0){
 int shift="BKMGT".IndexOf(Char.ToUpperInvariant(bytes.Groups[2].Value[0]))-"BKMGT".IndexOf(Char.ToUpperInvariant(bytes.Groups[4].Value[0]));
 percent=(int)Math.Min(100,Math.Max(0,a/b*Math.Pow(1024,shift)*100));
 }
 }else if(Regex.IsMatch(line,"Downloading ",RegexOptions.IgnoreCase))stage="Downloading…";
 else if(Regex.IsMatch(line,@"\b\d{1,3}%")){
 percent=Math.Min(100,int.Parse(Regex.Match(line,@"(\d{1,3})%").Groups[1].Value));stage="Package progress";
 }else continue;
 if(last!=stage+percent){last=stage+percent;Send(operation,true,stage,percent);}
 break;
 }
 }
 return text.ToString();
 }
 void Send(string message,bool working,string stage="",int? percent=null){
 if(!IsDisposed&&!Disposing)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {type="library",state,ready,working,message,stage,percent}));
 }
 async Task<string> Run(string args){
 var start=new ProcessStartInfo(winget,args+" --source winget --disable-interactivity"){
 UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true,
 StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8,
 WorkingDirectory=Environment.GetFolderPath(Environment.SpecialFolder.System)};
 using(var p=Process.Start(start)){
 var stdout=args=="list"?p.StandardOutput.ReadToEndAsync():ReadProgress(p.StandardOutput);var stderr=p.StandardError.ReadToEndAsync();
 await Task.Run(()=>p.WaitForExit());
 var result=await stdout;var errors=await stderr;
 if(p.ExitCode!=0){
 var lines=Regex.Split(result+"\n"+errors,@"[\r\n]+").Select(l=>l.Trim()).Where(l=>l.Length>5).Reverse().Take(3).Reverse();
 var detail=String.Join(" ",lines);
 throw new Exception("WinGet 0x"+p.ExitCode.ToString("X8")+" "+detail.Substring(0,Math.Min(380,detail.Length)));
 }
 return result;
 }
}
 async Task Scan(){
 ready=false;
 var text=await Run("list");
 if(!Regex.IsMatch(text,@"-{8,}"))throw new Exception("Could not read WinGet's installed-app list. Refresh to retry.");
 var next=new Dictionary<string,string[]>();
 foreach(string line in text.Split('\n')){
 var fields=Regex.Split(line.Trim(),@"\s+");
 for(int i=1;i+1<fields.Length;i++){
 var id=fields[i];if(!allowed.Contains(id))continue;
 if(!next.ContainsKey(id)||i+2<fields.Length)next[id]=new[]{fields[i+1],i+2<fields.Length?fields[i+2]:""};
 break;
 }
 }
 state=next;ready=true;
 }
 async Task<string> InstallArgus(){
  bool arm=String.Equals(Environment.GetEnvironmentVariable("PROCESSOR_ARCHITEW6432")??Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE"),"ARM64",StringComparison.OrdinalIgnoreCase);
  string cpu=arm?"arm64":"x64";
  string name="Argus_0.9.2_"+cpu+"-setup.exe";
  string url="https://github.com/Ray-lea/Argus/releases/download/v0.9.2/"+name;
  string expected=arm?"7f093c6cca01d2ad90fedd7d7747d1cec885ff68b370a531422f794ffde9d596":"4a8300aa0024393802b7b45d343e3532ed9e901860906a0e5ab1279aa2fbbb38";
  if(MessageBox.Show(this,"Install Argus 0.9.2 ("+cpu+") from github.com/Ray-lea/Argus?\n\nGitStore will verify the installer and open the Windows setup wizard.","GitStore",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return "Installation cancelled.";
  Send("Installing Argus",true,"Downloading…");
  byte[] bytes;
  using(var client=Client()){
   client.DownloadProgressChanged+=(s,e)=>Send("Installing Argus",true,"Downloading…",e.ProgressPercentage);
   bytes=await client.DownloadDataTaskAsync(new Uri(url));
  }
  Send("Installing Argus",true,"Verifying installer…");
  using(var hash=System.Security.Cryptography.SHA256.Create()){
   if(BitConverter.ToString(hash.ComputeHash(bytes)).Replace("-","").ToLowerInvariant()!=expected)throw new InvalidDataException("Installer checksum mismatch.");
  }
  string dir=Path.Combine(Path.GetTempPath(),"GitStore-"+Guid.NewGuid().ToString("N"));
  Directory.CreateDirectory(dir);
  string file=Path.Combine(dir,name);
  try{
   File.WriteAllBytes(file,bytes);
   File.WriteAllText(file+":Zone.Identifier","[ZoneTransfer]\r\nZoneId=3\r\nHostUrl="+url+"\r\n");
   Send("Installing Argus",true,"Complete Windows setup…");
   using(var setup=Process.Start(new ProcessStartInfo(file){UseShellExecute=true,WorkingDirectory=dir})){
    if(setup==null)return "Check the Argus setup window.";
    await Task.Run(()=>setup.WaitForExit());
    return setup.ExitCode==0?"Argus setup finished.":"Argus setup closed with code "+setup.ExitCode+".";
   }
  }finally{try{File.Delete(file);Directory.Delete(dir);}catch(IOException){}catch(UnauthorizedAccessException){}}
 }
 async void ReceiveCommand(object sender,CoreWebView2WebMessageReceivedEventArgs e){
 if(e.Source!=path||view.CoreWebView2.Source!=path)return;
 string request;try{request=e.TryGetWebMessageAsString();}catch{return;}
 if(String.IsNullOrEmpty(request)||request.Length>160)return;
 if(Regex.IsMatch(request,@"^/trending(/developers)?(/[a-zA-Z0-9+_%.-]+)?\?since=(daily|weekly|monthly)(&sponsorable=1)?$")&&!request.Contains("/.")){
   string html="";
   try{
     var get=(System.Net.HttpWebRequest)System.Net.WebRequest.Create("https://github.com"+request);
     get.AllowAutoRedirect=false;
     get.UserAgent="GitStore";
     using(var response=await get.GetResponseAsync())
     using(var reader=new StreamReader(response.GetResponseStream(),Encoding.UTF8))html=await reader.ReadToEndAsync();
   }catch(System.Net.WebException){}
   if(!IsDisposed&&!Disposing)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {type="trending",request,html}));
   return;
 }
 if(request=="self-check"){await CheckLatest();return;}
 if(request=="self-install"){await InstallSelf();return;}
 if(busy){Send("WinGet is busy. Please wait…",true);return;}
 busy=true;
 string result="";
 try{
 if(request=="install-argus"){changing=true;result=await InstallArgus();return;}
 if(request=="scan"){Send("Checking installed apps…",true);await Scan();return;}
 if(!ready){result="Refresh the library first.";return;}
 var parts=request.Split(' ');
 bool batch=request=="update-all";
 if(!batch&&(parts.Length!=2||!allowed.Contains(parts[1])||!Regex.IsMatch(parts[1],@"^[A-Za-z0-9.+_-]+$")))return;
 bool install=parts[0]=="install",remove=parts[0]=="uninstall";
 if(!batch&&!install&&!remove&&parts[0]!="update")return;
 var ids=batch?state.Where(x=>x.Value[1]!="").Select(x=>x.Key).OrderBy(x=>x).ToArray():new[]{parts[1]};
 if(ids.Length==0)return;
 foreach(var id in ids)if(!allowed.Contains(id)||(install?state.ContainsKey(id):!state.ContainsKey(id)||(!remove&&state[id][1]==""))){result="Library changed. Refresh and try again.";return;}
 var details=String.Join("\n",ids.Select(id=>id+(install?"":remove?"   "+state[id][0]:"   "+state[id][0]+" → "+state[id][1])));
 if(MessageBox.Show(this,(install?"Install":remove?"Uninstall":"Update")+" via Windows Package Manager?\n\n"+details+"\n\nSource: winget. Windows may ask for administrator permission. Save open work first.","GitStore",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes){result="Cancelled. No packages changed.";return;}
 changing=true;
 int done=0;
 foreach(var id in ids){
 operation=(install?"Installing ":remove?"Uninstalling ":"Updating ")+id+" ("+(done+1)+"/"+ids.Length+")"; Send(operation,true,"Preparing…");
 try{await Run((install?"install --no-upgrade":remove?"uninstall":"upgrade")+" --id "+id+" --exact");done++;}
 catch(Exception ex){result=id+" · "+ex.Message;break;}
 }
 if(done>0)result=(install?"Installation finished. ":remove?"Uninstalled "+ids[0]+". ":"Updated "+done+" of "+ids.Length+". ")+result;
 Send(operation,true,"Refreshing library…");try{await Scan();if(remove&&done>0&&state.ContainsKey(ids[0]))result="WinGet still detects "+ids[0]+". Refresh to check again.";}catch(Exception ex){result+=" Refresh failed. "+ex.Message;}
 }catch(Exception ex){result=(request=="install-argus"?"Argus setup failed. ":"WinGet unavailable. Check App Installer and refresh. ")+ex.Message;}
 finally{changing=false;busy=false;Send(result,false);}
 }
}



