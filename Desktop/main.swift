import AppKit
import WebKit
import UniformTypeIdentifiers

final class DesktopApp: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("题库通",isDirectory:true)
    private lazy var store = folder.appendingPathComponent("library.json")
    // Carry forward v1.3.0 progress once. Leave the original file untouched.
    private func migrateLibrary() throws {
        let files = FileManager.default
        guard !files.fileExists(atPath:store.path) else { return }
        let previous = folder.deletingLastPathComponent()
            .appendingPathComponent("习概通开源版/library.json")
        guard files.fileExists(atPath:previous.path) else { return }
        try files.createDirectory(at:folder,withIntermediateDirectories:true)
        try files.copyItem(at:previous,to:store)
    }
    private var window: NSWindow!
    private var web: WKWebView!
    private var latest = ""
    private var awake: NSObjectProtocol?
    private var booted = false
    private var quitting = false
    private var errorVisible = false

    func applicationDidFinishLaunching(_ notification:Notification) {
        buildMenu()
        let config = WKWebViewConfiguration()
        config.userContentController.add(self,name:"study")
        web = WKWebView(frame:.zero,configuration:config)
        web.navigationDelegate = self
        web.allowsBackForwardNavigationGestures = false
        let height = min(835, (NSScreen.main?.visibleFrame.height ?? 860) - 85)
        window = NSWindow(contentRect:NSRect(x:0,y:0,width:720,height:height), styleMask:[.titled,.closable,.miniaturizable,.resizable], backing:.buffered, defer:false)
        window.contentMinSize = NSSize(width:390,height:485)
        window.title = "题库通"
        window.isReleasedWhenClosed = false
        window.tabbingMode = .disallowed
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("StudyWindow")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        start()
    }
    private func start(){
        booted=false
        let url=Bundle.main.url(forResource:"index",withExtension:"html",subdirectory:"site")!
        web.loadFileURL(url,allowingReadAccessTo:url.deletingLastPathComponent())
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        guard booted,!quitting else{return .terminateNow}
        quitting=true
        web.evaluateJavaScript("window.checkpoint()"){_,_ in
            DispatchQueue.main.async {sender.reply(toApplicationShouldTerminate:true)}
        }
        return .terminateLater
    }
    private func buildMenu(){
        let bar = NSMenu()
        func menu(_ name:String)->NSMenu{
            let item = NSMenuItem()
            let menu = NSMenu(title:name)
            bar.addItem(item)
            item.submenu=menu
            return menu
        }
        let app=menu("题库通")
        app.addItem(withTitle:"关于题库通",action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        app.addItem(.separator())
        app.addItem(withTitle:"隐藏题库通",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(withTitle:"退出题库通",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let file=menu("文件")
        file.addItem(withTitle:"导入题库…",action:#selector(openImport),keyEquivalent:"o").target=self
        file.addItem(withTitle:"关闭窗口",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        let edit=menu("编辑")
        for (name,sel,key) in [("撤销","undo:","z"),("重做","redo:","Z"),("剪切","cut:","x"),("复制","copy:","c"),("粘贴","paste:","v"),("全选","selectAll:","a")] {
            edit.addItem(withTitle:name,action:Selector(sel),keyEquivalent:key)
        }
        let windows=menu("窗口")
        windows.addItem(withTitle:"最小化",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        windows.addItem(withTitle:"缩放",action:#selector(NSWindow.performZoom(_:)),keyEquivalent:"")
        NSApp.windowsMenu=windows
        NSApp.mainMenu=bar
    }
    @objc private func openImport() {if booted {deliver("showImport","")}}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow:.cancel)
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView) {start()}
    private func deliver(_ method:String,_ text:String) {
        web.callAsyncJavaScript("window[method](text)",arguments:["method":method,"text":text],in:nil,in:.page){[weak self] result in
            if case .failure(let error)=result {self?.failure(error)}
        }
    }
    private func failure(_ error:Error){
        guard !errorVisible else{return}
        errorVisible=true
        let alert=NSAlert(error:error)
        alert.messageText="题库或学习记录读写失败"
        alert.informativeText=error.localizedDescription
        alert.beginSheetModal(for:window){[weak self] _ in self?.errorVisible=false}
    }
    private func readFile(bank:Bool){
        let panel=NSOpenPanel()
        panel.allowedContentTypes=bank ? ["csv","tsv","json","txt","md"].compactMap { UTType(filenameExtension:$0) } : [.json]
        panel.allowsMultipleSelection=false
        panel.beginSheetModal(for:window){ response in
            guard response == .OK,let url=panel.url else{return}
            do{
                let limit=bank ? 12_000_000 : 25_000_000
                guard (try url.resourceValues(forKeys:[.fileSizeKey]).fileSize ?? 0)<=limit else {throw CocoaError(.fileReadTooLarge)}
                let text=try String(contentsOf:url,encoding:.utf8)
                if bank {
                    self.web.callAsyncJavaScript("window.loadBankFile(name,text)",arguments:["name":url.lastPathComponent,"text":text],in:nil,in:.page){ result in
                        if case .failure(let error)=result {self.failure(error)}
                    }
                } else {self.deliver("reviewBackup",text)}
            }catch{self.failure(error)}
        }
    }
    private func export(_ text:String){
        let panel=NSSavePanel()
        panel.allowedContentTypes=[.json]
        panel.nameFieldStringValue="题库通-\(Int(Date().timeIntervalSince1970)).json"
        panel.beginSheetModal(for:window){ response in
            guard response == .OK,let url=panel.url else{return}
            do{try Data(text.utf8).write(to:url,options:.atomic)}catch{self.failure(error)}
        }
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage) {
        guard message.frameInfo.isMainFrame,message.frameInfo.request.url?.isFileURL == true,
              let body=message.body as? [String:Any],let op=body["op"] as? String else{return}
        let text=body["value"] as? String ?? ""
        do{
            switch op {
            case "load":
                try migrateLibrary()
                latest=FileManager.default.fileExists(atPath:store.path) ? try String(contentsOf:store,encoding:.utf8) : ""
                deliver("boot",latest)
            case "ready":
                booted=true
            case "save":
                guard text != latest else {return}
                try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
                try Data(text.utf8).write(to:store,options:.atomic)
                latest=text
            case "importBank":readFile(bank:true)
            case "theme":
                NSApp.appearance=text=="dark" ? NSAppearance(named:.darkAqua) : (text=="light" ? NSAppearance(named:.aqua) : nil)
            case "awake":
                if text=="yes" && awake==nil {awake=ProcessInfo.processInfo.beginActivity(options:[.idleDisplaySleepDisabled],reason:"题库通练习")}
                if text != "yes",let token=awake {ProcessInfo.processInfo.endActivity(token);awake=nil}
            case "haptic": NSHapticFeedbackManager.defaultPerformer.perform(.generic,performanceTime:.now)
            case "restore":readFile(bank:false)
            case "export":export(text)
            default:break
            }
        }catch{failure(error)}
    }
}
let application=NSApplication.shared
let delegate=DesktopApp()
application.delegate=delegate
application.setActivationPolicy(.regular)
application.run()
