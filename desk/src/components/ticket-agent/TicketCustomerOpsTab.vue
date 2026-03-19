<template>
  <div class="h-full overflow-y-auto px-5 py-3">
    <!-- Loading -->
    <div v-if="loading" class="text-sm text-ink-gray-4">
      Loading customer context...
    </div>

    <!-- No customer identified -->
    <div
      v-else-if="!customerData"
      class="text-sm text-ink-gray-4"
    >
      No customer context available for this ticket
    </div>

    <template v-else>
      <!-- Organization header -->
      <div v-if="customerData.organization" class="mb-4">
        <div class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-1">
          Customer
        </div>
        <a
          v-if="customerData.organization.route_info?.app_route"
          :href="customerData.organization.route_info.app_route"
          class="text-base font-semibold text-ink-gray-9 hover:text-blue-600 transition-colors"
        >
          {{ customerData.organization.organization_name }}
        </a>
        <div v-else class="text-base font-semibold text-ink-gray-9">
          {{ customerData.organization.organization_name }}
        </div>
        <div v-if="customerData.organization.industry" class="text-xs text-ink-gray-4 mt-0.5">
          {{ customerData.organization.industry }}
        </div>
      </div>

      <!-- Health badge -->
      <div v-if="customerData.health" class="mb-4">
        <div
          class="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium"
          :class="healthClass"
        >
          <span class="w-1.5 h-1.5 rounded-full" :class="healthDotClass" />
          {{ customerData.health.summary }}
          <span class="text-ink-gray-5 font-normal">· Score {{ customerData.health.score }}</span>
        </div>
        <div v-if="customerData.health.risk_factors.length" class="mt-1.5 space-y-0.5">
          <div
            v-for="(rf, i) in customerData.health.risk_factors"
            :key="i"
            class="text-[11px] text-red-600"
          >
            ⚠ {{ rf }}
          </div>
        </div>
      </div>

      <!-- Counts summary -->
      <div v-if="customerData.counts" class="mb-4 flex flex-wrap gap-2">
        <span
          v-for="(count, label) in visibleCounts"
          :key="label"
          class="text-[11px] px-1.5 py-0.5 rounded bg-surface-gray-2 text-ink-gray-5"
        >
          {{ count }} {{ label }}
        </span>
      </div>

      <!-- Open Tickets -->
      <SectionList
        v-if="openTickets.length"
        title="Open Tickets"
        :items="openTickets"
      />

      <!-- Active Tasks -->
      <SectionList
        v-if="activeTasks.length"
        title="Active Tasks"
        :items="activeTasks"
      />

      <!-- Deals -->
      <SectionList
        v-if="customerData.deals?.length"
        title="Deals"
        :items="dealItems"
      />

      <!-- Epics -->
      <SectionList
        v-if="customerData.epics?.length"
        title="Delivery Epics"
        :items="epicItems"
      />

      <!-- Recent Activity -->
      <div v-if="customerData.activity?.length" class="mb-4">
        <h3 class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-2">
          Recent Activity
        </h3>
        <div class="space-y-1.5">
          <div
            v-for="evt in customerData.activity.slice(0, 8)"
            :key="evt.log_name"
            class="flex gap-2 items-start"
          >
            <div class="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 bg-blue-400" />
            <div class="min-w-0 flex-1">
              <div class="text-sm text-ink-gray-7 leading-snug">{{ evt.label }}</div>
              <div class="text-[11px] text-ink-gray-4 mt-0.5">
                {{ evt.target_doctype }} {{ evt.target_name }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { TicketSymbol } from "@/types";
import { createResource } from "frappe-ui";
import { computed, inject, watch, ref } from "vue";

// --- Inline SectionList component ---
const SectionList = {
  props: {
    title: String,
    items: Array,
  },
  template: `
    <div class="mb-4">
      <h3 class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-2">
        {{ title }}
      </h3>
      <div class="space-y-1.5">
        <a
          v-for="item in items"
          :key="item.key"
          :href="item.href || '#'"
          class="block rounded border border-outline-gray-2 px-2.5 py-2 hover:border-outline-gray-3 hover:shadow-sm transition-all"
        >
          <div class="flex items-center gap-1.5 mb-0.5">
            <span class="text-[10px] font-medium text-ink-gray-4 uppercase">
              {{ item.typeLabel }}
            </span>
            <span
              v-if="item.status"
              class="text-[10px] px-1 rounded bg-surface-gray-2 text-ink-gray-5"
            >
              {{ item.status }}
            </span>
            <span
              v-if="item.priority"
              class="text-[10px] px-1 rounded"
              :class="item.priority === 'Urgent' || item.priority === 'High' ? 'bg-red-50 text-red-600' : 'bg-surface-gray-2 text-ink-gray-5'"
            >
              {{ item.priority }}
            </span>
          </div>
          <div class="text-sm text-ink-gray-8 truncate">{{ item.title }}</div>
        </a>
      </div>
    </div>
  `,
};

const ticket = inject(TicketSymbol);

const loading = ref(false);
const customerData = ref(null as any);

const FRIENDLY: Record<string, string> = {
  "GP Task": "Task",
  "HD Ticket": "Ticket",
  "CRM Deal": "Deal",
  "OM Epic": "Epic",
  "Wiki Page": "Doc",
  "CRM Organization": "Organization",
};

function friendly(dt: string) {
  return FRIENDLY[dt] || dt;
}

function toHref(routeInfo: any) {
  if (!routeInfo) return "#";
  return routeInfo.app_route || "#";
}

function toItem(r: any) {
  return {
    key: `${r.doctype}::${r.name}`,
    title: r.title || r.subject || r.name,
    typeLabel: friendly(r.doctype),
    status: r.status || null,
    priority: r.priority || null,
    href: toHref(r.route_info),
  };
}

const openTickets = computed(() => {
  if (!customerData.value?.tickets) return [];
  return customerData.value.tickets
    .filter((t: any) => t.status !== "Resolved" && t.status !== "Closed")
    .map(toItem);
});

const activeTasks = computed(() => {
  if (!customerData.value?.tasks) return [];
  return customerData.value.tasks
    .filter((t: any) => t.status !== "Done" && t.status !== "Cancelled")
    .map(toItem);
});

const dealItems = computed(() => {
  if (!customerData.value?.deals) return [];
  return customerData.value.deals.map(toItem);
});

const epicItems = computed(() => {
  if (!customerData.value?.epics) return [];
  return customerData.value.epics.map(toItem);
});

const visibleCounts = computed(() => {
  const c = customerData.value?.counts;
  if (!c) return {};
  const out: Record<string, number> = {};
  if (c.tickets) out["tickets"] = c.tickets;
  if (c.tasks) out["tasks"] = c.tasks;
  if (c.epics) out["epics"] = c.epics;
  if (c.deals) out["deals"] = c.deals;
  if (c.docs) out["docs"] = c.docs;
  return out;
});

const healthClass = computed(() => {
  const s = customerData.value?.health?.summary;
  if (s === "At Risk") return "bg-red-50 text-red-700";
  if (s === "Needs Attention") return "bg-yellow-50 text-yellow-700";
  return "bg-green-50 text-green-700";
});

const healthDotClass = computed(() => {
  const s = customerData.value?.health?.summary;
  if (s === "At Risk") return "bg-red-500";
  if (s === "Needs Attention") return "bg-yellow-500";
  return "bg-green-500";
});

// Fetch customer data when ticket loads
const commandCenterResource = createResource({
  url: "ops_maturity.customer_command_center.get_customer_command_center",
  auto: false,
});

// Try to find the CRM Organization for this ticket's contact
const orgLookupResource = createResource({
  url: "frappe.client.get_list",
  auto: false,
});

watch(
  () => ticket.value?.doc?.name,
  async (ticketName) => {
    customerData.value = null;
    if (!ticketName) return;

    const contact = ticket.value?.doc?.contact;
    if (!contact) return;

    loading.value = true;
    try {
      await orgLookupResource.fetch({
        params: {
          doctype: "Dynamic Link",
          filters: {
            link_doctype: "CRM Organization",
            parenttype: "Contact",
            parent: contact,
          },
          fields: ["link_name"],
          limit_page_length: 1,
        },
      });
      const orgName = orgLookupResource.data?.[0]?.link_name;
      if (orgName) {
        await commandCenterResource.fetch({
          params: { organization: orgName },
        });
        customerData.value = commandCenterResource.data;
      }
    } catch (e) {
      // silently fail — customer context is optional
      console.debug("Customer context lookup failed:", e);
    } finally {
      loading.value = false;
    }
  },
  { immediate: true }
);
</script>
