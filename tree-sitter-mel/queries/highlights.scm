; Highlight queries for MEL.
; Every node name here must exist in tree-sitter-mel/src/node-types.json,
; one bad name and Zed drops the whole file. tree-sitter test checks them.

(comment) @comment

[
  "if"
  "else"
  "for"
  "in"
  "while"
  "do"
  "switch"
  "case"
  "default"
  "break"
  "continue"
  "return"
] @keyword

[
  "proc"
  "global"
] @keyword

(type) @type.builtin

; Literals
(number) @number
(string) @string
(escape_sequence) @string.escape
(boolean) @boolean

; Variables
(variable) @variable
(parameter name: (variable) @variable.parameter)
(member_expression property: (identifier) @property)

; Procs, function calls and commands
(proc_definition name: (identifier) @function)
(function_call function: (identifier) @function)
(command name: (identifier) @function)

; Command arguments, e.g. polySphere -r 2 -n ball
(flag) @attribute
(object_name) @string.special

; Operators
[
  "=" "+=" "-=" "*=" "/="
  "+" "-" "*" "/" "%" "^"
  "<" ">" "<=" ">=" "==" "!="
  "&&" "||" "!"
  "++" "--"
  "?" ":"
] @operator

; Punctuation
[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "<<"
  ">>"
  "`"
] @punctuation.bracket

[
  ";"
  ","
] @punctuation.delimiter
