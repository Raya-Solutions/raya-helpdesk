<template>
  <div
    v-if="ticket.doc?.name"
    :data-helpdesk-detail="embedded ? '' : null"
    class="flex min-h-0 flex-1 flex-col"
  >
    <TicketHeader
      :viewers="viewers"
      :embedded="embedded"
      @close="emit('close')"
    />
    <div class="min-h-0 flex flex-1 overflow-hidden">
      <div class="flex-1 flex flex-col overflow-hidden">
        <!-- Tabs & Communication Area -->
        <TicketActivityPanel />
      </div>

      <!-- Sidepanel with Resizer -->
      <TicketSidebar />
    </div>
    <SetContactPhoneModal
      v-model="showPhoneModal"
      :name="ticket.data?.contact?.name"
      @onUpdate="ticket.reload"
    />
  </div>
</template>

<script setup lang="ts">
import TicketActivityPanel from "@/components/ticket-agent/TicketActivityPanel.vue";
import TicketHeader from "@/components/ticket-agent/TicketHeader.vue";
import TicketSidebar from "@/components/ticket-agent/TicketSidebar.vue";
import SetContactPhoneModal from "@/components/ticket/SetContactPhoneModal.vue";
import { useActiveViewers } from "@/composables/realtime";
import { reloadTicket, useTicket } from "@/composables/useTicket";
import { ticketsToNavigate } from "@/composables/useTicketNavigation";
import { globalStore } from "@/stores/globalStore";
import { useTelephonyStore } from "@/stores/telephony";
import {
  ActivitiesSymbol,
  AssigneeSymbol,
  Customizations,
  CustomizationSymbol,
  RecentSimilarTicketsSymbol,
  Resource,
  TicketContactSymbol,
  TicketSymbol,
} from "@/types";
import { createResource, toast, usePageMeta } from "frappe-ui";
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  watch,
} from "vue";
import { useRoute } from "vue-router";
import { showCommentBox, showEmailBox } from "./modalStates";

const telephonyStore = useTelephonyStore();
const { $socket } = globalStore();

const props = withDefaults(
  defineProps<{
    ticketId: string;
    embedded?: boolean;
  }>(),
  {
    embedded: false,
  }
);
const emit = defineEmits<{
  close: [];
}>();
const route = useRoute();
const showPhoneModal = ref(false);
const embedded = computed(() => props.embedded);

const ticketComposable = computed(() => useTicket(props.ticketId));
const ticket = computed(() => ticketComposable.value.ticket);
const customizations: Resource<Customizations> = createResource({
  url: "helpdesk.helpdesk.doctype.hd_ticket.api.get_ticket_customizations",
  cache: ["HD Ticket", "customizations"],
  auto: true,
});

provide(TicketSymbol, ticket);

provide(
  AssigneeSymbol,
  computed(() => ticketComposable.value.assignees)
);
provide(
  TicketContactSymbol,
  computed(() => ticketComposable.value.contact)
);
provide(
  CustomizationSymbol,
  computed(() => customizations)
);
provide(
  RecentSimilarTicketsSymbol,
  computed(() => ticketComposable.value.recentSimilarTickets)
);
provide(
  ActivitiesSymbol,
  computed(() => ticketComposable.value.activities)
);
provide("makeCall", () => {
  if (
    !ticketComposable.value.contact.data?.mobile_no &&
    !ticketComposable.value.contact.data?.phone
  ) {
    showPhoneModal.value = true;
    return;
  }
  telephonyStore.makeCall({
    number:
      ticketComposable.value.contact.data?.phone ||
      ticketComposable.value.contact.data?.mobile_no,
    doctype: "HD Ticket",
    docname: props.ticketId,
  });
});
const viewerComposable = computed(() => useActiveViewers(props.ticketId));
const viewers = computed(
  () => viewerComposable.value.currentViewers[props.ticketId] || []
);

function startViewing(ticketId: string) {
  viewerComposable.value.startViewing(ticketId);
}

function stopViewing(ticketId: string) {
  viewerComposable.value.stopViewing(ticketId);
}

// handling for faster navigation between tickets
watch(
  () => props.ticketId,
  (newTicketId, oldTicketId) => {
    if (!newTicketId || newTicketId === oldTicketId) return;

    if (oldTicketId) stopViewing(String(oldTicketId));
    startViewing(String(newTicketId));

    ticketsToNavigate.update({
      params: {
        ticket: String(newTicketId),
        current_view: route.query.view as string,
      },
    });
    ticketsToNavigate.reload();
    ticket.value.markSeen.reload();
  },
  { immediate: true }
);

type TicketUpdateData = {
  ticket_id: string;
  user: string;
  field: string;
  value: string;
};

onMounted(() => {
  $socket.on("ticket_update", (data: TicketUpdateData) => {
    if (data.ticket_id === ticket.value?.name) {
      // Notify the user about the update
      toast.info(`User ${data.user} updated ${data.field} to ${data.value}`);
    }
  });

  $socket.on("helpdesk:ticket-comment", (data: { ticket_id: string }) => {
    if (data.ticket_id == props.ticketId) {
      ticketComposable.value.activities.reload();
    }
  });

  $socket.on("helpdesk:ticket-update", (data: { ticket_id: string }) => {
    if (data.ticket_id == props.ticketId) {
      reloadTicket(props.ticketId);
    }
  });
});

onBeforeUnmount(() => {
  stopViewing(props.ticketId);
  showEmailBox.value = false;
  showCommentBox.value = false;

  $socket.off("ticket_update");
  $socket.off("helpdesk:ticket-comment");
  $socket.off("helpdesk:ticket-update");
});

usePageMeta(() => {
  if (props.embedded) {
    return {};
  }
  return {
    title: props.ticketId,
  };
});
</script>

<style>
.breadcrumbs button {
  background-color: inherit !important;
  &:hover,
  &:focus {
    background-color: inherit !important;
  }
}
</style>
