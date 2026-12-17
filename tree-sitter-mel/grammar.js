/**
 * @file A parser for the Maya Mel Language
 * @author Jon Macey <jmacey@bournemouth.ac.uk>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: "mel",

  word: ($) => $.identifier,

  precedences: ($) => [
    [
      "logical_or",
      "logical_and",
      "bitwise_or",
      "bitwise_and",
      "equality",
      "relational",
      "additive",
      "multiplicative",
      "unary",
    ],
    ["statement", "expression"],
    ["function_call", "expression"],
    ["argument", "unary_expression"],
  ],

  rules: {
    source_file: ($) => repeat($.statement),

    statement: ($) =>
      choice(
        $.expression_statement,
        $.variable_declaration,
        $.assignment_statement,
        $.if_statement,
        $.for_statement,
        $.while_statement,
        $.comment,
        $.empty_statement,
        $.block_statement,
      ),

    // Comments
    comment: ($) =>
      token(
        choice(
          seq("//", /[^\n]*/),
          seq("/*", /[^*]*\*+(?:[^/*][^*]*\*+)*/, "*/"),
        ),
      ),

    // Empty statements (semicolon alone)
    empty_statement: ($) => ";",

    // Variable declarations
    variable_declaration: ($) =>
      prec.left(
        seq($.type_specifier, repeat1($.variable_declarator), optional(";")),
      ),

    variable_declarator: ($) =>
      prec.left(seq("$", $.identifier, optional(seq("=", $.expression)))),

    type_specifier: ($) => choice("int", "float", "string", "vector", "matrix"),

    // Assignment statements
    assignment_statement: ($) =>
      prec.left(
        seq(
          "$",
          $.identifier,
          $.assignment_operator,
          $.expression,
          optional(";"),
        ),
      ),

    assignment_operator: ($) => choice("=", "+=", "-=", "*=", "/="),

    // Expressions
    expression_statement: ($) => prec.left(seq($.expression, optional(";"))),

    expression: ($) =>
      choice(
        $.binary_expression,
        $.unary_expression,
        $.variable_reference,
        $.literal,
        $.parenthesized_expression,
        $.function_call,
      ),

    binary_expression: ($) =>
      choice(
        prec.left(
          "multiplicative",
          seq($.expression, choice("*", "/", "%"), $.expression),
        ),
        prec.left(
          "additive",
          seq($.expression, choice("+", "-"), $.expression),
        ),
        prec.left(
          "relational",
          seq($.expression, choice("<", ">", "<=", ">="), $.expression),
        ),
        prec.left(
          "equality",
          seq($.expression, choice("==", "!="), $.expression),
        ),
        prec.left("bitwise_and", seq($.expression, "&", $.expression)),
        prec.left("bitwise_or", seq($.expression, "|", $.expression)),
        prec.left("logical_and", seq($.expression, "&&", $.expression)),
        prec.left("logical_or", seq($.expression, "||", $.expression)),
      ),

    unary_expression: ($) =>
      prec.right("unary", seq($.unary_operator, $.expression)),

    unary_operator: ($) => choice("+", "-", "!", "~"),

    parenthesized_expression: ($) => seq("(", $.expression, ")"),

    // Variable references
    variable_reference: ($) => seq("$", $.identifier),

    // Function calls
    function_call: ($) =>
      prec.left("function_call", seq($.identifier, repeat1($.argument))),

    argument: ($) =>
      prec.left(
        "argument",
        choice(seq("-", $.identifier, $.expression), $.expression),
      ),

    // Block statements
    block_statement: ($) => seq("{", repeat($.statement), "}"),

    // Control structures
    if_statement: ($) =>
      prec.right(
        seq(
          "if",
          "(",
          $.expression,
          ")",
          $.statement,
          optional(seq("else", $.statement)),
        ),
      ),

    for_statement: ($) =>
      seq(
        "for",
        "(",
        optional($.variable_declaration),
        ";",
        optional($.expression),
        ";",
        optional($.expression),
        ")",
        $.statement,
      ),

    while_statement: ($) => seq("while", "(", $.expression, ")", $.statement),

    // Literals
    literal: ($) =>
      choice(
        $.number_literal,
        $.string_literal,
        $.boolean_literal,
        $.vector_literal,
      ),

    number_literal: ($) => /\d+(\.\d+)?/,

    string_literal: ($) =>
      choice(seq('"', /[^"]*/, '"'), seq("'", /[^']*/, "'")),

    boolean_literal: ($) => choice("true", "false", "on", "off"),

    vector_literal: ($) =>
      seq(
        "<<",
        $.number_literal,
        ",",
        $.number_literal,
        ",",
        $.number_literal,
        ">>",
      ),

    // Identifiers
    identifier: ($) => /[a-zA-Z_][a-zA-Z0-9_]*/,
  },

  extras: ($) => [$.comment, /\s/],

  conflicts: ($) => [
    [$.statement, $.expression],
    [$.variable_declarator, $.binary_expression],
    [$.argument, $.unary_operator],
  ],
});
