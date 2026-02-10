'use client';

import { useEffect, useState } from 'react';
import { Box, Text, Flex, HStack, Badge } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { api } from '@/lib/api';

interface InvoiceSummary {
  _id: string;
  invoiceNumber?: string;
  customer: { name?: string };
  totals: { total: number };
  currency: string;
  status: string;
  updatedAt: string;
}

const statusStyles: Record<string, { bg: string; color: string }> = {
  draft: { bg: '#f5f5f5', color: '#666' },
  sent: { bg: '#f3f0ff', color: '#7c3aed' },
  paid: { bg: '#f0fdf4', color: '#16a34a' },
  void: { bg: '#fef2f2', color: '#dc2626' },
};

export default function DashboardPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<InvoiceSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getInvoices()
      .then((data) => setInvoices(data.slice(0, 10)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <Flex justifyContent="space-between" alignItems="center" mb={8}>
        <Text fontSize="18px" fontWeight="600" letterSpacing="-0.02em">
          Invoices
        </Text>
        <Box
          as="button"
          onClick={() => router.push('/invoices/new')}
          bg="#111"
          color="white"
          px={4}
          py="7px"
          borderRadius="6px"
          fontSize="13px"
          fontWeight="500"
          cursor="pointer"
          _hover={{ bg: '#333' }}
          transition="background 0.15s"
        >
          New Invoice
        </Box>
      </Flex>

      {loading ? (
        <Text fontSize="13px" color="#999">
          Loading...
        </Text>
      ) : invoices.length === 0 ? (
        <Box py={16} textAlign="center">
          <Text fontSize="13px" color="#999">
            No invoices yet
          </Text>
          <Text fontSize="12px" color="#ccc" mt={1}>
            Create your first invoice to get started.
          </Text>
        </Box>
      ) : (
        <Box>
          {/* Header */}
          <Flex
            px={4}
            py={2}
            fontSize="11px"
            fontWeight="500"
            color="#999"
            textTransform="uppercase"
            letterSpacing="0.05em"
          >
            <Text flex="1">Number</Text>
            <Text flex="1.5">Customer</Text>
            <Text flex="1" textAlign="right">
              Amount
            </Text>
            <Text flex="0.5" textAlign="right">
              Status
            </Text>
          </Flex>

          {invoices.map((inv, i) => {
            const style = statusStyles[inv.status] || statusStyles.draft;
            return (
              <Flex
                key={inv._id}
                px={4}
                py={3}
                alignItems="center"
                cursor="pointer"
                borderRadius="8px"
                _hover={{ bg: 'white' }}
                transition="background 0.1s"
                onClick={() => router.push(`/invoices/${inv._id}`)}
              >
                <Text flex="1" fontSize="13px" fontWeight="500" color="#111">
                  {inv.invoiceNumber || '—'}
                </Text>
                <Text flex="1.5" fontSize="13px" color="#555">
                  {inv.customer?.name || 'No customer'}
                </Text>
                <Text
                  flex="1"
                  textAlign="right"
                  fontSize="13px"
                  fontWeight="500"
                  fontFeatureSettings="'tnum'"
                >
                  {inv.totals.total.toLocaleString('sv-SE', {
                    minimumFractionDigits: 2,
                  })}{' '}
                  <Text as="span" color="#999" fontWeight="400">
                    {inv.currency}
                  </Text>
                </Text>
                <Flex flex="0.5" justifyContent="flex-end">
                  <Text
                    fontSize="11px"
                    fontWeight="500"
                    px={2}
                    py="2px"
                    borderRadius="4px"
                    bg={style.bg}
                    color={style.color}
                  >
                    {inv.status}
                  </Text>
                </Flex>
              </Flex>
            );
          })}
        </Box>
      )}
    </AppShell>
  );
}
