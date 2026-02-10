'use client';

import { useEffect } from 'react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { PlainTextPlugin } from '@lexical/react/LexicalPlainTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getRoot, type EditorState } from 'lexical';
import { Box } from '@chakra-ui/react';

function SetInitialValuePlugin({ value }: { value: string }) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    editor.update(() => {
      const root = $getRoot();
      if (root.getTextContent() !== value) {
        root.clear();
        const { $createParagraphNode, $createTextNode } = require('lexical');
        const p = $createParagraphNode();
        p.append($createTextNode(value));
        root.append(p);
      }
    });
  }, []); // Only on mount

  return null;
}

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Enter text...',
}: RichTextEditorProps) {
  const initialConfig = {
    namespace: 'RichTextEditor',
    onError: (error: Error) => console.error(error),
  };

  const handleChange = (editorState: EditorState) => {
    editorState.read(() => {
      const root = $getRoot();
      const text = root.getTextContent();
      onChange(text);
    });
  };

  return (
    <Box
      border="1px solid #e5e5e5"
      borderRadius="6px"
      minH="70px"
      px={3}
      py={2}
      bg="white"
      position="relative"
      _focusWithin={{ borderColor: '#7c3aed', boxShadow: '0 0 0 1px rgba(124,58,237,0.15)' }}
      transition="all 0.15s"
    >
      <LexicalComposer initialConfig={initialConfig}>
        <PlainTextPlugin
          contentEditable={
            <ContentEditable
              style={{
                outline: 'none',
                minHeight: '50px',
                fontSize: '13px',
                lineHeight: '1.5',
              }}
            />
          }
          placeholder={
            <Box
              position="absolute"
              top="8px"
              left="12px"
              color="#ccc"
              fontSize="13px"
              pointerEvents="none"
            >
              {placeholder}
            </Box>
          }
          ErrorBoundary={({ children }) => <>{children}</>}
        />
        <OnChangePlugin onChange={handleChange} />
        <SetInitialValuePlugin value={value} />
      </LexicalComposer>
    </Box>
  );
}
