<template>
  <Dialog v-model="show" :options="{ size: 'xl', position: 'top' }">
    <template #body>
      <div>
        <Combobox nullable @update:model-value="onSelection">
          <div class="relative">
            <div class="pl-4.5 absolute inset-y-0 left-0 flex items-center">
              <LucideSearch class="h-4 w-4" />
            </div>
            <ComboboxInput
              :placeholder="
                __(
                  'Search tickets, emails, comments, or #234 to navigate to ticket'
                )
              "
              class="pl-11.5 pr-4.5 w-full border-none bg-transparent py-3 text-base text-gray-800 placeholder:text-gray-500 focus:ring-0"
              autocomplete="off"
              @input="onInput"
            />
          </div>
          <ComboboxOptions
            class="max-h-96 overflow-auto border-t border-gray-100"
            static
            :hold="true"
          >
            <div
              v-for="group in groupedSearchResults"
              :key="group.title"
              class="mt-4.5 mb-2 first:mt-3"
            >
              <div
                v-if="!group.hideTitle"
                class="px-4.5 mb-2.5 text-base text-gray-600"
              >
                {{ group.title }}
              </div>
              <ComboboxOption
                v-for="item in group.items"
                :key="item.key || item.title"
                v-slot="{ active }"
                :value="item"
                class="px-2.5"
                :disabled="item.disabled"
              >
                <component
                  :is="group.component"
                  :item="item"
                  :active="active"
                />
              </ComboboxOption>
            </div>
          </ComboboxOptions>
        </Combobox>
      </div>
    </template>
  </Dialog>
</template>
<script setup>
import { useDevice } from "@/composables";
import { routeInfoToHref } from "@/composables/useOpsMaturity";
import { useShortcut } from "@/composables/shortcuts";
import { isCustomerPortal } from "@/utils";
import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/vue";

import { __ } from "@/translation";
import { Dialog, call, toast } from "frappe-ui";
import { computed, h, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import LucideBookOpen from "~icons/lucide/book-open";
import LucideFileSearch from "~icons/lucide/file-search";
import LucideLayoutDashboard from "~icons/lucide/layout-dashboard";
import LucidePanelRightClose from "~icons/lucide/panel-right-close";
import LucidePlus from "~icons/lucide/plus";
import LucideTicket from "~icons/lucide/ticket";
import LucideWorkflow from "~icons/lucide/workflow";
import CPGroup from "./CPGroup.vue";
const router = useRouter();
const route = useRoute();
const { isMac } = useDevice();

// Reactive data
const show = defineModel();
const query = ref("");

const activeTicketId = computed(() => {
  if (typeof route.params.ticketId === "string") {
    return route.params.ticketId;
  }

  if (route.name === "TicketsAgent" && typeof route.query.ticket === "string") {
    return route.query.ticket;
  }

  return null;
});

function normalizeQuery(next) {
  const query = {
    ...route.query,
    ...next,
  };

  Object.keys(query).forEach((key) => {
    if (!query[key]) {
      delete query[key];
    }
  });

  return query;
}

async function handleGpTaskAction() {
  if (!activeTicketId.value) return;

  try {
    const response = await call("run_doc_method", {
      dt: "HD Ticket",
      dn: activeTicketId.value,
      method: "ensure_escalated_gp_task",
    });
    const routeInfo = response?.route_info;

    toast.success(
      response?.created
        ? __("Linked Gameplan task created")
        : __("Linked Gameplan task is ready")
    );

    if (routeInfo) {
      window.location.assign(routeInfoToHref(routeInfo));
    }
  } catch (error) {
    toast.error(error?.message || __("Unable to open linked Gameplan task"));
  }
}

// Computed properties
const navigationItems = computed(() => {
  const items = [];
  if (query.value.startsWith("#")) {
    items.push({
      key: `ticket:${query.value.slice(1)}`,
      title: __("Go to Ticket #{0}", [query.value.slice(1)]),
      icon: () => h(LucideTicket),
      route: {
        name: "TicketAgent",
        params: { ticketId: query.value.slice(1) },
      },
    });
  } else {
    items.push({
      key: "tickets",
      title: __("Tickets"),
      icon: () => h(LucideTicket),
      route: { name: "TicketsAgent" },
    });
  }
  if (!isCustomerPortal.value) {
    items.push({
      key: "dashboard",
      title: __("Dashboard"),
      icon: () => h(LucideLayoutDashboard),
      route: { name: "Dashboard" },
    });
    items.push({
      key: "create-ticket",
      title: __("Create Ticket"),
      icon: () => h(LucidePlus),
      route: { name: "TicketAgentNew" },
    });
  }
  items.push({
    key: "kb",
    title: __("Knowledge Base"),
    icon: () => h(LucideBookOpen),
    route: {
      name: isCustomerPortal.value
        ? "CustomerKnowledgeBase"
        : "AgentKnowledgeBase",
    },
  });

  if (!isCustomerPortal.value && activeTicketId.value) {
    items.push({
      key: `open-ticket:${activeTicketId.value}`,
      title: __("Open current ticket"),
      icon: () => h(LucideTicket),
      route: {
        name: "TicketAgent",
        params: { ticketId: activeTicketId.value },
        query: route.query.view ? { view: route.query.view } : undefined,
      },
    });
    items.push({
      key: `gp-task:${activeTicketId.value}`,
      title: __("Open or create linked Gameplan task"),
      icon: () => h(LucideWorkflow),
      onSelect: () => handleGpTaskAction(),
    });

    if (route.name === "TicketsAgent" && route.query.ticket) {
      items.push({
        key: `close-ticket:${activeTicketId.value}`,
        title: __("Close current ticket panel"),
        icon: () => h(LucidePanelRightClose),
        onSelect: () =>
          router.push({
            name: "TicketsAgent",
            query: normalizeQuery({ ticket: undefined }),
          }),
      });
    }
  }

  return {
    title: __("Jump to"),
    component: h(CPGroup),
    items,
  };
});

const fullSearchItem = computed(() => ({
  title: __("Search"),
  hideTitle: true,
  component: h(CPGroup),
  items: [
    {
      title: __('Search for "{0}"', [query.value]),
      icon: () => h(LucideFileSearch),
      route: { name: "SearchAgent", query: { q: query.value } },
    },
  ],
}));

const groupedSearchResults = computed(() => {
  let results = [navigationItems.value];

  // Add search option if there's a query and we're not in customer portal
  if (query.value.length > 2 && !isCustomerPortal.value) {
    results.push(fullSearchItem.value);
  }

  return results;
});

// Methods
const onInput = (e) => {
  query.value = e.target.value;
};

const onSelection = (value) => {
  if (value) {
    Promise.resolve(value.onSelect ? value.onSelect() : router.push(value.route))
      .finally(() => {
        hideCommandPalette();
      });
  }
};

const addKeyboardShortcut = () => {
  useShortcut({ key: "k", meta: true }, toggleCommandPalette);
};

function hideCommandPalette() {
  show.value = false;
}

function toggleCommandPalette() {
  show.value = !show.value;
}

// Watchers
watch(show, (value) => {
  if (value) {
    query.value = "";
  }
});

// Lifecycle hooks
onMounted(() => {
  if (isCustomerPortal.value) return;
  addKeyboardShortcut();
});

onBeforeUnmount(() => {
  hideCommandPalette();
});
</script>
