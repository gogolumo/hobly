import SwiftUI

struct ActivityScreen: View {
    @EnvironmentObject private var store: HoblyStore
    let id: String
    let open: (HoblyRoute) -> Void
    @State private var selectedSession = ""

    private var activity: HoblyActivity? { store.state.activities.first { $0.id == id } }

    var body: some View {
        ScrollView {
            if let activity {
                VStack(alignment: .leading, spacing: 22) {
                    HoblyBack(title: "Explore hobbies")
                    ZStack(alignment: .topTrailing) {
                        HoblyPhoto(name: activity.image, height: 310)
                        Button {
                            guard store.state.user != nil else { open(.login); return }
                            Task {
                                do { try await store.action("favorite", input: ["id": activity.id]) }
                                catch { store.notify(error.localizedDescription) }
                            }
                        } label: {
                            Image(systemName: store.state.user?.favorites.contains(activity.id) == true ? "heart.fill" : "heart")
                                .font(.system(size: 19, weight: .medium))
                                .foregroundStyle(HoblyStyle.deepOrange)
                                .frame(width: 43, height: 43)
                                .background(HoblyStyle.cream, in: Circle())
                        }
                        .padding(14)
                    }
                    HoblyPageTitle(eyebrow: "\(HoblyCategory.find(activity.category)?.name.uppercased() ?? "HOBBY") · YOUR FIRST TRY", title: activity.title, subtitle: "\(activity.district), Antwerp · \(activity.duration) minutes · Ages \(activity.minAge)+")
                    HStack(spacing: 9) {
                        fact("clock", "\(activity.duration) min")
                        fact("person.2", "Ages \(activity.minAge)+")
                        fact("globe", activity.language)
                    }
                    VStack(alignment: .leading, spacing: 12) {
                        Text("What to expect").font(HoblyStyle.heading(25))
                        Text(activity.description).font(HoblyStyle.body(15)).foregroundStyle(HoblyStyle.muted)
                    }
                    HoblyCard {
                        VStack(alignment: .leading, spacing: 12) {
                            HoblyEyebrow(text: "LESS GUESSWORK. MORE GOOD TIMES.")
                            Text("Your First-Try Card").font(HoblyStyle.heading(23))
                            Text("Bring along").font(HoblyStyle.bold(15)).padding(.top, 4)
                            ForEach(activity.bring, id: \.self) { item in
                                Label(item, systemImage: "checkmark")
                                    .font(HoblyStyle.body(14)).foregroundStyle(HoblyStyle.muted)
                            }
                            Text("We’ve got you covered").font(HoblyStyle.bold(15)).padding(.top, 4)
                            ForEach(activity.included, id: \.self) { item in
                                Label(item, systemImage: "checkmark")
                                    .font(HoblyStyle.body(14)).foregroundStyle(HoblyStyle.muted)
                            }
                        }
                    }
                    HoblyCard {
                        VStack(alignment: .leading, spacing: 10) {
                            HoblyEyebrow(text: "BOOK A SESSION")
                            HStack(alignment: .firstTextBaseline, spacing: 5) {
                                Text(HoblyFormat.money(activity.price)).font(HoblyStyle.title(30)).foregroundStyle(HoblyStyle.orange)
                                Text("/ first try").font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
                            }
                            Text("Pick your moment").font(HoblyStyle.bold(15)).padding(.top, 3)
                            ForEach(activity.sessions) { session in
                                let left = store.state.availability[session.id] ?? session.capacity
                                Button { selectedSession = session.id } label: {
                                    HStack(spacing: 12) {
                                        Image(systemName: selectedSession == session.id ? "largecircle.fill.circle" : "circle")
                                            .foregroundStyle(HoblyStyle.deepOrange)
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(HoblyFormat.date(session.start)).font(HoblyStyle.medium(14))
                                            Text(left > 0 ? "\(left) spots left · Demo session" : "Fully booked")
                                                .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                                        }
                                        Spacer()
                                    }
                                    .foregroundStyle(HoblyStyle.ink)
                                    .padding(12)
                                    .background(selectedSession == session.id ? Color(hex: 0xFFF0E1) : HoblyStyle.cream, in: RoundedRectangle(cornerRadius: 13))
                                }
                                .buttonStyle(.plain)
                                .disabled(left < 1)
                            }
                            HoblyButton(text: "Make it a first try") {
                                guard let session = activity.sessions.first(where: { $0.id == selectedSession }) else { return }
                                store.addSingle(activity: activity, session: session)
                                open(.checkout)
                            }
                            .disabled(selectedSession.isEmpty)
                            .opacity(selectedSession.isEmpty ? 0.55 : 1)
                            Text("Free demo cancellation up to 24 hours before")
                                .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                        }
                    }
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Find your way.").font(HoblyStyle.heading(23))
                        Label(activity.address, systemImage: "mappin")
                            .font(HoblyStyle.body(14)).foregroundStyle(HoblyStyle.muted)
                        if let url = URL(string: "https://www.google.com/maps/search/?api=1&query=" + (activity.address.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? "")) {
                            Link("Open area in maps ↗", destination: url)
                                .font(HoblyStyle.bold(14)).foregroundStyle(HoblyStyle.deepOrange)
                        }
                    }
                    Text("All listings and visits here are demo examples.")
                        .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                        .padding(.bottom, 25)
                }
                .padding(.horizontal, 20).padding(.top, 18)
                .task {
                    if selectedSession.isEmpty {
                        selectedSession = activity.sessions.first(where: { (store.state.availability[$0.id] ?? $0.capacity) > 0 })?.id ?? ""
                    }
                }
            } else {
                HoblyEmpty(icon: "questionmark", title: "Activity not found", message: "Try exploring another hobby.").padding(20)
            }
        }
        .scrollIndicators(.hidden)
    }

    private func fact(_ icon: String, _ text: String) -> some View {
        Label(text, systemImage: icon)
            .font(HoblyStyle.medium(11)).foregroundStyle(HoblyStyle.deepOrange)
            .padding(.horizontal, 10).frame(height: 32)
            .background(Color(hex: 0xFFE9D9), in: Capsule())
    }
}

