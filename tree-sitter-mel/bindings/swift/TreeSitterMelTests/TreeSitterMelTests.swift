import XCTest
import SwiftTreeSitter
import TreeSitterMel

final class TreeSitterMelTests: XCTestCase {
    func testCanLoadGrammar() throws {
        let parser = Parser()
        let language = Language(language: tree_sitter_mel())
        XCTAssertNoThrow(try parser.setLanguage(language),
                         "Error loading Mel grammar")
    }
}
