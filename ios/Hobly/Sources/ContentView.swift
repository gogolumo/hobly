import SwiftUI

enum HoblyTab: String, CaseIterable, Identifiable {
    case home = "Home", discover = "Discover", bundles = "Bundles", crews = "Crews", profile = "Profile"
    var id: String { rawValue }
    var icon: String {
        switch self {
        case .home: "house"
        case .discover: "safari"
        case .bundles: "cube.box"
        case .crews: "person.2"
        case .profile: "person.crop.circle"
        }
    }
}

enum HoblyRoute: Hashable {
    case activity(String)
    case crew(String)
    case bundleBuilder(String)
    case checkout
    case bookings
    case favorites
    case login
    case register
    case crewCreate
    case crews
    case provider
    case admin
    case about
}

struct ContentView: View {
    @StateObject private var store = HoblyStore()
    @State private var selectedTab: HoblyTab = .home
    @State private var path: [HoblyRoute] = []
    @Environment(\.scenePhase) private var scenePhase

    init() {
        #if DEBUG
        if let argument = ProcessInfo.processInfo.arguments.first(where: { $0.hasPrefix("--hobly-tab=") }),
           let tab = HoblyTab.allCases.first(where: { $0.rawValue.lowercased() == argument.replacingOccurrences(of: "--hobly-tab=", with: "").lowercased() }) {
            _selectedTab = State(initialValue: tab)
        }
        #endif
    }

    var body: some View {
        NavigationStack(path: $path) {
            ZStack {
                HoblyStyle.cream.ignoresSafeArea()
                selectedScreen
            }
            .toolbar(.hidden, for: .navigationBar)
            .navigationDestination(for: HoblyRoute.self) { route in
                ZStack {
                    HoblyStyle.cream.ignoresSafeArea()
                    destination(route)
                }
                .toolbar(.hidden, for: .navigationBar)
            }
        }
        .environmentObject(store)
        .safeAreaInset(edge: .bottom, spacing: 0) { tabBar }
        .overlay(alignment: .top) {
            if let toast = store.toast {
                Text(toast)
                    .font(HoblyStyle.medium(13))
                    .foregroundStyle(HoblyStyle.ink)
                    .padding(.horizontal, 18)
                    .padding(.vertical, 11)
                    .background(HoblyStyle.cream, in: Capsule())
                    .overlay(Capsule().strokeBorder(HoblyStyle.line))
                    .shadow(color: .black.opacity(0.12), radius: 12, y: 5)
                    .padding(.top, 8)
                    .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .tint(HoblyStyle.deepOrange)
        .preferredColorScheme(.light)
        .task { await store.refresh() }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { Task { await store.refresh() } }
        }
    }

    @ViewBuilder private var selectedScreen: some View {
        switch selectedTab {
        case .home: HomeScreen(selectTab: selectTab, open: open)
        case .discover: DiscoverScreen()
        case .bundles: BundlesScreen()
        case .crews: CrewsScreen()
        case .profile: ProfileScreen(open: open)
        }
    }

    @ViewBuilder private func destination(_ route: HoblyRoute) -> some View {
        switch route {
        case .activity(let id): ActivityScreen(id: id, open: open)
        case .crew(let id): CrewDetailScreen(id: id, open: open)
        case .bundleBuilder(let kind): BundleBuilderScreen(kind: kind, open: open)
        case .checkout: CheckoutScreen(open: open)
        case .bookings: BookingsScreen()
        case .favorites: FavoritesScreen()
        case .login: AuthScreen(register: false, open: open)
        case .register: AuthScreen(register: true, open: open)
        case .crewCreate: CrewCreateScreen(open: open)
        case .crews: CrewsScreen()
        case .provider: ProviderDashboardScreen()
        case .admin: AdminDashboardScreen()
        case .about: AboutScreen()
        }
    }

    private func selectTab(_ tab: HoblyTab) {
        withAnimation(.easeInOut(duration: 0.22)) {
            path.removeAll()
            selectedTab = tab
        }
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
    }

    private func open(_ route: HoblyRoute) {
        path.append(route)
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
    }

    private var tabBar: some View {
        HStack(spacing: 0) {
            ForEach(HoblyTab.allCases) { tab in
                Button { selectTab(tab) } label: {
                    VStack(spacing: 5) {
                        Image(systemName: tab.icon)
                            .font(.system(size: 21, weight: .regular))
                            .symbolVariant(selectedTab == tab ? .fill : .none)
                            .frame(height: 25)
                        Text(tab.rawValue)
                            .font(HoblyStyle.medium(10))
                    }
                    .foregroundStyle(selectedTab == tab ? HoblyStyle.deepOrange : HoblyStyle.muted)
                    .frame(maxWidth: .infinity)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityIdentifier("tab-\(tab.rawValue.lowercased())")
                .accessibilityAddTraits(selectedTab == tab ? .isSelected : [])
            }
        }
        .padding(.top, 12)
        .padding(.bottom, 5)
        .background(HoblyStyle.cream)
        .overlay(alignment: .top) { Rectangle().fill(HoblyStyle.line).frame(height: 1) }
    }
}
