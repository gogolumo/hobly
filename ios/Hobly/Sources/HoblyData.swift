import Foundation
import SwiftUI

struct HoblyProfile: Codable, Identifiable {
    let id: String
    var name: String
    let email: String
    let birthDate: String
    let role: String
    let status: String
    let favorites: [String]
    let plan: String

    var isAdult: Bool {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(identifier: "Europe/Brussels")
        formatter.dateFormat = "yyyy-MM-dd"
        guard let birth = formatter.date(from: birthDate) else { return false }
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Europe/Brussels") ?? .current
        return (calendar.dateComponents([.year], from: birth, to: Date()).year ?? 0) >= 18
    }
}

struct HoblySession: Codable, Identifiable, Hashable {
    let id: String
    let start: String
    let capacity: Int
}

struct HoblyActivity: Codable, Identifiable, Hashable {
    let id: String
    let slug: String
    let title: String
    let category: String
    let hobby: String
    let district: String
    let address: String
    let language: String
    let minAge: Int
    let duration: Int
    let price: Int
    let image: String
    let description: String
    let bring: [String]
    let included: [String]
    let providerId: String
    let status: String
    let sessions: [HoblySession]
}

struct HoblyBookingItem: Codable, Hashable {
    let activityId: String
    let sessionId: String
    let price: Int
    let title: String
    let start: String
    let providerId: String
}

struct HoblyBooking: Codable, Identifiable {
    let id: String
    let userId: String
    let kind: String
    let items: [HoblyBookingItem]
    let total: Int
    let status: String
    let createdAt: String
}

struct HoblyCrew: Codable, Identifiable, Hashable {
    let id: String
    let title: String
    let category: String
    let district: String
    let description: String
    let image: String
    let date: String
    let capacity: Int
    let members: [String]
    let ownerId: String
    let status: String
}

struct HoblyProvider: Codable, Identifiable {
    let id: String
    let name: String
    let verified: Bool
}

struct HoblyReport: Codable, Identifiable {
    let id: String
    let userId: String
    let crewId: String
    let reason: String
    let createdAt: String
    let status: String
}

struct HoblyAudit: Codable, Identifiable {
    let id: String
    let actorId: String
    let action: String
    let target: String
    let result: String
    let createdAt: String
}

struct HoblyState: Codable {
    var user: HoblyProfile?
    var activities: [HoblyActivity]
    var bookings: [HoblyBooking]
    var crews: [HoblyCrew]
    var providers: [HoblyProvider]
    var profiles: [HoblyProfile]
    var reports: [HoblyReport]
    var audit: [HoblyAudit]
    var availability: [String: Int]
    var demo: Bool

    static var seed: Self {
        guard let url = Bundle.main.url(forResource: "seed-state", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let state = try? JSONDecoder().decode(Self.self, from: data) else {
            return Self(user: nil, activities: [], bookings: [], crews: [], providers: [], profiles: [], reports: [], audit: [], availability: [:], demo: true)
        }
        return state
    }
}

struct HoblyCartItem: Codable, Hashable {
    let activityId: String
    let sessionId: String
}

struct HoblyCart: Codable {
    var kind = "single"
    var items: [HoblyCartItem] = []
    var isEmpty: Bool { items.isEmpty }
}

struct HoblyCategory: Identifiable, Hashable {
    let id: String
    let name: String
    let image: String
    let color: Color

    static let all: [Self] = [
        .init(id: "art", name: "Art & Creative", image: "art", color: Color(hex: 0xB08BDF)),
        .init(id: "cooking", name: "Cooking & Food", image: "cooking", color: Color(hex: 0xFFC52C)),
        .init(id: "crafts", name: "Crafts & DIY", image: "crafts", color: Color(hex: 0xEC99C1)),
        .init(id: "music", name: "Music & Audio", image: "music", color: Color(hex: 0x9394DF)),
        .init(id: "movement", name: "Sports & Movement", image: "movement", color: Color(hex: 0xBBD24D)),
        .init(id: "nature", name: "Nature & Outdoors", image: "nature", color: Color(hex: 0x83B8ED)),
        .init(id: "photography", name: "Photography", image: "photography", color: Color(hex: 0xE4B692)),
        .init(id: "dance", name: "Dance", image: "movement", color: Color(hex: 0xF5AD91)),
        .init(id: "technology", name: "Technology", image: "technology", color: Color(hex: 0xA9C5E1)),
        .init(id: "social", name: "Social Activities", image: "social", color: Color(hex: 0xD2BDE5)),
    ]
    static func find(_ id: String) -> Self? { all.first { $0.id == id } }
}

enum HoblyFormat {
    static func money(_ cents: Int) -> String {
        String(format: "€%.2f", Double(cents) / 100)
    }

