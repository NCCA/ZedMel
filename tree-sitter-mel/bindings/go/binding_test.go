package tree_sitter_mel_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_mel "github.com/tree-sitter/tree-sitter-mel/bindings/go"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_mel.Language())
	if language == nil {
		t.Errorf("Error loading Mel grammar")
	}
}
