<template>
  <Resizer class="flex flex-col justify-between border-l" side="right">
    <TabButtons
      :buttons="tabs"
      v-model="currentTab"
      class="tab-buttons mb-1 px-5 mt-3.5"
    />
    <div class="flex-1 max-h-full">
      <TicketDetailsTab v-if="currentTab === 'details'" />
      <TicketRelatedTab v-else-if="currentTab === 'related'" />
      <TicketCustomerOpsTab v-else-if="currentTab === 'customer'" />
      <TicketContactTab v-else />
    </div>
  </Resizer>
</template>

<script setup lang="ts">
import { TabButtons } from "frappe-ui";
import { ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import Resizer from "../Resizer.vue";
import TicketContactTab from "./TicketContactTab.vue";
import TicketDetailsTab from "./TicketDetailsTab.vue";
import TicketRelatedTab from "./TicketRelatedTab.vue";
import TicketCustomerOpsTab from "./TicketCustomerOpsTab.vue";

const route = useRoute();
const router = useRouter();

const tabs = [
  {
    label: "Details",
    value: "details",
  },
  {
    label: "Contact",
    value: "contact",
  },
  {
    label: "Related",
    value: "related",
  },
  {
    label: "Customer",
    value: "customer",
  },
];

const validTabs = new Set(tabs.map((tab) => tab.value));

function resolveTab(value: unknown) {
  if (typeof value === "string" && validTabs.has(value)) return value;
  return "details";
}

function normalizeQuery(next: Record<string, string | undefined>) {
  const query = {
    ...route.query,
    ...next,
  } as Record<string, string | undefined>;

  Object.keys(query).forEach((key) => {
    if (query[key] === undefined || query[key] === "") {
      delete query[key];
    }
  });

  return query;
}

const currentTab = ref(resolveTab(route.query.opsTab));

watch(
  () => route.query.opsTab,
  (value) => {
    const next = resolveTab(value);
    if (currentTab.value === next) {
      return;
    }
    currentTab.value = next;
  },
  { immediate: true }
);

watch(currentTab, (value) => {
  const next = value === "details" ? undefined : value;
  const current = typeof route.query.opsTab === "string" ? route.query.opsTab : undefined;
  const bothEmpty = (current === undefined || current === "") && (next === undefined || next === "");
  if (current === next || bothEmpty) return;

  router.replace({
    query: normalizeQuery({ opsTab: next }),
  });
});
</script>

<style>
.tab-buttons div,
.tab-buttons button {
  width: 100%;
  flex: 1;
}
</style>