    static func date(_ iso: String, short: Bool = false) -> String {
        let decoder = ISO8601DateFormatter()
        let value = decoder.date(from: iso) ?? isoDateWithFractions(iso)
        guard let value else { return iso }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_BE")
        formatter.timeZone = TimeZone(identifier: "Europe/Brussels")
        formatter.dateFormat = short ? "EEE d MMM" : "EEE d MMM · HH:mm"
        return formatter.string(from: value)
    }

    private static func isoDateWithFractions(_ iso: String) -> Date? {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter.date(from: iso)
    }
}

enum HoblyError: LocalizedError {
    case invalidAddress
    case server(String)
    var errorDescription: String? {
        switch self {
        case .invalidAddress: "Set a valid Hobly server address."
        case .server(let message): message
        }
    }
}

@MainActor final class HoblyStore: ObservableObject {
    private var revision = 0
    @Published var state = HoblyState.seed
    @Published var cart: HoblyCart
    @Published var serverAddress: String
    @Published var isConnected = false
    @Published var isBusy = false
    @Published var toast: String?

    init() {
        serverAddress = UserDefaults.standard.string(forKey: "hoblyServerAddress") ?? "http://MacBook-Air-Bogdan.local:3000"
        if let data = UserDefaults.standard.data(forKey: "nativeHoblyCart"),
           let saved = try? JSONDecoder().decode(HoblyCart.self, from: data) {
            cart = saved
        } else {
            cart = HoblyCart()
        }
    }

    var baseURL: URL? {
        guard let components = URLComponents(string: serverAddress),
              let scheme = components.scheme, ["http", "https"].contains(scheme),
              components.host != nil, components.user == nil, components.password == nil else { return nil }
        return components.url
    }

    func setAddress(_ address: String) {
        revision += 1
        serverAddress = address.trimmingCharacters(in: .whitespacesAndNewlines)
        UserDefaults.standard.set(serverAddress, forKey: "hoblyServerAddress")
        Task { await refresh() }
    }

    func refresh() async {
        guard let url = baseURL?.appending(path: "api/state") else { isConnected = false; return }
        let version = revision
        do {
            var request = URLRequest(url: url)
            request.cachePolicy = .reloadIgnoringLocalCacheData
            request.timeoutInterval = 10
            let (data, response) = try await URLSession.shared.data(for: request)
            guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw HoblyError.server("Hobly could not connect to your Mac.") }
            let loaded = try JSONDecoder().decode(HoblyState.self, from: data)
            if version == revision { state = loaded }
            isConnected = true
        } catch {
            isConnected = false
        }
    }

    @discardableResult func action(_ name: String, input: [String: Any] = [:]) async throws -> Any? {
        guard let url = baseURL?.appending(path: "api/action") else { throw HoblyError.invalidAddress }
        revision += 1
        isBusy = true
        defer { isBusy = false }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.timeoutInterval = 15
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: ["action": name, "input": input])
        let (data, response) = try await URLSession.shared.data(for: request)
        let json = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
        guard (response as? HTTPURLResponse)?.statusCode == 200,
              let rawState = json["state"] else {
            throw HoblyError.server(json["error"] as? String ?? "Please try again in a moment.")
        }
        state = try JSONDecoder().decode(HoblyState.self, from: JSONSerialization.data(withJSONObject: rawState))
        isConnected = true
        return json["value"]
    }

    func saveCart() {
        UserDefaults.standard.set(try? JSONEncoder().encode(cart), forKey: "nativeHoblyCart")
    }

    func addSingle(activity: HoblyActivity, session: HoblySession) {
        if cart.kind != "single" && !cart.items.isEmpty {
            notify("Finish your bundle before adding a single session.")
            return
        }
        cart.kind = "single"
        if !cart.items.contains(where: { $0.sessionId == session.id }) {
            cart.items.append(.init(activityId: activity.id, sessionId: session.id))
        }
        saveCart()
        notify("Added to your bag.")
    }

    func notify(_ message: String) {
        toast = message
        Task {
            try? await Task.sleep(nanoseconds: 4_000_000_000)
            if toast == message { toast = nil }
        }
    }
}
