import SwiftUI

struct HomeScreen: View {
    @EnvironmentObject private var store: HoblyStore
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var torusFloats = false
    let selectTab: (HoblyTab) -> Void
    let open: (HoblyRoute) -> Void

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                hero
                VStack(alignment: .leading, spacing: 26) {
                    HStack(alignment: .firstTextBaseline) {
                        Text("Discover Bundles")
                            .font(HoblyStyle.title(29)).foregroundStyle(HoblyStyle.orange)
                        Spacer()
                        Button { selectTab(.bundles) } label: { Image(systemName: "arrow.right") }
                            .foregroundStyle(HoblyStyle.deepOrange)
                    }
                    Button { open(.bundleBuilder("discovery")) } label: {
                        ZStack(alignment: .bottomLeading) {
                            HoblyPhoto(name: "bundle", height: 245)
                            LinearGradient(colors: [.clear, HoblyStyle.ink.opacity(0.65)], startPoint: .center, endPoint: .bottom)
                                .clipShape(RoundedRectangle(cornerRadius: 24))
                            VStack(alignment: .leading, spacing: 4) {
                                Text("Three first tries. One good story.").font(HoblyStyle.heading(22))
                                Text("Build your Discovery Bundle · €39.99").font(HoblyStyle.medium(13))
                            }
                            .foregroundStyle(.white)
                            .padding(18)
                        }
                    }
                    .buttonStyle(.plain)

                    sectionHeader("Explore hobbies", action: { selectTab(.discover) })
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 12) {
                            ForEach(HoblyCategory.all.prefix(6)) { category in
                                Button { selectTab(.discover) } label: {
                                    ZStack(alignment: .bottomLeading) {
                                        category.color
                                        Image(category.image)
                                            .resizable().scaledToFit()
                                            .frame(width: 132, height: 132)
                                            .offset(x: 35, y: 25)
                                        Text(category.name)
                                            .font(HoblyStyle.heading(15))
                                            .foregroundStyle(.white)
                                            .multilineTextAlignment(.leading)
                                            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                                            .padding(13)
                                    }
                                    .frame(width: 155, height: 158)
                                    .clipShape(RoundedRectangle(cornerRadius: 18))
                                }.buttonStyle(.plain)
                            }
                        }
                        .padding(.horizontal, 20)
                    }
                    .padding(.horizontal, -20)

                    sectionHeader("Join a crew", action: { selectTab(.crews) })
                    Text("Find your people. Try something new together.")
                        .font(HoblyStyle.body(14)).foregroundStyle(HoblyStyle.muted)
                        .padding(.top, -18)
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 13) {
                            ForEach(store.state.crews.prefix(5)) { crew in
                                HoblyCrewCard(crew: crew).frame(width: 270)
                            }
                        }
                        .padding(.horizontal, 20)
                    }
                    .padding(.horizontal, -20)

                    HoblyCard {
                        HStack(spacing: 13) {
                            Image(systemName: "sparkles").font(.title2).foregroundStyle(HoblyStyle.orange)
                            VStack(alignment: .leading, spacing: 3) {
                                Text("Small steps. Great stories.").font(HoblyStyle.heading(19))
                                Text("Your next chapter starts small.").font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
                            }
                        }
                    }
                    Button("Get to know Hobly  →") { open(.about) }
                        .font(HoblyStyle.bold(15)).foregroundStyle(HoblyStyle.deepOrange)
                        .padding(.bottom, 25)
                }
                .padding(.horizontal, 20)
                .padding(.top, 26)
            }
        }
        .scrollIndicators(.hidden)
        .background(HoblyStyle.cream)
    }

    private func sectionHeader(_ title: String, action: @escaping () -> Void) -> some View {
        HStack {
            Text(title).font(HoblyStyle.title(29)).foregroundStyle(HoblyStyle.orange)
            Spacer()
            Button(action: action) { Image(systemName: "arrow.right") }
                .foregroundStyle(HoblyStyle.deepOrange)
        }
    }

    private var hero: some View {
        GeometryReader { geo in
            ZStack(alignment: .topLeading) {
                RoundedRectangle(cornerRadius: 28)
                    .fill(LinearGradient(colors: [Color(hex: 0xFF6700), HoblyStyle.orange], startPoint: .top, endPoint: .bottom))
                Image("logo-cream")
                    .resizable().scaledToFit()
                    .frame(width: geo.size.width * 0.94)
                    .position(x: geo.size.width * 0.50, y: 155)
                    .opacity(0.94)
                Image("hero")
                    .resizable().scaledToFit()
                    .frame(width: geo.size.width * 1.16)
                    .position(x: geo.size.width * 0.56, y: 300)
                RoundedRectangle(cornerRadius: 42)
                    .fill(.white.opacity(0.18))
                    .overlay(RoundedRectangle(cornerRadius: 42).strokeBorder(.white.opacity(0.65), lineWidth: 1.5))
                    .frame(width: geo.size.width * 0.60, height: 108)
                    .rotationEffect(.degrees(-15))
                    .position(x: geo.size.width * 0.42, y: 355)
                Image("torus")
                    .resizable().scaledToFit()
                    .frame(width: geo.size.width * 0.54)
                    .rotationEffect(.degrees(torusFloats ? -4 : -8))
                    .offset(y: torusFloats ? -7 : 7)
                    .shadow(color: HoblyStyle.deepOrange.opacity(0.32), radius: 15, x: 4, y: 13)
                    .position(x: geo.size.width * 0.86, y: 400)
                LinearGradient(colors: [.clear, HoblyStyle.orange.opacity(0.08), HoblyStyle.orange], startPoint: .top, endPoint: .bottom)
                    .frame(height: 410)
                    .frame(maxHeight: .infinity, alignment: .bottom)
                HStack {
                    Image("logo-cream").resizable().scaledToFit().frame(width: 110)
                    Spacer()
                    Button { selectTab(.discover) } label: { Image(systemName: "magnifyingglass") }
                    Button { open(.checkout) } label: {
                        Image(systemName: "bag")
                            .overlay(alignment: .topTrailing) {
                                if !store.cart.isEmpty { Circle().fill(HoblyStyle.cream).frame(width: 7, height: 7).offset(x: 3, y: -3) }
                            }
                    }
                }
                .font(.system(size: 20, weight: .light))
                .foregroundStyle(.white)
                .padding(.horizontal, 20)
                .padding(.top, 18)
                VStack(alignment: .leading, spacing: 12) {
                    Text("Turn curiosity\ninto a hobby.")
                        .font(HoblyStyle.title(39))
                        .tracking(-0.7)
                        .lineSpacing(-8)
                        .foregroundStyle(HoblyStyle.cream)
                    Text("Discover new hobbies, book your first experience and find people to share it with.")
                        .font(HoblyStyle.body(14))
                        .foregroundStyle(HoblyStyle.ink)
                        .fixedSize(horizontal: false, vertical: true)
                    Button { open(.bundleBuilder("discovery")) } label: {
                        HStack { Text("Try 3 hobbies"); Image(systemName: "arrow.right") }
                            .font(HoblyStyle.bold(15))
                            .frame(maxWidth: .infinity).frame(height: 50)
                            .foregroundStyle(HoblyStyle.deepOrange)
                            .background(HoblyStyle.cream, in: Capsule())
                    }
                    Button { selectTab(.discover) } label: {
                        Text("Explore hobbies")
                            .font(HoblyStyle.bold(15))
                            .frame(maxWidth: .infinity).frame(height: 48)
                            .foregroundStyle(HoblyStyle.cream)
                            .overlay(Capsule().strokeBorder(HoblyStyle.cream, lineWidth: 1.5))
                    }
                }
                .buttonStyle(.plain)
                .padding(.horizontal, 22)
                .frame(maxHeight: .infinity, alignment: .bottom)
                .padding(.bottom, 27)
            }
            .clipShape(RoundedRectangle(cornerRadius: 28))
        }
        .frame(height: 650)
        .padding(.horizontal, 12)
        .padding(.top, 5)
        .onAppear {
            guard !reduceMotion else { return }
            withAnimation(.easeInOut(duration: 4.8).repeatForever(autoreverses: true)) {
                torusFloats = true
            }
        }
    }
}

