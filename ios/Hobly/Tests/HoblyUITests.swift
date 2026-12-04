import XCTest

final class HoblyUITests: XCTestCase {
    func testNativeTabsSwitchWithoutWebPages() {
        let app = XCUIApplication()
        app.launch()

        XCTAssertEqual(app.webViews.count, 0)
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", "Turn curiosity")).firstMatch.waitForExistence(timeout: 5))

        app.buttons["tab-discover"].tap()
        XCTAssertTrue(app.staticTexts["Explore hobbies."].waitForExistence(timeout: 2))
        XCTAssertEqual(app.webViews.count, 0)

        app.buttons["tab-bundles"].tap()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", "Choose a hobby")).firstMatch.waitForExistence(timeout: 2))

        app.buttons["tab-home"].tap()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", "Turn curiosity")).firstMatch.waitForExistence(timeout: 2))
        XCTAssertEqual(app.webViews.count, 0)
    }
}