struct CrewsScreen: View {
    @EnvironmentObject private var store: HoblyStore
    @State private var category = ""

    private var crews: [HoblyCrew] { store.state.crews.filter { $0.status == "active" && (category.isEmpty || $0.category == category) } }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 21) {
                HoblyPageTitle(eyebrow: "GOOD THINGS ARE BETTER TOGETHER · 18+", title: "Find your crew.", subtitle: "Find your people. Try something new. Share the first step.")
                ZStack(alignment: .bottomLeading) {
                    HoblyPhoto(name: "crew-running", height: 210)
                    LinearGradient(colors: [.clear, .black.opacity(0.65)], startPoint: .center, endPoint: .bottom)
                        .clipShape(RoundedRectangle(cornerRadius: 24))
                    Text("Come for the hobby.\nStay for the company.")
                        .font(HoblyStyle.heading(24)).foregroundStyle(.white).padding(18)
                }
                NavigationLink(value: HoblyRoute.crewCreate) {
                    HStack { Text("Start a crew"); Spacer(); Image(systemName: "plus") }
                        .font(HoblyStyle.bold(15)).foregroundStyle(HoblyStyle.cream)
                        .padding(.horizontal, 20).frame(height: 52)
                        .background(HoblyStyle.deepOrange, in: Capsule())
                }
                .buttonStyle(.plain)
                Text("Crews near you").font(HoblyStyle.heading(24)).foregroundStyle(HoblyStyle.ink)
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        chip("All crews", id: "")
                        ForEach(HoblyCategory.all.prefix(6)) { chip($0.name, id: $0.id) }
                    }.padding(.horizontal, 20)
                }
                .padding(.horizontal, -20)
                if crews.isEmpty {
                    HoblyEmpty(icon: "person.2", title: "No crews here yet.", message: "You could be the one to start something good.")
                } else {
                    ForEach(crews) { HoblyCrewCard(crew: $0) }
                }
                Text("18+ demo communities · No real participants")
                    .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted).padding(.bottom, 25)
            }
            .padding(.horizontal, 20).padding(.top, 30)
        }
        .refreshable { await store.refresh() }
    }

    private func chip(_ title: String, id: String) -> some View {
        Button { category = id } label: {
            Text(title).font(HoblyStyle.medium(13))
                .foregroundStyle(category == id ? HoblyStyle.cream : HoblyStyle.ink)
                .padding(.horizontal, 15).frame(height: 37)
                .background(category == id ? HoblyStyle.deepOrange : .white, in: Capsule())
        }.buttonStyle(.plain)
    }
}

struct CrewDetailScreen: View {
    @EnvironmentObject private var store: HoblyStore
    let id: String
    let open: (HoblyRoute) -> Void
    @State private var showReport = false
    @State private var reason = ""

    private var crew: HoblyCrew? { store.state.crews.first { $0.id == id } }

