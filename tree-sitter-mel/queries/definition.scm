(proc_definition
  name: (identifier) @name) @definition.function

(function_call
  function: (identifier) @name) @reference.call

(command
  name: (identifier) @name) @reference.call
