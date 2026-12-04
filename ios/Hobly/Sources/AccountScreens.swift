import SwiftUI

struct ProfileScreen: View {
    @EnvironmentObject private var store: HoblyStore
    let open: (HoblyRoute) -> Void
    @State private var editedName = ""
    @State private var showServer = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                if let user = store.state.user {
                    ZStack(alignment: .bottomLeading) {
                        LinearGradient(colors: [Color(hex: 0xFFD8CC), HoblyStyle.cream], startPoint: .topLeading, endPoint: .bottomTrailing)
                        HStack {
                            Spacer()
                            Image("art").resizable().scaledToFit().frame(width: 95).offset(x: 18, y: 24)
                            Image("crafts").resizable().scaledToFit().frame(width: 74).offset(x: -14, y: 30)
                        }
                        VStack(alignment: .leading, spacing: 9) {
                            HoblyEyebrow(text: "YOUR LITTLE CORNER OF HOBLY")
                            Text("Hello, \(user.name).")
                                .font(HoblyStyle.title(33)).foregroundStyle(HoblyStyle.orange)
                            Text("Good things start with trying.")
                                .font(HoblyStyle.body(14)).foregroundStyle(HoblyStyle.muted)
                        }
                        .frame(maxWidth: 225, alignment: .leading)
                        .padding(20)
                    }
                    .frame(height: 180)
                    .clipShape(RoundedRectangle(cornerRadius: 24))
                    HoblyCard {
                        VStack(alignment: .leading, spacing: 15) {
                            HStack(spacing: 13) {
                                Text(String(user.name.prefix(1)).uppercased())
                                    .font(HoblyStyle.title(25)).foregroundStyle(HoblyStyle.deepOrange)
                                    .frame(width: 54, height: 54)
                                    .background(Color(hex: 0xF5DCCB), in: Circle())
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(user.name).font(HoblyStyle.heading(21))
                                    Text(user.email).font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
                                }
                            }
                            Text("\(user.role.capitalized) · Demo profile")
                                .font(HoblyStyle.medium(11)).foregroundStyle(HoblyStyle.muted)
                                .padding(.horizontal, 10).padding(.vertical, 6)
                                .background(HoblyStyle.cream, in: Capsule())
                            HStack {
                                countCard(store.state.bookings.filter { $0.status == "confirmed" }.count, label: "Upcoming bookings")
                                countCard(user.favorites.count, label: "Saved hobbies")
                            }
                            profileLink("My bookings", icon: "calendar", route: .bookings)
                            profileLink("Saved hobbies", icon: "heart", route: .favorites)
                            profileLink("Find a crew · 18+", icon: "person.2", route: .crews)
                            if user.role == "provider" {
                                profileLink("Provider dashboard", icon: "square.grid.2x2", route: .provider)
                            }
                            if user.role == "admin" {
                                profileLink("Moderation dashboard", icon: "checkmark.shield", route: .admin)
                            }
                            Button {
                                Task {
                                    do { try await store.action("logout"); store.notify("Signed out.") }
                                    catch { store.notify(error.localizedDescription) }
                                }
                            } label: {
                                Label("Sign out", systemImage: "rectangle.portrait.and.arrow.right")
                                    .font(HoblyStyle.bold(14)).foregroundStyle(HoblyStyle.deepOrange)
                            }
                            .padding(.top, 10)
                        }
                    }
                    HoblyCard {
                        VStack(alignment: .leading, spacing: 13) {
                            HoblyEyebrow(text: "THE ESSENTIALS")
                            Text("Your details.").font(HoblyStyle.heading(24))
                            Text("Your name").font(HoblyStyle.bold(13))
                            TextField("Name", text: $editedName)
                                .font(HoblyStyle.body(15))
                                .padding(14)
                                .background(HoblyStyle.cream, in: RoundedRectangle(cornerRadius: 13))
                            Text("Email · \(user.email)")
                                .font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
                            HoblyButton(text: "Save changes", icon: "checkmark") {
                                Task {
                                    do {
                                        try await store.action("profile", input: ["name": editedName])
                                        store.notify("Changes saved.")
                                    } catch { store.notify(error.localizedDescription) }
                                }
                            }
                            .disabled(editedName.count < 2)
                        }
                    }
                    .onAppear { editedName = user.name }
                } else {
                    HoblyPageTitle(eyebrow: "YOUR HOBLY ACCOUNT", title: "A little corner of your own.", subtitle: "Save hobbies, keep track of your first tries and find your people.")
                    ZStack(alignment: .bottomLeading) {
                        HoblyPhoto(name: "auth-pottery", height: 285)
                        LinearGradient(colors: [.clear, HoblyStyle.deepOrange.opacity(0.8)], startPoint: .center, endPoint: .bottom)
                            .clipShape(RoundedRectangle(cornerRadius: 24))
                        Text("Make time to make.")
                            .font(HoblyStyle.title(30)).foregroundStyle(.white).padding(18)
                    }
                    HoblyButton(text: "Sign in") { open(.login) }
                    HoblyButton(text: "Create account", filled: false) { open(.register) }
                }
                Button { showServer = true } label: {
                    Label(store.isConnected ? "Connected to Hobly" : "Connect to Hobly", systemImage: store.isConnected ? "wifi" : "wifi.slash")
                        .font(HoblyStyle.medium(12)).foregroundStyle(HoblyStyle.muted)
                }
                .padding(.bottom, 25)
            }
            .padding(.horizontal, 20).padding(.top, 30)
        }
        .sheet(isPresented: $showServer) { ServerSettingsScreen() }
    }

    private func countCard(_ value: Int, label: String) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Text("\(value)").font(HoblyStyle.title(26)).foregroundStyle(HoblyStyle.orange)
            Text(label).font(HoblyStyle.body(11)).foregroundStyle(HoblyStyle.muted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(13)
        .background(HoblyStyle.cream, in: RoundedRectangle(cornerRadius: 15))
    }

    private func profileLink(_ title: String, icon: String, route: HoblyRoute) -> some View {
        Button { open(route) } label: {
            HStack(spacing: 11) {
                Image(systemName: icon).frame(width: 24).foregroundStyle(HoblyStyle.orange)
                Text(title).font(HoblyStyle.medium(15)).foregroundStyle(HoblyStyle.ink)
                Spacer()
                Image(systemName: "arrow.right").foregroundStyle(HoblyStyle.ink)
            }
            .padding(.vertical, 9)
        }
        .buttonStyle(.plain)
    }
}