    var body: some View {
        ScrollView {
            if let crew {
                VStack(alignment: .leading, spacing: 20) {
                    HoblyBack(title: "All crews")
                    HoblyPhoto(name: crew.image, height: 285)
                    HoblyPageTitle(eyebrow: "A LITTLE COMPANY · DEMO CREW · 18+", title: crew.title, subtitle: crew.description)
                    HoblyCard {
                        VStack(alignment: .leading, spacing: 13) {
                            Label("\(crew.district), Antwerp", systemImage: "mappin")
                            Label(HoblyFormat.date(crew.date), systemImage: "calendar")
                            Label("\(max(0, crew.capacity - crew.members.count)) of \(crew.capacity) spots available", systemImage: "person.2")
                        }
                        .font(HoblyStyle.medium(14)).foregroundStyle(HoblyStyle.ink)
                    }
                    Text("Meet at a public venue. Your activity ticket is booked separately. No real participants are represented in this demo.")
                        .font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
                    if let user = store.state.user {
                        let joined = crew.members.contains(user.id)
                        HoblyButton(text: joined ? "Leave this crew" : user.isAdult ? "Join this crew · 18+" : "Crews are 18+", icon: joined ? "rectangle.portrait.and.arrow.right" : "person.2") {
                            Task {
                                do {
                                    try await store.action(joined ? "crewLeave" : "crewJoin", input: ["id": crew.id])
                                    store.notify(joined ? "You left the crew." : "You joined the crew.")
                                } catch { store.notify(error.localizedDescription) }
                            }
                        }
                        .disabled(store.isBusy || (!joined && (crew.members.count >= crew.capacity || !user.isAdult)))
                    } else {
                        HoblyButton(text: "Sign in to join · 18+") { open(.login) }
                    }
                    Button("Report this crew") { showReport = true }
                        .font(HoblyStyle.medium(13)).foregroundStyle(HoblyStyle.deepOrange)
                        .padding(.bottom, 25)
                }
                .padding(.horizontal, 20).padding(.top, 18)
            } else {
                HoblyEmpty(icon: "person.2", title: "Crew not found", message: "Try another group.").padding(20)
            }
        }
        .sheet(isPresented: $showReport) {
            NavigationStack {
                Form {
                    Section("Tell us what happened") {
                        TextField("Describe the issue", text: $reason, axis: .vertical)
                            .lineLimit(4...8)
                    }
                    Button("Send report") {
                        Task {
                            do {
                                try await store.action("report", input: ["id": id, "reason": reason])
                                showReport = false
                                store.notify("Your report was saved.")
                            } catch { store.notify(error.localizedDescription) }
                        }
                    }
                    .disabled(reason.count < 10 || store.state.user == nil)
                }
                .navigationTitle("Report crew")
                .toolbar { Button("Done") { showReport = false } }
            }
            .presentationDetents([.medium])
        }
    }
}

struct CrewCreateScreen: View {
    @EnvironmentObject private var store: HoblyStore
    let open: (HoblyRoute) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var title = ""
    @State private var category = "art"
    @State private var district = "Centrum"
    @State private var about = ""
    @State private var date = Date().addingTimeInterval(7 * 86400)
    @State private var capacity = 6

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HoblyBack(title: "Crews")
                HoblyPageTitle(eyebrow: "CREATE A CREW · 18+", title: "Start something good.", subtitle: "Bring a few curious people together at a public place and time.")
                if store.state.user?.isAdult != true {
                    HoblyEmpty(icon: "person.crop.circle", title: "Crews are 18+", message: "Sign in with an adult profile to start a crew.")
                    if store.state.user == nil { HoblyButton(text: "Sign in") { open(.login) } }
                } else {
                    VStack(alignment: .leading, spacing: 16) {
                        field("Your crew’s name", text: $title)
                        VStack(alignment: .leading) {
                            Text("Hobby").font(HoblyStyle.bold(13))
                            Picker("Hobby", selection: $category) {
                                ForEach(HoblyCategory.all) { Text($0.name).tag($0.id) }
                            }
                        }
                        VStack(alignment: .leading) {
                            Text("Neighbourhood").font(HoblyStyle.bold(13))
                            Picker("Neighbourhood", selection: $district) {
                                ForEach(["Centrum", "Zuid", "Berchem", "Borgerhout", "Linkeroever"], id: \.self) { Text($0).tag($0) }
                            }
                        }
                        field("About your crew", text: $about, multiline: true)
                        DatePicker("When", selection: $date, in: Date()..., displayedComponents: [.date, .hourAndMinute])
                            .font(HoblyStyle.medium(14))
                        Stepper("Group size · \(capacity)", value: $capacity, in: 2...20)
                            .font(HoblyStyle.medium(14))
                    }
                    .padding(18)
                    .background(.white, in: RoundedRectangle(cornerRadius: 22))
                    HoblyButton(text: "Create crew", icon: "plus") {
                        let formatter = DateFormatter()
                        formatter.locale = Locale(identifier: "en_US_POSIX")
                        formatter.timeZone = TimeZone(identifier: "Europe/Brussels")
                        formatter.dateFormat = "yyyy-MM-dd'T'HH:mm"
                        Task {
                            do {
                                let value = try await store.action("crewCreate", input: [
                                    "title": title, "category": category, "district": district,
                                    "description": about, "date": formatter.string(from: date), "capacity": capacity,
                                ])
                                dismiss()
                                if let id = value as? String { open(.crew(id)) }
                            } catch { store.notify(error.localizedDescription) }
                        }
                    }
                    .disabled(title.count < 4 || about.count < 20)
                }
            }
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 30)
        }
    }

    private func field(_ label: String, text: Binding<String>, multiline: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            Text(label).font(HoblyStyle.bold(13))
            TextField(label, text: text, axis: multiline ? .vertical : .horizontal)
                .lineLimit(multiline ? 4...6 : 1...1)
                .font(HoblyStyle.body(15))
                .padding(13)
                .background(HoblyStyle.cream, in: RoundedRectangle(cornerRadius: 12))
        }
    }
}