struct DiscoverScreen: View {
    @EnvironmentObject private var store: HoblyStore
    @State private var query = ""
    @State private var category = ""
    @State private var district = ""
    @State private var showFilters = false

    private var activities: [HoblyActivity] {
        store.state.activities.filter {
            $0.status == "published" &&
            (category.isEmpty || $0.category == category) &&
            (district.isEmpty || $0.district == district) &&
            (query.isEmpty || "\($0.title) \($0.hobby) \($0.district)".localizedCaseInsensitiveContains(query))
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                HoblyPageTitle(eyebrow: "EXPLORE HOBBIES", title: "Explore hobbies.", subtitle: "Beginner-friendly experiences in Antwerp. No experience or big commitment needed.")
                HStack(spacing: 10) {
                    Image(systemName: "magnifyingglass").foregroundStyle(HoblyStyle.muted)
                    TextField("Search activities", text: $query)
                        .font(HoblyStyle.body(15))
                        .autocorrectionDisabled()
                    if !query.isEmpty { Button { query = "" } label: { Image(systemName: "xmark.circle.fill") } }
                }
                .padding(15)
                .background(.white, in: RoundedRectangle(cornerRadius: 17))
                .overlay(RoundedRectangle(cornerRadius: 17).strokeBorder(HoblyStyle.line))
                HStack {
                    Text("Find your thing").font(HoblyStyle.heading(22)).foregroundStyle(HoblyStyle.ink)
                    Spacer()
                    Button { showFilters = true } label: { Label("Filters", systemImage: "slider.horizontal.3") }
                        .font(HoblyStyle.medium(13)).foregroundStyle(HoblyStyle.deepOrange)
                }
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 10) {
                        categoryPill("All", id: "", image: nil, color: HoblyStyle.orange)
                        ForEach(HoblyCategory.all) { item in
                            categoryPill(item.name, id: item.id, image: item.image, color: item.color)
                        }
                    }
                    .padding(.horizontal, 20)
                }
                .padding(.horizontal, -20)
                Text("\(activities.count) activities · Antwerp")
                    .font(HoblyStyle.medium(12)).foregroundStyle(HoblyStyle.muted)
                if activities.isEmpty {
                    HoblyEmpty(icon: "sparkles", title: "No matching activities.", message: "Try another search or category.")
                } else {
                    LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 13) {
                        ForEach(activities) { activity in HoblyActivityCard(activity: activity, compact: true) }
                    }
                }
                HoblyCard {
                    HStack(spacing: 12) {
                        Image(systemName: "cube.box").font(.title2).foregroundStyle(HoblyStyle.orange)
                        VStack(alignment: .leading, spacing: 3) {
                            Text("Can’t pick just one?").font(HoblyStyle.heading(19))
                            Text("Try three different hobbies for €39.99.").font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
                        }
                    }
                }
            }
            .padding(.horizontal, 20)
            .padding(.top, 30)
            .padding(.bottom, 35)
        }
        .scrollDismissesKeyboard(.interactively)
        .refreshable { await store.refresh() }
        .sheet(isPresented: $showFilters) {
            NavigationStack {
                Form {
                    Picker("Neighbourhood", selection: $district) {
                        Text("All Antwerp").tag("")
                        ForEach(["Centrum", "Zuid", "Berchem", "Borgerhout", "Linkeroever"], id: \.self) { Text($0).tag($0) }
                    }
                    Button("Reset filters") { district = ""; category = ""; query = "" }
                }
                .navigationTitle("Filters")
                .toolbar { Button("Done") { showFilters = false } }
            }
            .presentationDetents([.medium])
        }
    }

    private func categoryPill(_ title: String, id: String, image: String?, color: Color) -> some View {
        Button { withAnimation(.easeInOut(duration: 0.2)) { category = id } } label: {
            HStack(spacing: 7) {
                if let image { Image(image).resizable().scaledToFit().frame(width: 25, height: 25) }
                Text(title).font(HoblyStyle.medium(13)).lineLimit(1)
            }
            .foregroundStyle(category == id ? .white : HoblyStyle.ink)
            .padding(.horizontal, 13).frame(height: 43)
            .background(category == id ? HoblyStyle.deepOrange : color.opacity(0.25), in: Capsule())
        }
        .buttonStyle(.plain)
    }
}

