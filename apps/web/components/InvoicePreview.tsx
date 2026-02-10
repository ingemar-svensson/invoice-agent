'use client';

import { Box, Text } from '@chakra-ui/react';

interface InvoicePreviewProps {
  html: string;
}

export function InvoicePreview({ html }: InvoicePreviewProps) {
  if (!html) {
    return (
      <Box
        bg="white"
        borderRadius="10px"
        border="1px solid #eee"
        minH="500px"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        <Text fontSize="12px" color="#ccc">
          Preview
        </Text>
      </Box>
    );
  }

  return (
    <Box
      bg="white"
      borderRadius="10px"
      border="1px solid #eee"
      overflow="hidden"
      boxShadow="0 1px 3px rgba(0,0,0,0.04)"
    >
      <iframe
        srcDoc={html}
        style={{
          width: '100%',
          minHeight: '700px',
          border: 'none',
          display: 'block',
        }}
        title="Invoice Preview"
      />
    </Box>
  );
}