struct AuthScreen: View {
    @EnvironmentObject private var store: HoblyStore
    @Environment(\.dismiss) private var dismiss
    @State private var register: Bool
    let open: (HoblyRoute) -> Void
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var birthDate = Calendar.current.date(byAdding: .year, value: -20, to: Date()) ?? Date()

    init(register: Bool, open: @escaping (HoblyRoute) -> Void) {
        _register = State(initialValue: register)
        self.open = open
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 17) {
                HoblyBack(title: "Profile")
                Image("logo-primary").resizable().scaledToFit().frame(width: 132).padding(.top, 10)
                HoblyPageTitle(eyebrow: "YOUR HOBLY ACCOUNT", title: register ? "Create your account." : "Welcome back.", subtitle: register ? "Save the hobbies you enjoy and keep your plans close." : "Sign in to see bookings and saved activities.")
                if register { input("Your name", text: $name) }
                input("Email address", text: $email, keyboard: .emailAddress)
                VStack(alignment: .leading, spacing: 7) {
                    Text("Password").font(HoblyStyle.bold(13))
                    SecureField("At least 8 characters", text: $password)
                        .textContentType(register ? .newPassword : .password)
                        .font(HoblyStyle.body(15)).padding(14)
                        .background(.white, in: RoundedRectangle(cornerRadius: 13))
                        .overlay(RoundedRectangle(cornerRadius: 13).strokeBorder(HoblyStyle.line))
                }
                if register {
                    DatePicker("Date of birth", selection: $birthDate, in: ...Date(), displayedComponents: .date)
                        .font(HoblyStyle.medium(14))
                    Text("Accounts are 16+. Crews are 18+.")
                        .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                }
                HoblyButton(text: register ? "Create account" : "Sign in") {
                    let formatter = DateFormatter()
                    formatter.locale = Locale(identifier: "en_US_POSIX")
                    formatter.dateFormat = "yyyy-MM-dd"
                    var input: [String: Any] = ["email": email, "password": password]
                    if register { input["name"] = name; input["birthDate"] = formatter.string(from: birthDate) }
                    perform(register ? "register" : "login", input: input)
                }
                .disabled(email.isEmpty || password.count < 8 || (register && name.count < 2) || store.isBusy)
                Button(register ? "Already have an account? Sign in" : "New to Hobly? Create an account") {
                    withAnimation(.easeInOut(duration: 0.2)) { register.toggle() }
                }
                .font(HoblyStyle.medium(14)).foregroundStyle(HoblyStyle.deepOrange)
                if !register {
                    VStack(alignment: .leading, spacing: 12) {
                        HoblyEyebrow(text: "EXPLORE THE DEMO")
                        ForEach([("customer", "Alex", "Customer · 18+"), ("under18", "Jamie", "Under 18"), ("provider", "Robin", "Provider"), ("admin", "Morgan", "Administrator")], id: \.0) { item in
                            Button { perform("demoLogin", input: ["id": item.0]) } label: {
                                HStack(spacing: 11) {
                                    Text(String(item.1.prefix(1))).font(HoblyStyle.heading(17))
                                        .frame(width: 39, height: 39).background(Color(hex: 0xF5DCCB), in: Circle())
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(item.1).font(HoblyStyle.bold(14))
                                        Text(item.2).font(HoblyStyle.body(11)).foregroundStyle(HoblyStyle.muted)
                                    }
                                    Spacer()
                                    Image(systemName: "arrow.right")
                                }
                                .foregroundStyle(HoblyStyle.ink)
                            }
                        }
                    }
                    .padding(16)
                    .background(.white, in: RoundedRectangle(cornerRadius: 20))
                }
                Text("Local demo accounts only. No real personal information needed.")
                    .font(HoblyStyle.body(11)).foregroundStyle(HoblyStyle.muted)
                    .padding(.bottom, 22)
            }
            .padding(.horizontal, 20).padding(.top, 18)
        }
        .scrollDismissesKeyboard(.interactively)
    }

    private func input(_ label: String, text: Binding<String>, keyboard: UIKeyboardType = .default) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            Text(label).font(HoblyStyle.bold(13))
            TextField(label, text: text)
                .textInputAutocapitalization(keyboard == .emailAddress ? .never : .words)
                .keyboardType(keyboard)
                .autocorrectionDisabled(keyboard == .emailAddress)
                .font(HoblyStyle.body(15)).padding(14)
                .background(.white, in: RoundedRectangle(cornerRadius: 13))
                .overlay(RoundedRectangle(cornerRadius: 13).strokeBorder(HoblyStyle.line))
        }
    }

    private func perform(_ action: String, input: [String: Any]) {
        Task {
            do { try await store.action(action, input: input); dismiss(); store.notify("Welcome to Hobly.") }
            catch { store.notify(error.localizedDescription) }
        }
    }
}

