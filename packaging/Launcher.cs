using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Windows.Forms;
[assembly:System.Reflection.AssemblyVersion("1.0.2.0")]
[assembly:System.Reflection.AssemblyInformationalVersion("1.00.02")]
class Launcher {
 [STAThread] static void Main(){
  try{
   string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GitStore","Desktop");
   Directory.CreateDirectory(root);
   string dir=Path.Combine(root,"1.00.02-"+typeof(Launcher).Module.ModuleVersionId);
   if(!Directory.Exists(dir)){
    string stage=Directory.CreateDirectory(Path.Combine(root,Guid.NewGuid().ToString("N"))).FullName;
    using(var stream=typeof(Launcher).Assembly.GetManifestResourceStream("payload.zip"))
    using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
     foreach(var entry in zip.Entries){
      if(entry.FullName!=entry.Name)throw new InvalidDataException();
      using(var src=entry.Open())using(var dest=File.Create(Path.Combine(stage,entry.Name)))src.CopyTo(dest);
     }
    }
    Directory.Move(stage,dir);
   }
   Process.Start(new ProcessStartInfo(Path.Combine(dir,"GitStore.exe")){WorkingDirectory=dir,UseShellExecute=false});
  }catch(Exception e){MessageBox.Show(e.Message,"GitStore startup");}
 }
}
