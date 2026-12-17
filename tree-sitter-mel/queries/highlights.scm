; Highlight queries for MEL.
; Every node name here must exist in tree-sitter-mel/src/node-types.json,
; one bad name and Zed drops the whole file. Check with tree-sitter query.

(comment) @comment

; Keywords and types
[
  "if"
  "else"
  "for"
  "while"
] @keyword

(type_specifier) @type.builtin

; Literals
(number_literal) @number
(string_literal) @string
(boolean_literal) @boolean
(vector_literal) @constant

; Variables, the $ is part of the reference so colour it as well
(variable_reference) @variable
(variable_declarator "$" @variable (identifier) @variable)
(assignment_statement "$" @variable (identifier) @variable)

; Commands and their flags, e.g. polySphere -r 2
(function_call (identifier) @function)
(argument "-" @property (identifier) @property)

; Operators
(assignment_operator) @operator
(unary_operator) @operator
(binary_expression
  [
    "+" "-" "*" "/" "%"
    "<" ">" "<=" ">=" "==" "!="
    "&" "|" "&&" "||"
  ] @operator)

; Punctuation
[
  "("
  ")"
  "{"
  "}"
  "<<"
  ">>"
] @punctuation.bracket

[
  ";"
  ","
] @punctuation.delimiter
