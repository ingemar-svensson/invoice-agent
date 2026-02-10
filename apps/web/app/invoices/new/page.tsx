'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { ChatMessageList, type ChatMessage } from '@/components/ChatMessageList';
import { ChatInput } from '@/components/ChatInput';
import { InvoicePreview } from '@/components/InvoicePreview';
import { ReviewPanel } from '@/components/ReviewPanel';
import { api } from '@/lib/api';

export default function NewInvoicePage() {
  const router = useRouter();
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [draft, setDraft] = useState<any>({});
  const [template, setTemplate] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [missing, setMissing] = useState<string[]>([
    'customer.name',
    'customer.email',
    'lineItems',
  ]);
  const [previewHtml, setPreviewHtml] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const initialized = useRef(false);

  // Initialize: fetch default template + create draft
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    async function init() {
      try {
        const templates = await api.getTemplates();
        const defaultTpl =
          templates.find((t: any) => t.isDefault) || templates[0];
        if (defaultTpl) setTemplate(defaultTpl);

        const invoice = await api.createDraft({
          templateId: defaultTpl?._id,
          locale: 'SE',
          currency: 'SEK',
          paymentPreference: 'both',
          lineItems: [],
        });

        setInvoiceId(invoice._id);
        setDraft(invoice);
      } catch (err) {
        console.error('Failed to initialize:', err);
      }
    }

    init();
  }, []);

  // Render preview
  const refreshPreview = useCallback(
    async (currentDraft: any, currentTemplate: any) => {
      if (!currentTemplate?.renderModel) return;
      try {
        const { html } = await api.renderHtml({
          template: currentTemplate.renderModel,
          invoice: {
            ...currentDraft,
            totals: currentDraft.totals,
            payment: currentDraft.payment,
            invoiceNumber: currentDraft.invoiceNumber,
          },
        });
        setPreviewHtml(html);
      } catch (err) {
        console.error('Preview render failed:', err);
      }
    },
    []
  );

  useEffect(() => {
    if (draft && template) {
      refreshPreview(draft, template);
    }
  }, [draft, template, refreshPreview]);

  // Handle chat
  const handleSendMessage = async (message: string) => {
    if (!invoiceId) return;

    setMessages((prev) => [...prev, { role: 'user', content: message }]);
    setLoading(true);

    try {
      const agentResponse = await api.agentParse({
        message,
        draft: {
          customer: draft.customer,
          lineItems: draft.lineItems,
          currency: draft.currency,
          issueDate: draft.issueDate,
          dueDate: draft.dueDate,
          dueInDays: draft.dueInDays,
          notes: draft.notes,
          templateId: draft.templateId,
          paymentPreference: draft.paymentPreference,
          locale: draft.locale,
        },
      });

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: agentResponse.assistantMessage },
      ]);

      if (
        agentResponse.invoicePatch &&
        Object.keys(agentResponse.invoicePatch).length > 0
      ) {
        const updated = await api.updateDraft(
          invoiceId,
          agentResponse.invoicePatch
        );
        setDraft(updated);
      }

      setMissing(agentResponse.missingRequiredFields || []);
    } catch (err) {
      console.error('Agent parse failed:', err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Handle send
  const handleSend = async () => {
    if (!invoiceId) return;
    setSending(true);
    try {
      const result = await api.sendInvoice(invoiceId);
      router.push(`/invoices/${result._id}`);
    } catch (err: any) {
      console.error('Send failed:', err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Failed to send: ${err.message || 'Unknown error'}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell>
      <Text fontSize="18px" fontWeight="600" letterSpacing="-0.02em" mb={5}>
        New Invoice
      </Text>

      <Flex gap={5} alignItems="flex-start">
        {/* Left: Chat + Review */}
        <Flex direction="column" w="360px" flexShrink={0} gap={4}>
          {/* Chat */}
          <Box
            bg="white"
            borderRadius="10px"
            border="1px solid #eee"
            display="flex"
            flexDirection="column"
            h="calc(100vh - 260px)"
            minH="400px"
          >
            <Box
              px={5}
              py={3}
              borderBottomWidth="1px"
              borderColor="#eee"
            >
              <Text fontSize="11px" fontWeight="500" color="#999" textTransform="uppercase" letterSpacing="0.05em">
                Chat
              </Text>
            </Box>
            <Box flex="1" overflowY="auto">
              <ChatMessageList messages={messages} />
            </Box>
            <ChatInput
              onSend={handleSendMessage}
              disabled={loading || !invoiceId}
            />
          </Box>

          {/* Review */}
          <Box
            bg="white"
            borderRadius="10px"
            border="1px solid #eee"
            px={5}
            py={4}
          >
            <ReviewPanel
              missing={missing}
              onSend={handleSend}
              sending={sending}
            />
          </Box>
        </Flex>

        {/* Right: Preview */}
        <Box flex="1" minW={0}>
          <InvoicePreview html={previewHtml} />
        </Box>
      </Flex>
    </AppShell>
  );
}
