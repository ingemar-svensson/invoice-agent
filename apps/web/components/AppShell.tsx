'use client';

import { Box, Flex, Text, HStack, Link as ChakraLink } from '@chakra-ui/react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Templates', href: '/templates' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <Box minH="100vh" bg="#fafafa">
      {/* Nav */}
      <Flex
        as="nav"
        bg="white"
        borderBottomWidth="1px"
        borderColor="#eee"
        px={8}
        h="48px"
        alignItems="center"
        justifyContent="space-between"
      >
        <HStack gap={10}>
          <ChakraLink asChild _hover={{ textDecoration: 'none' }}>
            <NextLink href="/dashboard">
              <Text
                fontSize="13px"
                fontWeight="600"
                letterSpacing="-0.02em"
                color="#111"
              >
                invoice<Text as="span" color="#7c3aed">.</Text>agent
              </Text>
            </NextLink>
          </ChakraLink>
          <HStack gap={6}>
            {navItems.map((item) => (
              <ChakraLink
                key={item.href}
                asChild
                fontSize="13px"
                fontWeight={pathname.startsWith(item.href) ? '500' : '400'}
                color={pathname.startsWith(item.href) ? '#111' : '#888'}
                _hover={{ color: '#111' }}
                transition="color 0.15s"
              >
                <NextLink href={item.href}>{item.label}</NextLink>
              </ChakraLink>
            ))}
          </HStack>
        </HStack>
      </Flex>

      {/* Content */}
      <Box maxW="1280px" mx="auto" px={8} py={6}>
        {children}
      </Box>
    </Box>
  );
}