struct BundlesScreen: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HoblyPageTitle(eyebrow: "THREE HOBBIES, ONE BUNDLE", title: "Choose a hobby. Then two more.", subtitle: "Pick three different hobbies and discover what feels like you.")
                offer(kind: "discovery", title: "Discovery Bundle", price: "€39.99", sessions: "3 sessions", description: "Three different hobbies. One first try of each.", color: HoblyStyle.orange)
                offer(kind: "extended", title: "Extended Discovery", price: "€74.99", sessions: "6 sessions", description: "Three hobbies. Two sessions of each. More time to practise.", color: HoblyStyle.purple)
                Text("The box is an illustration. Activities and visits are demo examples.")
                    .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                    .padding(.bottom, 25)
            }
            .padding(.horizontal, 20).padding(.top, 30)
        }
    }

    private func offer(kind: String, title: String, price: String, sessions: String, description: String, color: Color) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            ZStack(alignment: .topLeading) {
                color.opacity(0.14)
                Image("bundle").resizable().scaledToFit().padding(4)
                Text(kind == "discovery" ? "ONE SESSION EACH" : "TWO SESSIONS EACH")
                    .font(HoblyStyle.bold(10)).tracking(1).foregroundStyle(HoblyStyle.deepOrange)
                    .padding(9).background(HoblyStyle.cream, in: Capsule()).padding(13)
            }
            .frame(height: 205).clipShape(RoundedRectangle(cornerRadius: 18))
            Text(title).font(HoblyStyle.heading(25)).foregroundStyle(HoblyStyle.ink)
            Text(description).font(HoblyStyle.body(14)).foregroundStyle(HoblyStyle.muted)
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text(price).font(HoblyStyle.title(29)).foregroundStyle(HoblyStyle.orange)
                Text("/ \(sessions)").font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
            }
            ForEach(["Choose your hobbies and dates", "Beginner friendly", "Your own First-Try Cards"], id: \.self) { item in
                Label(item, systemImage: "checkmark")
                    .font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.ink)
            }
            NavigationLink(value: HoblyRoute.bundleBuilder(kind)) {
                HStack { Text("Build your bundle"); Spacer(); Image(systemName: "arrow.right") }
                    .font(HoblyStyle.bold(15))
                    .foregroundStyle(HoblyStyle.cream)
                    .padding(.horizontal, 20).frame(height: 52)
                    .background(HoblyStyle.deepOrange, in: Capsule())
            }
            .buttonStyle(.plain)
        }
        .padding(16)
        .background(.white.opacity(0.8), in: RoundedRectangle(cornerRadius: 24))
        .overlay(RoundedRectangle(cornerRadius: 24).strokeBorder(HoblyStyle.line))
    }
}

