const fs=require('fs')
let s=fs.readFileSync('Windows.cs','utf8')
s=s.replace(/\[STAThread\] static void Main.*\n/,`[STAThread] static void Main(){
 var a=new GitStore();
 a.Test();
}
static Task CheckLatest(){return Task.FromResult(0);} static Task InstallSelf(){return Task.FromResult(0);}
bool yes=true,fail=false;
List<string> calls=new List<string>();string last="";
void Assert(bool ok){if(!ok)throw new Exception(last+" "+String.Join(",",calls));}
void Test(){
 Check("scan").Wait();Assert(state.Count==2);
 Check("install NotAllowed.Test").Wait();Assert(calls.Count==0);
 Check("install Microsoft.PowerToys --force").Wait();Assert(calls.Count==0);
 yes=false;Check("install Microsoft.PowerToys").Wait();Assert(calls.Count==0&&last.Contains("Cancelled"));
 yes=true;Check("install Microsoft.PowerToys").Wait();Assert(calls.Single()=="install --no-upgrade --id Microsoft.PowerToys --exact");calls.Clear();
 Check("update 7zip.7zip").Wait();Assert(calls.Single()=="upgrade --id 7zip.7zip --exact");calls.Clear();
 Check("update-all").Wait();Assert(calls.Count==2&&calls.All(c=>c.StartsWith("upgrade --id ")));calls.Clear();
 Check("uninstall Microsoft.PowerToys").Wait();Assert(calls.Count==0);
 yes=false;Check("uninstall 7zip.7zip").Wait();Assert(calls.Count==0);
 yes=true;Check("uninstall 7zip.7zip").Wait();Assert(calls.Single()=="uninstall --id 7zip.7zip --exact");calls.Clear();
 fail=true;Check("update-all").Wait();Assert(calls.Count==1&&last.Contains("Test error")&&!busy);
 Console.WriteLine("Passed package selection, rejection, cancellation, install, upgrade, batch and failure tests.");
}
`).replace(/ Shown\+=async delegate[\s\S]*? async Task Scan\(\)/,` }
 bool changing;
 string operation="";void Send(string text,bool working,string stage="",int? percent=null){last=text;}
 Task<string> Run(string args){
 if(args=="list")return Task.FromResult("Name Id Version Available\\n------------------\\n7-Zip 7zip.7zip 24 25\\nOBS OBSProject.OBSStudio 31 32\\nOther NotAllowed.Test 1 2");
 calls.Add(args);if(fail)throw new Exception("Test error");
 return Task.FromResult("OK");
 }
 async Task Scan()`).replace(/ async void ReceiveCommand[\s\S]*? if\(String.IsNullOrEmpty\(request\)/,' async Task Check(string request){\n if(String.IsNullOrEmpty(request)').replace(/if\(MessageBox.Show\(this,\(install\?.*?!=DialogResult.Yes\)/,'if(!yes)')
if(s.includes('Process.Start')||s.includes('MessageBox.Show(this,(install'))throw Error('Real process code present')
fs.writeFileSync('backend-test.cs',s)