struct CheckoutScreen: View {
    @EnvironmentObject private var store: HoblyStore
    let open: (HoblyRoute) -> Void
    @State private var bookingID: String?
    @State private var requestKey = UUID().uuidString

    private var total: Int {
        if store.cart.kind == "discovery" { return 3999 }
        if store.cart.kind == "extended" { return 7499 }
        return store.cart.items.reduce(0) { sum, item in
            sum + (store.state.activities.first { $0.id == item.activityId }?.price ?? 0)
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HoblyBack(title: "Your bag")
                if let bookingID {
                    HoblyEmpty(icon: "checkmark.seal.fill", title: "You're booked!", message: "Your demo booking \(bookingID) is ready. Find its First-Try Cards in My bookings.")
                    HoblyButton(text: "View my bookings") { open(.bookings) }
                } else {
                    HoblyPageTitle(eyebrow: "YOUR NEXT FIRST TRY", title: "Your bag.", subtitle: "A little curiosity looks good on you.")
                    if store.cart.isEmpty {
                        HoblyEmpty(icon: "bag", title: "Your bag is empty.", message: "Explore a first try or build your bundle of three.")
                    } else {
                        ForEach(Array(store.cart.items.enumerated()), id: \.offset) { _, item in
                            if let activity = store.state.activities.first(where: { $0.id == item.activityId }),
                               let session = activity.sessions.first(where: { $0.id == item.sessionId }) {
                                HStack(spacing: 12) {
                                    Image(activity.image).resizable().scaledToFill().frame(width: 74, height: 74).clipShape(RoundedRectangle(cornerRadius: 12))
                                    VStack(alignment: .leading, spacing: 5) {
                                        Text(activity.title).font(HoblyStyle.heading(16))
                                        Text(HoblyFormat.date(session.start)).font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                                    }
                                    Spacer()
                                }
                                .padding(11).background(.white, in: RoundedRectangle(cornerRadius: 17))
                            }
                        }
                        HStack {
                            Text("Total").font(HoblyStyle.heading(20))
                            Spacer()
                            Text(HoblyFormat.money(total)).font(HoblyStyle.title(27)).foregroundStyle(HoblyStyle.orange)
                        }
                        .padding(18).background(.white, in: RoundedRectangle(cornerRadius: 17))
                        Text("This is a demo booking. No payment is taken.")
                            .font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
                        if store.state.user == nil {
                            HoblyButton(text: "Sign in to continue") { open(.login) }
                        } else {
                            HoblyButton(text: "Confirm demo booking", icon: "checkmark") {
                                Task {
                                    do {
                                        let cart: [String: Any] = [
                                            "kind": store.cart.kind,
                                            "items": store.cart.items.map { ["activityId": $0.activityId, "sessionId": $0.sessionId] },
                                        ]
                                        let value = try await store.action("book", input: ["cart": cart, "key": requestKey])
                                        bookingID = (value as? [String: Any])?["id"] as? String ?? "confirmed"
                                        store.cart = HoblyCart()
                                        store.saveCart()
                                        UINotificationFeedbackGenerator().notificationOccurred(.success)
                                    } catch { store.notify(error.localizedDescription) }
                                }
                            }
                            .disabled(store.isBusy)
                        }
                        Button("Clear bag") { store.cart = HoblyCart(); store.saveCart() }
                            .font(HoblyStyle.medium(13)).foregroundStyle(HoblyStyle.deepOrange)
                    }
                }
            }
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 30)
        }
    }
}

