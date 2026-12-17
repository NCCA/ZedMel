/**
 * @file A parser for the Maya Mel Language
 * @author Jon Macey <jmacey@bournemouth.ac.uk>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// operator precedence, lowest first, roughly the same as C
const PREC = {
  assign: 1,
  ternary: 2,
  or: 3,
  and: 4,
  equality: 5,
  relational: 6,
  additive: 7,
  multiplicative: 8,
  unary: 9,
  cast: 10,
  postfix: 11,
  call: 12,
};

const TYPES = ["int", "float", "string", "vector", "matrix"];

/**
 * one or more rules separated by commas
 * @param {RuleOrLiteral} rule
 */
const commaSep1 = (rule) => seq(rule, repeat(seq(",", rule)));

/**
 * zero or more rules separated by commas
 * @param {RuleOrLiteral} rule
 */
const commaSep = (rule) => optional(commaSep1(rule));

module.exports = grammar({
  name: "mel",

  word: ($) => $.identifier,

  extras: ($) => [$.comment, /\s/],

  conflicts: ($) => [
    [$.block, $.array_literal],
    [$.function_call, $.parenthesized_expression],
  ],

  supertypes: ($) => [$._statement, $._expression],

  rules: {
    source_file: ($) => repeat($._statement),

    _statement: ($) =>
      choice(
        $.variable_declaration,
        $.proc_definition,
        $.expression_statement,
        $.command_statement,
        $.block,
        $.if_statement,
        $.switch_statement,
        $.while_statement,
        $.do_while_statement,
        $.for_statement,
        $.for_in_statement,
        $.break_statement,
        $.continue_statement,
        $.return_statement,
        $.empty_statement,
      ),

    comment: (_) =>
      token(
        choice(seq("//", /[^\n]*/), seq("/*", /[^*]*\*+([^/*][^*]*\*+)*/, "/")),
      ),

    empty_statement: (_) => ";",

    block: ($) => prec.dynamic(1, seq("{", repeat($._statement), "}")),

    // ---------------------------------------------------------------------
    // declarations
    // ---------------------------------------------------------------------

    type: (_) => choice(...TYPES),

    variable_declaration: ($) =>
      seq(
        optional("global"),
        $.type,
        commaSep1($.variable_declarator),
        ";",
      ),

    variable_declarator: ($) =>
      seq(
        field("name", $.variable),
        repeat($.array_size),
        optional(seq("=", field("value", $._expression))),
      ),

    array_size: ($) => seq("[", optional($._expression), "]"),

    proc_definition: ($) =>
      seq(
        optional("global"),
        "proc",
        optional(field("return_type", $.return_type)),
        field("name", $.identifier),
        field("parameters", $.parameter_list),
        field("body", $.block),
      ),

    return_type: ($) => seq($.type, optional(seq("[", "]"))),

    parameter_list: ($) => seq("(", commaSep($.parameter), ")"),

    parameter: ($) =>
      seq($.type, field("name", $.variable), optional(seq("[", "]"))),

    // ---------------------------------------------------------------------
    // commands, e.g. polySphere -r 2 -n "ball";
    // ---------------------------------------------------------------------

    command_statement: ($) => seq($.command, ";"),

    command: ($) =>
      prec.right(
        seq(
          field("name", $.identifier),
          repeat(choice($._command_argument, $.command_substitution)),
        ),
      ),

    // a backquoted command can't nest another backquote, so it gets its own
    // rule, otherwise the closing ` would start a new substitution
    _substituted_command: ($) =>
      prec.right(
        seq(field("name", $.identifier), repeat($._command_argument)),
      ),

    _command_argument: ($) =>
      choice(
        $.flag,
        // plain words like ball or right come out of the lexer as
        // identifiers because of keyword extraction
        alias($.identifier, $.object_name),
        $.variable,
        $.subscript_expression,
        $.member_expression,
        $.number,
        $.negative_number,
        $.string,
        $.boolean,
        $.vector_literal,
        $.array_literal,
        $.parenthesized_expression,
        $.object_name,
      ),

    // Maya's own scripts sometimes put a space after the - (formLayout - e)
    flag: ($) =>
      choice(
        token(seq("-", /[A-Za-z][A-Za-z0-9_]*/)),
        seq("-", alias($.identifier, $.flag_name)),
      ),

    negative_number: ($) => seq("-", $.number),

    // unquoted node and attribute names with a separator in them, e.g.
    // pCube1.tx |group|ball pCube* .. Plain words like ball are lexed as an
    // identifier and aliased, which also lets true and on stay booleans.
    object_name: (_) =>
      token(/([A-Za-z_][A-Za-z0-9_]*)?[|:*.][A-Za-z0-9_|:*.\[\]]*/),

    // `ls -sl`
    command_substitution: ($) =>
      seq("`", alias($._substituted_command, $.command), "`"),

    // ---------------------------------------------------------------------
    // statements
    // ---------------------------------------------------------------------

    expression_statement: ($) => seq($._expression, ";"),

    if_statement: ($) =>
      prec.right(
        seq(
          "if",
          field("condition", $.parenthesized_expression),
          field("consequence", $._statement),
          optional(seq("else", field("alternative", $._statement))),
        ),
      ),

    switch_statement: ($) =>
      seq(
        "switch",
        field("value", $.parenthesized_expression),
        "{",
        repeat($.switch_case),
        "}",
      ),

    switch_case: ($) =>
      prec.right(
        seq(
          choice(seq("case", field("value", $._expression)), "default"),
          ":",
          repeat($._statement),
        ),
      ),

    while_statement: ($) =>
      seq(
        "while",
        field("condition", $.parenthesized_expression),
        field("body", $._statement),
      ),

    do_while_statement: ($) =>
      seq(
        "do",
        field("body", $._statement),
        "while",
        field("condition", $.parenthesized_expression),
        ";",
      ),

    for_statement: ($) =>
      seq(
        "for",
        "(",
        field("initializer", optional(commaSep1($._expression))),
        ";",
        field("condition", optional($._expression)),
        ";",
        field("update", optional(commaSep1($._expression))),
        ")",
        field("body", $._statement),
      ),

    for_in_statement: ($) =>
      seq(
        "for",
        "(",
        field("element", choice($.variable, $.subscript_expression)),
        "in",
        field("array", $._expression),
        ")",
        field("body", $._statement),
      ),

    break_statement: (_) => seq("break", ";"),

    continue_statement: (_) => seq("continue", ";"),

    return_statement: ($) => seq("return", optional($._expression), ";"),

    // ---------------------------------------------------------------------
    // expressions
    // ---------------------------------------------------------------------

    _expression: ($) =>
      choice(
        $.assignment_expression,
        $.ternary_expression,
        $.binary_expression,
        $.unary_expression,
        $.update_expression,
        $.cast_expression,
        $._primary_expression,
      ),

    _primary_expression: ($) =>
      choice(
        $.variable,
        $.subscript_expression,
        $.member_expression,
        $.function_call,
        $.command_substitution,
        $.parenthesized_expression,
        $.number,
        $.string,
        $.boolean,
        $.vector_literal,
        $.array_literal,
      ),

    _lvalue: ($) =>
      choice($.variable, $.subscript_expression, $.member_expression),

    assignment_expression: ($) =>
      prec.right(
        PREC.assign,
        seq(
          field("left", $._lvalue),
          field("operator", choice("=", "+=", "-=", "*=", "/=")),
          field("right", $._expression),
        ),
      ),

    ternary_expression: ($) =>
      prec.right(
        PREC.ternary,
        seq(
          field("condition", $._expression),
          "?",
          field("consequence", $._expression),
          ":",
          field("alternative", $._expression),
        ),
      ),

    binary_expression: ($) => {
      const table = [
        [PREC.or, "||"],
        [PREC.and, "&&"],
        [PREC.equality, choice("==", "!=")],
        [PREC.relational, choice("<", ">", "<=", ">=")],
        [PREC.additive, choice("+", "-")],
        // ^ is the vector cross product
        [PREC.multiplicative, choice("*", "/", "%", "^")],
      ];
      return choice(
        ...table.map(([p, op]) =>
          prec.left(
            /** @type {number} */ (p),
            seq(
              field("left", $._expression),
              field("operator", /** @type {RuleOrLiteral} */ (op)),
              field("right", $._expression),
            ),
          ),
        ),
      );
    },

    unary_expression: ($) =>
      prec(
        PREC.unary,
        seq(
          field("operator", choice("-", "+", "!")),
          field("argument", $._expression),
        ),
      ),

    update_expression: ($) =>
      choice(
        prec(PREC.unary, seq(choice("++", "--"), field("argument", $._lvalue))),
        prec(
          PREC.postfix,
          seq(field("argument", $._lvalue), choice("++", "--")),
        ),
      ),

    // (float)$x or float($x)
    cast_expression: ($) =>
      choice(
        prec(PREC.cast, seq("(", $.type, ")", field("value", $._expression))),
        seq($.type, "(", field("value", $._expression), ")"),
      ),

    subscript_expression: ($) =>
      prec(
        PREC.postfix,
        seq(
          field("array", choice($.variable, $.subscript_expression)),
          "[",
          field("index", $._expression),
          "]",
        ),
      ),

    // vector components $v.x
    member_expression: ($) =>
      prec(
        PREC.postfix,
        seq(
          field(
            "object",
            choice($.variable, $.subscript_expression, $.parenthesized_expression),
          ),
          token.immediate("."),
          field(
            "property",
            alias(token.immediate(/[A-Za-z_][A-Za-z0-9_]*/), $.identifier),
          ),
        ),
      ),

    // foo($a) and foo ($a) are both calls, but foo ($a) bar; is a command
    // with a bracketed argument, so the parser has to try both
    function_call: ($) =>
      prec.dynamic(
        1,
        seq(
          field("function", $.identifier),
          "(",
          field("arguments", commaSep($._expression)),
          ")",
        ),
      ),

    parenthesized_expression: ($) => seq("(", $._expression, ")"),

    // <<1, 2, 3>> or a matrix <<1, 2; 3, 4>>
    vector_literal: ($) =>
      seq(
        "<<",
        commaSep1($._expression),
        repeat(seq(";", commaSep1($._expression))),
        optional(";"),
        ">>",
      ),

    // {"a", "b"}
    array_literal: ($) => seq("{", commaSep($._expression), optional(","), "}"),

    // ---------------------------------------------------------------------
    // terminals
    // ---------------------------------------------------------------------

    variable: (_) => token(seq("$", /[A-Za-z_][A-Za-z0-9_]*/)),

    // prec 1 so .5 is a number rather than an object name
    number: (_) =>
      token(
        prec(
          1,
          choice(
          /0[xX][0-9a-fA-F]+/,
          /\d+\.\d*([eE][+-]?\d+)?/,
          /\.\d+([eE][+-]?\d+)?/,
          /\d+([eE][+-]?\d+)?/,
          ),
        ),
      ),

    string: ($) =>
      seq(
        '"',
        repeat(choice($.string_content, $.escape_sequence)),
        token.immediate('"'),
      ),

    string_content: (_) => token.immediate(prec(1, /[^"\\]+/)),

    escape_sequence: (_) => token.immediate(/\\(.|\n)/),

    boolean: (_) => choice("true", "false", "on", "off", "yes", "no"),

    identifier: (_) => /[A-Za-z_][A-Za-z0-9_]*/,
  },
});
