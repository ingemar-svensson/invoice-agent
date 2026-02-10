'use client';

import { useEffect, useState, use } from 'react';
import {
  Box,
  Text,
  VStack,
  HStack,
  Flex,
  Link as ChakraLink,
} from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { InvoicePreview } from '@/components/InvoicePreview';
import { api } from '@/lib/api';

const statusStyles: Record<string, { bg: string; color: string }> = {
  draft: { bg: '#f5f5f5', color: '#666' },
  sent: { bg: '#f3f0ff', color: '#7c3aed' },
  paid: { bg: '#f0fdf4', color: '#16a34a' },
  void: { bg: '#fef2f2', color: '#dc2626' },
};

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ invoiceId: string }>;
}) {
  const { invoiceId } = use(params);
  const router = useRouter();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getInvoice(invoiceId)
      .then(setInvoice)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [invoiceId]);

  if (loading) {
    return (
      <AppShell>
        <Text fontSize="13px" color="#999">Loading...</Text>
      </AppShell>
    );
  }

  if (!invoice) {
    return (
      <AppShell>
        <Text fontSize="13px" color="#dc2626">Invoice not found</Text>
      </AppShell>
    );
  }

  const style = statusStyles[invoice.status] || statusStyles.draft;

  return (
    <AppShell>
      <Box
        as="button"
        onClick={() => router.push('/dashboard')}
        fontSize="12px"
        color="#999"
        mb={5}
        cursor="pointer"
        bg="transparent"
        border="none"
        _hover={{ color: '#111' }}
        transition="color 0.15s"
        p={0}
      >
        &larr; Back
      </Box>

      <Flex gap={6} alignItems="flex-start">
        {/* Left: Info */}
        <Box w="340px" flexShrink={0}>
          <Box bg="white" borderRadius="10px" border="1px solid #eee" p={5}>
            <Flex justifyContent="space-between" alignItems="center" mb={5}>
              <Text fontSize="16px" fontWeight="600" letterSpacing="-0.01em">
                {invoice.invoiceNumber || 'Draft'}
              </Text>
              <Text
                fontSize="11px"
                fontWeight="500"
                px={2}
                py="2px"
                borderRadius="4px"
                bg={style.bg}
                color={style.color}
              >
                {invoice.status}
              </Text>
            </Flex>

            <VStack gap={3} align="stretch">
              <InfoRow label="Customer" value={invoice.customer?.name} />
              <InfoRow label="Email" value={invoice.customer?.email} />
              <InfoRow
                label="Total"
                value={
                  invoice.totals?.total != null
                    ? `${invoice.totals.total.toLocaleString('sv-SE', { minimumFractionDigits: 2 })} ${invoice.currency}`
                    : undefined
                }
                bold
              />
              <InfoRow label="Issue date" value={invoice.issueDate} />
              <InfoRow label="Due date" value={invoice.dueDate} />
              {invoice.sentAt && (
                <InfoRow
                  label="Sent"
                  value={new Date(invoice.sentAt).toLocaleDateString()}
                />
              )}
            </VStack>

            {/* Links */}
            {(invoice.rendered?.pdfUrl || invoice.payment?.card?.url) && (
              <VStack gap={2} align="stretch" mt={5} pt={4} borderTopWidth="1px" borderColor="#f0f0f0">
                {invoice.rendered?.pdfUrl && (
                  <ChakraLink
                    href={invoice.rendered.pdfUrl}
                    target="_blank"
                    fontSize="12px"
                    color="#7c3aed"
                    _hover={{ color: '#6d28d9' }}
                  >
                    Download PDF
                  </ChakraLink>
                )}
                {invoice.payment?.card?.url && (
                  <ChakraLink
                    href={invoice.payment.card.url}
                    target="_blank"
                    fontSize="12px"
                    color="#7c3aed"
                    _hover={{ color: '#6d28d9' }}
                  >
                    Payment link
                  </ChakraLink>
                )}
              </VStack>
            )}

            {/* Bank details */}
            {invoice.payment?.bank && (
              <Box mt={4} pt={4} borderTopWidth="1px" borderColor="#f0f0f0">
                <Text fontSize="11px" fontWeight="500" color="#999" mb={2}>
                  Bank transfer
                </Text>
                <VStack gap={1} align="stretch" fontSize="12px" color="#555">
                  <Text>{invoice.payment.bank.accountHolder}</Text>
                  <Text fontFeatureSettings="'tnum'">{invoice.payment.bank.iban}</Text>
                  {invoice.payment.bank.bic && (
                    <Text>{invoice.payment.bank.bic}</Text>
                  )}
                  <Text>Ref: {invoice.payment.bank.reference}</Text>
                </VStack>
              </Box>
            )}
          </Box>
        </Box>

        {/* Right: Preview */}
        <Box flex="1" minW={0}>
          {invoice.rendered?.html ? (
            <InvoicePreview html={invoice.rendered.html} />
          ) : (
            <Box
              bg="white"
              borderRadius="10px"
              border="1px solid #eee"
              minH="400px"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <Text fontSize="12px" color="#ccc">
                No preview available
              </Text>
            </Box>
          )}
        </Box>
      </Flex>
    </AppShell>
  );
}

function InfoRow({
  label,
  value,
  bold,
}: {
  label: string;
  value?: string;
  bold?: boolean;
}) {
  return (
    <Flex justifyContent="space-between" alignItems="baseline">
      <Text fontSize="12px" color="#999">
        {label}
      </Text>
      <Text
        fontSize="13px"
        color={value ? '#111' : '#ccc'}
        fontWeight={bold ? '600' : '400'}
        fontFeatureSettings="'tnum'"
      >
        {value || '—'}
      </Text>
    </Flex>
  );
}
