import SwiftUI
import WebKit

private enum HoblyStyle {
    static let cream = Color(red: 1, green: 247 / 255, blue: 233 / 255)
    static let orange = Color(red: 1, green: 90 / 255, blue: 0)
    static let ink = Color(red: 20 / 255, green: 20 / 255, blue: 20 / 255)
}

private enum ServerAddress {
    static let initial = "http://MacBook-Air-Bogdan.local:3000"

    static func parse(_ raw: String) -> URL? {
        let value = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let components = URLComponents(string: value),
              let scheme = components.scheme?.lowercased(),
              scheme == "http" || scheme == "https",
              let host = components.host, !host.isEmpty,
              components.user == nil, components.password == nil,
              components.query == nil, components.fragment == nil,
              let url = components.url else { return nil }
        return url
    }
}

final class BrowserModel: ObservableObject {
    @Published var isLoading = true
    @Published var failed = false
    weak var webView: WKWebView?
    var serverURL: URL?

    func retry() {
        guard let serverURL else { return }
        failed = false
        isLoading = true
        webView?.load(URLRequest(url: serverURL))
    }
}

struct ContentView: View {
    @AppStorage("hoblyServerAddress") private var serverAddress = ServerAddress.initial
    @StateObject private var browser = BrowserModel()
    @State private var showingSettings = false
    @State private var draftAddress = ""

    var body: some View {
        ZStack {
            HoblyStyle.cream.ignoresSafeArea()
            if let url = ServerAddress.parse(serverAddress) {
                HoblyWebView(url: url, model: browser)
                    .background(HoblyStyle.cream)
            } else {
                connectionPanel(message: "Set the address of the Hobly preview on your Mac.")
            }
            if browser.failed && ServerAddress.parse(serverAddress) != nil {
                connectionPanel(message: "Make sure your Mac is running Hobly and your iPhone can reach it on the same network.")
            } else if browser.isLoading && ServerAddress.parse(serverAddress) != nil {
                loadingPanel
            }
        }
        .sheet(isPresented: $showingSettings) {
            NavigationStack {
                Form {
                    Section {
                        TextField("http://MacBook-Air-Bogdan.local:3000", text: $draftAddress)
                            .keyboardType(.URL)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                    } header: {
                        Text("Preview address")
                    } footer: {
                        Text("Run Hobly on your Mac with npm start. Your iPhone needs access to the same network. You can use a new HTTPS address here when the site has a hosted backend.")
                    }
                }
                .navigationTitle("Connect to Hobly")
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Cancel") { showingSettings = false }
                    }
                    ToolbarItem(placement: .confirmationAction) {
                        Button("Save") {
                            guard let url = ServerAddress.parse(draftAddress) else { return }
                            serverAddress = url.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
                            browser.failed = false
                            browser.isLoading = true
                            showingSettings = false
                        }
                        .disabled(ServerAddress.parse(draftAddress) == nil)
                    }
                }
            }
            .tint(HoblyStyle.orange)
        }
    }

    private var loadingPanel: some View {
        VStack(spacing: 17) {
            Image("LaunchIcon")
                .resizable()
                .scaledToFit()
                .frame(width: 92, height: 92)
                .clipShape(RoundedRectangle(cornerRadius: 22))
            ProgressView()
                .tint(HoblyStyle.orange)
            Text("Opening Hobly…")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(HoblyStyle.ink)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(HoblyStyle.cream)
    }

    private func connectionPanel(message: String) -> some View {
        VStack(spacing: 16) {
            Image("LaunchIcon")
                .resizable()
                .scaledToFit()
                .frame(width: 100, height: 100)
                .clipShape(RoundedRectangle(cornerRadius: 24))
            Text("Let's get Hobly going.")
                .font(.system(size: 31, weight: .bold, design: .rounded))
                .foregroundStyle(HoblyStyle.ink)
            Text(message)
                .font(.system(size: 15))
                .foregroundStyle(HoblyStyle.ink.opacity(0.7))
                .multilineTextAlignment(.center)
                .frame(maxWidth: 310)
            Button(action: browser.retry) {
                Label("Try again", systemImage: "arrow.clockwise")
                    .font(.system(size: 16, weight: .bold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 16)
            }
            .buttonStyle(.plain)
            .foregroundStyle(HoblyStyle.cream)
            .background(HoblyStyle.orange, in: Capsule())
            .frame(maxWidth: 290)
            Button("Change server address") {
                draftAddress = serverAddress
                showingSettings = true
            }
            .font(.system(size: 14, weight: .semibold))
            .foregroundStyle(HoblyStyle.orange)
        }
        .padding(28)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(HoblyStyle.cream)
    }
}

private struct HoblyWebView: UIViewRepresentable {
    let url: URL
    @ObservedObject var model: BrowserModel

    func makeCoordinator() -> Coordinator { Coordinator(model: model, serverURL: url) }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 1, green: 247 / 255, blue: 233 / 255, alpha: 1)
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        #if DEBUG
        webView.isInspectable = true
        #endif
        model.webView = webView
        model.serverURL = url
        webView.load(URLRequest(url: url))
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        guard context.coordinator.serverURL != url else { return }
        context.coordinator.serverURL = url
        model.serverURL = url
        model.failed = false
        model.isLoading = true
        webView.load(URLRequest(url: url))
    }

    final class Coordinator: NSObject, WKNavigationDelegate {
        let model: BrowserModel
        var serverURL: URL

        init(model: BrowserModel, serverURL: URL) {
            self.model = model
            self.serverURL = serverURL
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            model.failed = false
            model.isLoading = true
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            model.failed = false
            model.isLoading = false
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            markFailure(error)
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            markFailure(error)
        }

        private func markFailure(_ error: Error) {
            if (error as NSError).code == NSURLErrorCancelled { return }
            model.failed = true
            model.isLoading = false
        }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if navigationAction.navigationType == .linkActivated,
               let destination = navigationAction.request.url,
               destination.host != serverURL.host {
                UIApplication.shared.open(destination)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }
    }
}
