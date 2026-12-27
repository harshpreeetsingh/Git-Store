import AppKit
import WebKit

final class Catalog: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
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
        let web = WKWebView()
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
        if url.isFileURL && url.path == home.path {decisionHandler(.allow);return}
        if url.scheme=="https",let host=url.host,["github.com","apps.apple.com","formulae.brew.sh","f-droid.org"].contains(host) {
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
