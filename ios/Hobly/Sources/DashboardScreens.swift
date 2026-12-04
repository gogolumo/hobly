import SwiftUI

struct ProviderDashboardScreen: View {
    @EnvironmentObject private var store: HoblyStore
    @State private var selectedPlan = "free"
    @State private var editing: HoblyActivity?
    @State private var showingNew = false

    private var ownActivities: [HoblyActivity] {
        guard let id = store.state.user?.id else { return [] }
        return store.state.activities.filter { $0.providerId == id }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HoblyBack(title: "Profile")
                HoblyPageTitle(eyebrow: "PROVIDER SPACE · DEMO", title: "Your studio, your way.", subtitle: "Manage your sessions and the activities people can discover.")
                if store.state.user?.role != "provider" {
                    HoblyEmpty(icon: "lock", title: "Provider access required", message: "Sign in with a provider profile.")
                } else {
                    HoblyCard {
                        VStack(alignment: .leading, spacing: 11) {
                            Text("Your plan").font(HoblyStyle.heading(22))
                            Picker("Provider plan", selection: $selectedPlan) {
                                Text("Free").tag("free")
                                Text("Introductory · €14.99").tag("introductory")
                                Text("Standard · €39.99").tag("standard")
                            }
                            .pickerStyle(.menu)
                            HoblyButton(text: "Save plan", icon: "checkmark") {
                                Task {
                                    do { try await store.action("providerPlan", input: ["plan": selectedPlan]); store.notify("Plan updated.") }
                                    catch { store.notify(error.localizedDescription) }
                                }
                            }
                        }
                    }
                    HStack {
                        Text("Your activities").font(HoblyStyle.heading(23))
                        Spacer()
                        Button { showingNew = true } label: { Label("Add", systemImage: "plus") }
                            .font(HoblyStyle.bold(14)).foregroundStyle(HoblyStyle.deepOrange)
                    }
                    if ownActivities.isEmpty {
                        HoblyEmpty(icon: "sparkles", title: "No activities yet", message: "Add a first try and choose a future date.")
                    }
                    ForEach(ownActivities) { activity in
                        Button { editing = activity } label: {
                            HoblyCard {
                                HStack(spacing: 12) {
                                    Image(activity.image).resizable().scaledToFill().frame(width: 68, height: 68).clipShape(RoundedRectangle(cornerRadius: 12))
                                    VStack(alignment: .leading, spacing: 5) {
                                        Text(activity.title).font(HoblyStyle.heading(17)).foregroundStyle(HoblyStyle.ink)
                                        Text("\(HoblyFormat.money(activity.price)) · \(activity.status.capitalized)")
                                            .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                                    }
                                    Spacer(minLength: 0)
                                    Image(systemName: "chevron.right").foregroundStyle(HoblyStyle.muted)
                                }
                            }
                        }
                        .buttonStyle(.plain)
                    }
                    Text("New activities need moderator approval before they appear publicly.")
                        .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                }
            }
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 30)
        }
        .onAppear { selectedPlan = store.state.user?.plan ?? "free" }
        .sheet(item: $editing) { ProviderActivityForm(activity: $0) }
        .sheet(isPresented: $showingNew) { ProviderActivityForm(activity: nil) }
    }
}

struct ProviderActivityForm: View {
    @EnvironmentObject private var store: HoblyStore
    @Environment(\.dismiss) private var dismiss
    let activity: HoblyActivity?
    @State private var title: String
    @State private var description: String
    @State private var price: Int
    @State private var capacity: Int
    @State private var date: Date
    @State private var language: String
    @State private var minAge: Int
    @State private var duration: Int

    init(activity: HoblyActivity?) {
        self.activity = activity
        _title = State(initialValue: activity?.title ?? "")
        _description = State(initialValue: activity?.description ?? "")
        _price = State(initialValue: activity?.price ?? 1500)
        _capacity = State(initialValue: activity?.sessions.first?.capacity ?? 8)
        let formatter = ISO8601DateFormatter()
        _date = State(initialValue: activity?.sessions.first.flatMap { formatter.date(from: $0.start) } ?? Date().addingTimeInterval(7 * 86400))
        _language = State(initialValue: activity?.language ?? "English")
        _minAge = State(initialValue: activity?.minAge ?? 16)
        _duration = State(initialValue: activity?.duration ?? 90)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Activity") {
                    TextField("Title", text: $title)
                    TextField("What to expect", text: $description, axis: .vertical).lineLimit(4...8)
                    Picker("Language", selection: $language) { Text("English").tag("English"); Text("Dutch").tag("Dutch") }
                }
                Section("Session") {
                    DatePicker("Date and time", selection: $date, displayedComponents: [.date, .hourAndMinute])
                    Stepper("Price · \(HoblyFormat.money(price))", value: $price, in: 800...2000, step: 100)
                    Stepper("Capacity · \(capacity)", value: $capacity, in: 1...30)
                    Stepper("Minimum age · \(minAge)+", value: $minAge, in: 16...99)
                    Stepper("Duration · \(duration) min", value: $duration, in: 30...240, step: 15)
                }
                Section {
                    Button("Save activity") { save() }
                        .disabled(title.count < 5 || description.count < 20 || store.isBusy)
                }
            }
            .navigationTitle(activity == nil ? "New activity" : "Edit activity")
            .toolbar { Button("Done") { dismiss() } }
        }
    }

    private func save() {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(identifier: "Europe/Brussels")
        formatter.dateFormat = "yyyy-MM-dd'T'HH:mm"
        Task {
            do {
                try await store.action("providerActivity", input: [
                    "id": activity?.id ?? "", "title": title, "description": description,
                    "date": formatter.string(from: date), "price": price, "capacity": capacity,
                    "language": language, "minAge": minAge, "duration": duration,
                ])
                dismiss()
                store.notify("Activity saved.")
            } catch { store.notify(error.localizedDescription) }
        }
    }
}

