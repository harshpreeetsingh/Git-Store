import AppKit
import WebKit

final class Catalog: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
    private let packages: [String:String] = {
        guard let url = Bundle.main.url(forResource:"mac", withExtension:"json"),
              let data = try? Data(contentsOf:url),
              let map = try? JSONDecoder().decode([String:String].self,from:data) else { return [:] }
        return map
    }()
    private var installing = false
    private func prompt(_ title:String,_ text:String,confirm:Bool=false)->Bool {
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = text
        alert.addButton(withTitle:confirm ? "Cancel":"OK")
        if confirm { alert.addButton(withTitle:"Install") }
        return alert.runModal() == .alertSecondButtonReturn
    }
    private func install(_ id:String) {
        guard let source = packages.first(where:{$0.value==id})?.key,
              id.range(of:"^[a-z0-9][a-z0-9.+_-]+$",options:.regularExpression) != nil else { return }
        guard !installing else { _ = prompt("Installation in progress","Please wait for the current app.");return }
        guard let brew = ["/opt/homebrew/bin/brew","/usr/local/bin/brew"].first(where:{FileManager.default.isExecutableFile(atPath:$0)}) else {
            _ = prompt("Homebrew is required","Install Homebrew from https://brew.sh and try again.")
            return
        }
        guard prompt("Install "+id+" with Homebrew?","Project: "+source+"\nPackage: homebrew/cask/"+id+"\n\nHomebrew will fetch and check the cask. Some installers require administrator access.",confirm:true) else { return }
        let job = Process()
        job.executableURL = URL(fileURLWithPath:brew)
        job.arguments = ["install","--cask","homebrew/cask/"+id]
        var env = ProcessInfo.processInfo.environment
        env["PATH"] = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
        env["HOMEBREW_NO_ANALYTICS"] = "1"
        job.environment = env
        job.standardInput = FileHandle.nullDevice
        let output = Pipe()
        job.standardOutput = output
        job.standardError = output
        do { try job.run() } catch { _ = prompt("Could not start Homebrew",error.localizedDescription);return }
        installing = true
        window.title = "Installing "+id+"…"
        DispatchQueue.global().async {
            let data = output.fileHandleForReading.readDataToEndOfFile()
            job.waitUntilExit()
            let ok = job.terminationStatus==0
            let report = String(decoding:data.suffix(800),as:UTF8.self)
            DispatchQueue.main.async {
                self.installing = false
                self.window.title = "GitStore"
                _ = self.prompt(ok ? "Homebrew finished" : "Installation failed",ok ? id+" is installed." : report+"\nTry in Terminal: brew install --cask "+id)
            }
        }
    }
    private var window: NSWindow!
    private let home = Bundle.main.url(forResource: "index", withExtension: "html")!
    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let item = menu.addItem(withTitle:"GitStore", action:nil, keyEquivalent:"")
        let appMenu = NSMenu()
        appMenu.addItem(withTitle:"Quit GitStore",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        item.submenu = appMenu
        let edit = menu.addItem(withTitle:"Edit", action:nil,keyEquivalent:"")
        let commands = NSMenu(title:"Edit")
        for (title,key) in [("Cut","x"),("Copy","c"),("Paste","v"),("Select All","a")] {
            commands.addItem(withTitle:title,action:NSSelectorFromString(title=="Select All" ? "selectAll:" : title.lowercased()+":"),keyEquivalent:key)
        }
        edit.submenu = commands
        NSApp.mainMenu = menu
        window = NSWindow(contentRect:NSRect(x:0,y:0,width:1160,height:780),styleMask:[.titled,.closable,.resizable,.miniaturizable],backing:.buffered,defer:false)
        window.title = "GitStore"
        window.isReleasedWhenClosed = false
        let config = WKWebViewConfiguration()
        config.applicationNameForUserAgent = "GitStoreMac/1"
        let web = WKWebView(frame:.zero,configuration:config)
        web.navigationDelegate = self
        web.uiDelegate = self
        window.contentView = web
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        web.loadFileURL(home,allowingReadAccessTo:home)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
        guard let url = action.request.url else {decisionHandler(.cancel);return}
        if url.scheme=="gitstore-install" {
            decisionHandler(.cancel)
            guard action.sourceFrame.isMainFrame,action.sourceFrame.request.url?.path==home.path,
                  webView.url?.path==home.path,url.host=="package" else {return}
            DispatchQueue.main.async {self.install(url.lastPathComponent)}
            return
        }
        if url.isFileURL && url.path == home.path {decisionHandler(.allow);return}
        if url.scheme=="https",let host=url.host,["github.com","apps.apple.com","formulae.brew.sh","f-droid.org","flathub.org"].contains(host) {
            NSWorkspace.shared.open(url)
        }
        decisionHandler(.cancel)
    }
}
let app = NSApplication.shared
let delegate = Catalog()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