struct BundleBuilderScreen: View {
    @EnvironmentObject private var store: HoblyStore
    let kind: String
    let open: (HoblyRoute) -> Void
    @State private var picks: [String: Set<String>] = [:]
    @State private var category = ""

    private var required: Int { kind == "extended" ? 2 : 1 }
    private var selected: [HoblyActivity] { store.state.activities.filter { picks[$0.id] != nil } }
    private var canContinue: Bool {
        selected.count == 3 && Set(selected.map(\.hobby)).count == 3 && selected.allSatisfy { picks[$0.id]?.count == required }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                HoblyBack(title: "Bundles")
                HoblyPageTitle(eyebrow: "YOUR MIX, YOUR WAY", title: "Make room for three.", subtitle: "Pick three different hobbies. Then choose \(required == 1 ? "a date" : "two dates") for each.")
                HStack {
                    Text("\(selected.count) of 3 hobbies")
                        .font(HoblyStyle.heading(19))
                    Spacer()
                    Text(kind == "extended" ? "€74.99" : "€39.99")
                        .font(HoblyStyle.bold(18)).foregroundStyle(HoblyStyle.deepOrange)
                }
                .foregroundStyle(HoblyStyle.ink)
                ProgressView(value: Double(selected.count), total: 3).tint(HoblyStyle.orange)
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        filterPill("All", id: "")
                        ForEach(HoblyCategory.all) { filterPill($0.name, id: $0.id) }
                    }
                    .padding(.horizontal, 20)
                }
                .padding(.horizontal, -20)
                ForEach(store.state.activities.filter { $0.status == "published" && (category.isEmpty || $0.category == category) }) { activity in
                    activityChoice(activity)
                }
                if !canContinue {
                    Text("Choose three different hobbies and \(required) available \(required == 1 ? "session" : "sessions") for each.")
                        .font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                }
                HoblyButton(text: "Continue to checkout") {
                    guard canContinue else { return }
                    store.cart = HoblyCart(kind: kind, items: selected.flatMap { activity in
                        (picks[activity.id] ?? []).map { HoblyCartItem(activityId: activity.id, sessionId: $0) }
                    })
                    store.saveCart()
                    open(.checkout)
                }
                .disabled(!canContinue)
                .opacity(canContinue ? 1 : 0.55)
                .padding(.bottom, 25)
            }
            .padding(.horizontal, 20).padding(.top, 20)
        }
    }

    private func filterPill(_ title: String, id: String) -> some View {
        Button { category = id } label: {
            Text(title).font(HoblyStyle.medium(13))
                .foregroundStyle(category == id ? HoblyStyle.cream : HoblyStyle.ink)
                .padding(.horizontal, 15).frame(height: 38)
                .background(category == id ? HoblyStyle.deepOrange : .white, in: Capsule())
        }
        .buttonStyle(.plain)
    }

    private func activityChoice(_ activity: HoblyActivity) -> some View {
        let isSelected = picks[activity.id] != nil
        return VStack(alignment: .leading, spacing: 11) {
            Button {
                if isSelected { picks.removeValue(forKey: activity.id) }
                else if selected.count < 3 && !selected.contains(where: { $0.hobby == activity.hobby }) {
                    let available = activity.sessions.filter { (store.state.availability[$0.id] ?? $0.capacity) > 0 }
                    picks[activity.id] = Set(available.prefix(required).map(\.id))
                } else { store.notify("Choose a different hobby for each first try.") }
            } label: {
                HStack(spacing: 13) {
                    Image(activity.image).resizable().scaledToFill().frame(width: 73, height: 73).clipShape(RoundedRectangle(cornerRadius: 12))
                    VStack(alignment: .leading, spacing: 4) {
                        Text(activity.title).font(HoblyStyle.heading(17)).foregroundStyle(HoblyStyle.ink).multilineTextAlignment(.leading)
                        Text("\(activity.hobby) · \(activity.district)").font(HoblyStyle.body(12)).foregroundStyle(HoblyStyle.muted)
                    }
                    Spacer(minLength: 0)
                    Image(systemName: isSelected ? "checkmark.circle.fill" : "circle")
                        .font(.system(size: 23)).foregroundStyle(isSelected ? HoblyStyle.deepOrange : HoblyStyle.muted)
                }
            }
            .buttonStyle(.plain)
            if isSelected {
                Text("Pick your moment").font(HoblyStyle.bold(12)).foregroundStyle(HoblyStyle.ink)
                ForEach(activity.sessions) { session in
                    let available = (store.state.availability[session.id] ?? session.capacity) > 0
                    let chosen = picks[activity.id]?.contains(session.id) == true
                    Button {
                        guard available else { return }
                        var current = picks[activity.id] ?? []
                        if chosen { current.remove(session.id) }
                        else if current.count < required { current.insert(session.id) }
                        else { current.remove(current.first!); current.insert(session.id) }
                        picks[activity.id] = current
                    } label: {
                        HStack {
                            Image(systemName: chosen ? "checkmark.circle.fill" : "circle")
                            Text(HoblyFormat.date(session.start))
                            Spacer()
                            if !available { Text("Full") }
                        }
                        .font(HoblyStyle.medium(12))
                        .foregroundStyle(available ? HoblyStyle.ink : HoblyStyle.muted)
                    }
                    .buttonStyle(.plain)
                    .disabled(!available)
                }
            }
        }
        .padding(13)
        .background(isSelected ? Color(hex: 0xFFF0E1) : .white, in: RoundedRectangle(cornerRadius: 19))
        .overlay(RoundedRectangle(cornerRadius: 19).strokeBorder(isSelected ? HoblyStyle.orange : HoblyStyle.line, lineWidth: isSelected ? 1.5 : 1))
    }
}