struct BookingsScreen: View {
    @EnvironmentObject private var store: HoblyStore
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                HoblyBack(title: "Profile")
                HoblyPageTitle(eyebrow: "YOUR PLANS", title: "My bookings.", subtitle: "Your next first tries, all in one place.")
                if store.state.bookings.isEmpty {
                    HoblyEmpty(icon: "calendar", title: "No bookings yet.", message: "Your first try is waiting in Discover.")
                }
                ForEach(store.state.bookings) { booking in
                    HoblyCard {
                        VStack(alignment: .leading, spacing: 12) {
                            HStack {
                                Text(booking.id).font(HoblyStyle.bold(14))
                                Spacer()
                                Text(booking.status.capitalized).font(HoblyStyle.medium(12)).foregroundStyle(HoblyStyle.deepOrange)
                            }
                            ForEach(booking.items, id: \.sessionId) { item in
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(item.title).font(HoblyStyle.heading(17))
                                    Text(HoblyFormat.date(item.start)).font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                                }
                            }
                            Text(HoblyFormat.money(booking.total)).font(HoblyStyle.bold(16)).foregroundStyle(HoblyStyle.orange)
                            if booking.status == "confirmed" {
                                Button("Cancel demo booking") {
                                    Task {
                                        do { try await store.action("cancel", input: ["id": booking.id]); store.notify("Booking cancelled.") }
                                        catch { store.notify(error.localizedDescription) }
                                    }
                                }
                                .font(HoblyStyle.medium(13)).foregroundStyle(HoblyStyle.deepOrange)
                            }
                        }
                    }
                }
            }
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 30)
        }
        .refreshable { await store.refresh() }
    }
}

struct FavoritesScreen: View {
    @EnvironmentObject private var store: HoblyStore
    private var favorites: [HoblyActivity] { store.state.activities.filter { store.state.user?.favorites.contains($0.id) == true } }
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                HoblyBack(title: "Profile")
                HoblyPageTitle(eyebrow: "SAVED ACTIVITIES", title: "Your saved hobbies.", subtitle: "Keep the things that caught your eye close.")
                if favorites.isEmpty { HoblyEmpty(icon: "heart", title: "Nothing saved yet.", message: "Tap the heart on an experience to keep it here.") }
                ForEach(favorites) { HoblyActivityCard(activity: $0) }
            }
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 30)
        }
    }
}

struct ServerSettingsScreen: View {
    @EnvironmentObject private var store: HoblyStore
    @Environment(\.dismiss) private var dismiss
    @State private var address = ""
    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("http://MacBook-Air-Bogdan.local:3000", text: $address)
                        .keyboardType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                } header: {
                    Text("Preview server")
                } footer: {
                    Text("The current Hobly demo runs on your Mac. Keep the server running and the iPhone on the same local network.")
                }
                Button("Save address") { store.setAddress(address); dismiss() }
                    .disabled(URL(string: address)?.host == nil)
            }
            .navigationTitle("Connection")
            .toolbar { Button("Done") { dismiss() } }
        }
        .onAppear { address = store.serverAddress }
        .presentationDetents([.medium])
    }
}

struct AboutScreen: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                HoblyBack(title: "Hobly")
                Image("logo-primary").resizable().scaledToFit().frame(width: 150)
                HoblyPageTitle(eyebrow: "ABOUT HOBLY", title: "More doing. More you.", subtitle: "Hobly helps you try the hobbies you have been meaning to explore.")
                ForEach([("01", "Choose a hobby", "Find a beginner-friendly experience that makes you think ‘why not?’"),
                         ("02", "Make it a first try", "Read your First-Try Card, choose a date, and know what to bring."),
                         ("03", "Show up as yourself", "Come solo or meet an 18+ crew. No experience needed.")], id: \.0) { step in
                    HoblyCard {
                        VStack(alignment: .leading, spacing: 8) {
                            Text(step.0).font(HoblyStyle.title(27)).foregroundStyle(HoblyStyle.orange)
                            Text(step.1).font(HoblyStyle.heading(23))
                            Text(step.2).font(HoblyStyle.body(14)).foregroundStyle(HoblyStyle.muted)
                        }
                    }
                }
                Text("Hobly is a local prototype for discovering activities in Antwerp. Listings, groups and bookings are demonstration data.")
                    .font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
            }
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 30)
        }
    }
}