struct AdminDashboardScreen: View {
    @EnvironmentObject private var store: HoblyStore
    @State private var section = "Activities"
    private let sections = ["Activities", "Crews", "Users", "Providers", "Reports", "Bookings"]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HoblyBack(title: "Profile")
                HoblyPageTitle(eyebrow: "HOBLY MODERATION · DEMO", title: "Keep good things good.", subtitle: "Review listings, community activity and reports.")
                if store.state.user?.role != "admin" {
                    HoblyEmpty(icon: "lock", title: "Admin access required", message: "Sign in with a moderator profile.")
                } else {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(sections, id: \.self) { item in
                                Button { section = item } label: {
                                    Text(item).font(HoblyStyle.medium(13))
                                        .foregroundStyle(section == item ? HoblyStyle.cream : HoblyStyle.ink)
                                        .padding(.horizontal, 14).frame(height: 37)
                                        .background(section == item ? HoblyStyle.deepOrange : .white, in: Capsule())
                                }.buttonStyle(.plain)
                            }
                        }.padding(.horizontal, 20)
                    }.padding(.horizontal, -20)
                    rows
                }
            }
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 30)
        }
        .refreshable { await store.refresh() }
    }

    @ViewBuilder private var rows: some View {
        switch section {
        case "Activities":
            ForEach(store.state.activities) { activity in
                actionRow(activity.title, detail: "\(activity.category) · \(activity.status)", action: "adminActivity", id: activity.id, label: activity.status == "published" ? "Hide" : "Publish")
            }
        case "Crews":
            ForEach(store.state.crews) { crew in
                actionRow(crew.title, detail: "\(crew.district) · \(crew.status)", action: "adminCrew", id: crew.id, label: crew.status == "active" ? "Hide" : "Restore")
            }
        case "Users":
            ForEach(store.state.profiles) { profile in
                actionRow(profile.name, detail: "\(profile.role) · \(profile.status)", action: "adminUser", id: profile.id, label: profile.status == "active" ? "Suspend" : "Restore")
            }
        case "Providers":
            ForEach(store.state.providers) { provider in
                actionRow(provider.name, detail: provider.verified ? "Verified" : "Unverified", action: "adminProvider", id: provider.id, label: provider.verified ? "Unverify" : "Verify")
            }
        case "Reports":
            if store.state.reports.isEmpty { HoblyEmpty(icon: "checkmark.shield", title: "No reports", message: "Community reports will appear here.") }
            ForEach(store.state.reports) { report in
                actionRow(report.reason, detail: report.status, action: "adminReport", id: report.id, label: "Resolve")
            }
        default:
            if store.state.bookings.isEmpty { HoblyEmpty(icon: "calendar", title: "No bookings", message: "Confirmed demo bookings will appear here.") }
            ForEach(store.state.bookings) { booking in
                actionRow(booking.id, detail: "\(HoblyFormat.money(booking.total)) · \(booking.status)", action: "adminComplete", id: booking.id, label: "Complete")
            }
        }
    }

    private func actionRow(_ title: String, detail: String, action: String, id: String, label: String) -> some View {
        HoblyCard {
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 5) {
                    Text(title).font(HoblyStyle.heading(16)).foregroundStyle(HoblyStyle.ink).lineLimit(2)
                    Text(detail).font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                }
                Spacer(minLength: 5)
                Button(label) {
                    Task {
                        do { try await store.action(action, input: ["id": id]); store.notify("Updated.") }
                        catch { store.notify(error.localizedDescription) }
                    }
                }
                .font(HoblyStyle.bold(12))
                .foregroundStyle(HoblyStyle.deepOrange)
                .disabled(store.isBusy)
            }
        }
    }
}
