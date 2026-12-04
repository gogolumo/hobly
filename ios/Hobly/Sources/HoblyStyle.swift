import SwiftUI

extension Color {
    init(hex: UInt32) {
        self.init(red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255)
    }
}

enum HoblyStyle {
    static let cream = Color(hex: 0xFFF7E9)
    static let orange = Color(hex: 0xFF5A00)
    static let deepOrange = Color(hex: 0xC93D00)
    static let ink = Color(hex: 0x171512)
    static let muted = Color(hex: 0x776853)
    static let line = Color(hex: 0xE9DCCC)
    static let lime = Color(hex: 0xD5F608)
    static let purple = Color(hex: 0xB179E8)

    static func title(_ size: CGFloat) -> Font { .custom("BricolageGrotesque-48ptBold", size: size) }
    static func heading(_ size: CGFloat) -> Font { .custom("BricolageGrotesque-48ptSemiBold", size: size) }
    static func body(_ size: CGFloat = 16) -> Font { .custom("DMSans-Regular", size: size) }
    static func medium(_ size: CGFloat = 16) -> Font { .custom("DMSans-SemiBold", size: size) }
    static func bold(_ size: CGFloat = 16) -> Font { .custom("DMSans-Bold", size: size) }
}

struct HoblyEyebrow: View {
    let text: String
    var color = HoblyStyle.muted
    var body: some View {
        Text(text)
            .font(HoblyStyle.bold(11))
            .tracking(2.2)
            .foregroundStyle(color)
            .lineLimit(2)
    }
}

struct HoblyButton: View {
    let text: String
    var icon = "arrow.right"
    var filled = true
    var action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Text(text)
                Spacer(minLength: 0)
                Image(systemName: icon)
            }
            .font(HoblyStyle.bold(16))
            .padding(.horizontal, 22)
            .frame(height: 54)
            .foregroundStyle(filled ? HoblyStyle.cream : HoblyStyle.deepOrange)
            .background(filled ? HoblyStyle.deepOrange : HoblyStyle.cream, in: Capsule())
            .overlay(Capsule().strokeBorder(HoblyStyle.deepOrange, lineWidth: filled ? 0 : 1.5))
        }
        .buttonStyle(.plain)
    }
}

struct HoblyPageTitle: View {
    let eyebrow: String
    let title: String
    let subtitle: String

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HoblyEyebrow(text: eyebrow)
            Text(title)
                .font(HoblyStyle.title(38))
                .tracking(-0.7)
                .foregroundStyle(HoblyStyle.orange)
                .fixedSize(horizontal: false, vertical: true)
            Text(subtitle)
                .font(HoblyStyle.body(15))
                .foregroundStyle(HoblyStyle.muted)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct HoblyPhoto: View {
    let name: String
    var height: CGFloat = 200
    var radius: CGFloat = 24

    var body: some View {
        GeometryReader { geo in
            Image(name)
                .resizable()
                .scaledToFill()
                .frame(width: geo.size.width, height: geo.size.height)
                .clipped()
        }
        .frame(height: height)
        .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
    }
}

struct HoblyCard<Content: View>: View {
    @ViewBuilder let content: Content
    var body: some View {
        content
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.white.opacity(0.74), in: RoundedRectangle(cornerRadius: 24))
            .overlay(RoundedRectangle(cornerRadius: 24).strokeBorder(HoblyStyle.line, lineWidth: 1))
    }
}

struct HoblyBack: View {
    let title: String
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        Button { dismiss() } label: {
            Label(title, systemImage: "arrow.left")
                .font(HoblyStyle.medium(14))
                .foregroundStyle(HoblyStyle.deepOrange)
        }
        .buttonStyle(.plain)
    }
}

struct HoblyEmpty: View {
    let icon: String
    let title: String
    let message: String
    var body: some View {
        VStack(spacing: 12) {
            Image(systemName: icon).font(.system(size: 32, weight: .light)).foregroundStyle(HoblyStyle.orange)
            Text(title).font(HoblyStyle.heading(22)).foregroundStyle(HoblyStyle.ink)
            Text(message).font(HoblyStyle.body(14)).foregroundStyle(HoblyStyle.muted).multilineTextAlignment(.center)
        }
        .padding(28)
        .frame(maxWidth: .infinity)
        .background(.white.opacity(0.75), in: RoundedRectangle(cornerRadius: 24))
    }
}

struct HoblyActivityCard: View {
    let activity: HoblyActivity
    var compact = false
    var body: some View {
        NavigationLink(value: HoblyRoute.activity(activity.id)) {
            VStack(alignment: .leading, spacing: 0) {
                HoblyPhoto(name: activity.image, height: compact ? 130 : 176, radius: 0)
                VStack(alignment: .leading, spacing: 7) {
                    Text(HoblyCategory.find(activity.category)?.name.uppercased() ?? activity.category.uppercased())
                        .font(HoblyStyle.bold(10)).tracking(1).foregroundStyle(HoblyStyle.deepOrange)
                    Text(activity.title)
                        .font(HoblyStyle.heading(compact ? 17 : 20))
                        .foregroundStyle(HoblyStyle.ink)
                        .lineLimit(2)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    HStack {
                        Image(systemName: "mappin")
                        Text(activity.district)
                        Spacer()
                        Text(HoblyFormat.money(activity.price)).font(HoblyStyle.bold(14)).foregroundStyle(HoblyStyle.ink)
                    }
                    .font(HoblyStyle.body(12))
                    .foregroundStyle(HoblyStyle.muted)
                }
                .padding(13)
            }
            .background(.white, in: RoundedRectangle(cornerRadius: 20))
            .clipShape(RoundedRectangle(cornerRadius: 20))
            .overlay(RoundedRectangle(cornerRadius: 20).strokeBorder(HoblyStyle.line, lineWidth: 1))
        }
        .buttonStyle(.plain)
    }
}

struct HoblyCrewCard: View {
    let crew: HoblyCrew
    var body: some View {
        NavigationLink(value: HoblyRoute.crew(crew.id)) {
            VStack(alignment: .leading, spacing: 0) {
                HoblyPhoto(name: crew.image, height: 170, radius: 0)
                VStack(alignment: .leading, spacing: 7) {
                    Text(crew.title).font(HoblyStyle.heading(21)).foregroundStyle(HoblyStyle.ink)
                    Text("\(crew.district) · \(HoblyFormat.date(crew.date, short: true)) · \(max(0, crew.capacity - crew.members.count)) spots")
                        .font(HoblyStyle.body(13)).foregroundStyle(HoblyStyle.muted)
                }.padding(16)
            }
            .background(.white, in: RoundedRectangle(cornerRadius: 22))
            .clipShape(RoundedRectangle(cornerRadius: 22))
            .overlay(RoundedRectangle(cornerRadius: 22).strokeBorder(HoblyStyle.line, lineWidth: 1))
        }
        .buttonStyle(.plain)
    }
}
