using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Security.Cryptography;
using System.IO.Compression;
using System.Windows.Forms;
using System.Text.RegularExpressions;

partial class GitStore {
 const string Repo="harshpreeetsingh/Git-Store";
 static readonly string Current=FileVersionInfo.GetVersionInfo(Application.ExecutablePath).ProductVersion;
 static readonly string[] Files={"GitStore.html","Microsoft.Web.WebView2.Core.dll","Microsoft.Web.WebView2.WinForms.dll","WebView2Loader.dll","NOTICE.txt","LICENSE.txt","GitStore.exe"};
 public class Asset {public string name {get;set;} public string digest {get;set;} public long size {get;set;}}
 public class Release {public string tag_name {get;set;} public bool draft {get;set;} public bool prerelease {get;set;} public Asset[] assets {get;set;}}
 Release offer;
 bool checking;
 static Version ParseTag(string tag){
  Version v;
  if(tag==null||!Regex.IsMatch(tag,@"^v?[0-9]{1,5}\.[0-9]{1,5}\.[0-9]{1,5}$")||!Version.TryParse(tag.TrimStart('v'),out v))throw new InvalidDataException("Unsupported release tag.");
  return v;
 }
 static string Versions(){
  var here=new DirectoryInfo(Application.StartupPath);
  return here.Parent!=null&&here.Parent.Name=="GitStore-versions"?here.Parent.FullName:Path.Combine(here.FullName,"GitStore-versions");
 }
 static void Launch(string dir){
  Process.Start(new ProcessStartInfo(Path.Combine(dir,"GitStore.exe")){WorkingDirectory=dir,UseShellExecute=false});
 }
 static bool OpenCurrent(){
  try{
   string tag=File.ReadAllText(Path.Combine(Versions(),"current.txt")).Trim();
   if(ParseTag(tag)<=ParseTag(Current))return false;
   string dir=Path.Combine(Versions(),tag);
   if(!Files.All(n=>File.Exists(Path.Combine(dir,n)))||ParseTag(FileVersionInfo.GetVersionInfo(Path.Combine(dir,"GitStore.exe")).ProductVersion)!=ParseTag(tag))return false;
   Launch(dir);return true;
  }catch(Exception){return false;}
 }
 static Asset Package(Release r){
  string name="GitStore-"+r.tag_name.TrimStart('v')+"-Windows-x64.zip";
  var a=r.assets.SingleOrDefault(x=>x.name==name);
  if(a==null||a.size<1||a.size>104857600||!Regex.IsMatch(a.digest??"","^sha256:[a-fA-F0-9]{64}$"))throw new InvalidDataException("Missing verified Windows ZIP.");
  return a;
 }
 static WebClient Client(){
  ServicePointManager.SecurityProtocol|=SecurityProtocolType.Tls12;
  var c=new WebClient();c.Headers["User-Agent"]="GitStore-Windows/"+Current;return c;
 }
 static async Task<Release> Latest(){
  using(var c=Client()){
   var body=await c.DownloadStringTaskAsync(new Uri("https://api.github.com/repos/"+Repo+"/releases/latest"));
   var r=new System.Web.Script.Serialization.JavaScriptSerializer().Deserialize<Release>(body);
   if(r.draft||r.prerelease||ParseTag(r.tag_name)<=ParseTag(Current))return null;
   Package(r);return r;
  }
 }
 void Report(string status){
  if(!IsDisposed&&!Disposing)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new{type="self",current=Current,available=offer==null?"":offer.tag_name,status,checking}));
 }
 async Task CheckLatest(){
  if(checking)return;
  checking=true;Report("Checking GitHub…");
  string status;
  try{offer=await Latest();status=offer==null?"Up to date":"Update available";}
  catch(Exception ex){status="Check failed. "+ex.Message;}
  checking=false;Report(status);
 }
 static string Stage(byte[] bytes,Asset asset,string tag,string root){
  ParseTag(tag);
  using(var hash=SHA256.Create()){
   var digest="sha256:"+BitConverter.ToString(hash.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
   if(bytes.Length!=asset.size||!String.Equals(digest,asset.digest,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException("ZIP verification failed.");
  }
  string temp=Path.Combine(root,"pending-"+Guid.NewGuid().ToString("N"));
  Directory.CreateDirectory(temp);
  using(var zip=new ZipArchive(new MemoryStream(bytes),ZipArchiveMode.Read)){
   if(zip.Entries.Count!=Files.Length||zip.Entries.Sum(x=>x.Length)>250*1024*1024)throw new InvalidDataException("Unexpected release contents.");
   foreach(var name in Files){
    var entry=zip.Entries.Single(x=>x.FullName==name);
    if(entry.Length==0)throw new InvalidDataException("Empty file.");
    using(var input=entry.Open())using(var dest=File.Open(Path.Combine(temp,name),FileMode.CreateNew))input.CopyTo(dest);
   }
  }
  if(ParseTag(FileVersionInfo.GetVersionInfo(Path.Combine(temp,"GitStore.exe")).ProductVersion)!=ParseTag(tag))throw new InvalidDataException("Executable version differs from release tag.");
  var dir=Path.Combine(root,tag);
  Directory.Move(temp,dir);
  return dir;
 }
 static void SelectVersion(string root,string tag){
  string file=Path.Combine(root,"current.txt"),tmp=file+Guid.NewGuid().ToString("N");
  File.WriteAllText(tmp,tag);
  if(File.Exists(file))File.Replace(tmp,file,null);else File.Move(tmp,file);
 }
 async Task InstallSelf(){
  if(offer==null||checking||busy)return;
  var r=offer;
  busy=true;changing=true;
  try{
   if(MessageBox.Show(this,"Update GitStore "+Current+" to "+r.tag_name+" from github.com/"+Repo+" and restart?","GitStore",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
   var asset=Package(r);
   byte[] bytes;
   Send("Updating GitStore",true,"Downloading…");
   using(var c=Client()){
    c.DownloadProgressChanged+=(s,e)=>Send("Updating GitStore",true,"Downloading…",Math.Min(100,(int)(100*e.BytesReceived/asset.size)));
    bytes=await c.DownloadDataTaskAsync(new Uri("https://github.com/"+Repo+"/releases/download/"+r.tag_name+"/"+asset.name));
   }
   Send("Updating GitStore",true,"Verifying release…");
   var root=Versions();
   var dir=await Task.Run(()=>Stage(bytes,asset,r.tag_name,root));
   SelectVersion(root,r.tag_name);
   try{Launch(dir);}catch{SelectVersion(root,Current);throw;}
   changing=false;Close();
  }catch(Exception ex){MessageBox.Show(this,ex.Message,"GitStore update failed");}
  finally{changing=false;busy=false;if(!IsDisposed)Send("",false);}
 }
}
